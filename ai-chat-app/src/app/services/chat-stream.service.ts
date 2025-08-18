import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Message } from '../models/message.model';
import { AiAgentStreamService, StreamChunk } from './ai-agent-stream.service';

@Injectable({
  providedIn: 'root'
})
export class ChatStreamService {
  private messagesSubject = new BehaviorSubject<Message[]>([]);
  private isTypingSubject = new BehaviorSubject<boolean>(false);
  private isStreamingSubject = new BehaviorSubject<boolean>(false);
  
  // 添加防抖机制
  private updateTimeout: any = null;
  private lastUpdateTime = 0;
  private readonly UPDATE_THROTTLE_MS = 50; // 进一步减少到50ms防抖，确保实时显示
  
  // 添加内容缓存
  private contentCache = new Map<string, string>();
  private lastContentLength = 0;
  
  public messages$ = this.messagesSubject.asObservable();
  public isTyping$ = this.isTypingSubject.asObservable();
  public isStreaming$ = this.isStreamingSubject.asObservable();

  constructor(private aiAgentStreamService: AiAgentStreamService) {
    this.loadInitialMessage();
  }

  /**
   * 加载初始欢迎消息
   */
  private loadInitialMessage(): void {
    const welcomeMessage: Message = {
      id: this.generateId(),
      content: `# 欢迎使用流式AI助手

这是一个基于**Server-Sent Events (SSE)**的流式聊天窗口，支持实时动态显示AI回复内容。

## 特性
- 🚀 **实时流式响应** - 内容逐步显示，无需等待完整回复
- 📝 **Markdown支持** - 支持代码高亮、格式化文本等
- 💬 **智能对话** - 基于上下文的多轮对话
- 🔧 **工具集成** - 支持SQL查询、日志分析等工具

## 使用说明
1. 在下方输入框中输入您的问题
2. 点击发送或按Enter键
3. 观察AI回复的实时流式显示效果

**开始您的对话吧！**`,
      sender: 'ai',
      timestamp: new Date(),
      status: 'sent' as const,
      isMarkdown: true
    };

    this.messagesSubject.next([welcomeMessage]);
    this.saveToLocalStorage([welcomeMessage]);
  }

  /**
   * 发送用户消息
   * @param content 消息内容
   */
  sendUserMessage(content: string): void {
    if (!content || content.trim().length === 0) {
      console.warn('用户消息内容为空');
      return;
    }

    console.log('=== 发送用户消息到流式API ===');
    console.log('用户消息内容:', content);
    console.log('用户消息长度:', content.length);

    // 创建用户消息
    const userMessage: Message = {
      id: this.generateId(),
      content: content.trim(),
      sender: 'user',
      timestamp: new Date(),
      status: 'sent' as const,
      isMarkdown: false
    };

    // 添加用户消息到聊天历史
    this.addMessage(userMessage);

    // 发送到流式AI
    this.sendToStreamAI(content.trim());
  }

  /**
   * 发送消息到流式AI
   * @param content 用户消息内容
   */
  private sendToStreamAI(content: string): void {
    console.log('=== 开始发送消息到流式AI ===');
    console.log('用户输入内容:', content);
    
    this.isTypingSubject.next(true);
    this.isStreamingSubject.next(true);

    // 创建AI消息占位符
    const aiMessageId = this.generateId();
    const aiMessage: Message = {
      id: aiMessageId,
      content: '',
      sender: 'ai',
      timestamp: new Date(),
      status: 'sending' as const,
      isMarkdown: true
    };

    // 先添加空的AI消息
    this.addMessage(aiMessage);

    // 发送流式请求
    this.aiAgentStreamService.sendMessageStream(content).subscribe({
      next: (chunk: StreamChunk) => {
        console.log('=== 收到流式数据块 ===');
        console.log('数据块内容长度:', chunk.content.length);
        console.log('是否完成:', chunk.isComplete);
        console.log('内容预览:', chunk.content.substring(0, 100) + '...');

        // 使用防抖机制更新消息
        this.throttledUpdateMessage(aiMessageId, chunk);
      },
      error: (error) => {
        console.error('=== 流式AI响应错误 ===');
        console.error('错误详情:', error);

        // 立即更新错误消息（不需要防抖）
        this.updateMessageImmediately(aiMessageId, {
          content: error.message || '流式服务暂时不可用，请稍后重试',
          status: 'error' as const,
          isMarkdown: false
        });

        this.isTypingSubject.next(false);
        this.isStreamingSubject.next(false);
      },
      complete: () => {
        console.log('=== 流式传输完成 ===');
        this.isTypingSubject.next(false);
        this.isStreamingSubject.next(false);
      }
    });
  }

  /**
   * 防抖更新消息
   */
  private throttledUpdateMessage(messageId: string, chunk: StreamChunk): void {
    const now = Date.now();
    
    // 检查内容是否有显著变化
    const contentChanged = this.hasSignificantContentChange(chunk.content);
    
    // 清除之前的定时器
    if (this.updateTimeout) {
      clearTimeout(this.updateTimeout);
    }
    
    // 如果内容有显著变化或距离上次更新时间较长，立即更新
    if (contentChanged || now - this.lastUpdateTime >= this.UPDATE_THROTTLE_MS) {
      // 立即更新 - 确保内容能够实时显示
      this.updateMessageImmediately(messageId, {
        content: chunk.content,
        status: chunk.isComplete ? 'sent' as const : 'sending' as const,
        isMarkdown: this.detectMarkdown(chunk.content)
      });
      
      if (chunk.isComplete) {
        console.log('=== 流式传输完成 ===');
        this.isTypingSubject.next(false);
        this.isStreamingSubject.next(false);
      }
    } else {
      // 只有在内容没有显著变化且时间间隔很短时才使用防抖
      this.updateTimeout = setTimeout(() => {
        this.updateMessageImmediately(messageId, {
          content: chunk.content,
          status: chunk.isComplete ? 'sent' as const : 'sending' as const,
          isMarkdown: this.detectMarkdown(chunk.content)
        });
        
        if (chunk.isComplete) {
          console.log('=== 流式传输完成 ===');
          this.isTypingSubject.next(false);
          this.isStreamingSubject.next(false);
        }
      }, this.UPDATE_THROTTLE_MS);
    }
  }

  /**
   * 检查内容是否有显著变化
   */
  private hasSignificantContentChange(newContent: string): boolean {
    const lengthDiff = Math.abs(newContent.length - this.lastContentLength);
    const significantChange = lengthDiff > 5; // 进一步减少到5个字符，让更多内容实时显示
    
    // 检查是否包含新的段落或重要结构
    const hasNewStructure = /#{1,6}\s|```|^\s*[-*+]\s|^\s*\d+\.\s/m.test(newContent);
    
    // 检查是否包含标点符号或换行，这些通常表示内容的重要变化
    const hasPunctuation = /[.!?。！？]/.test(newContent);
    const hasNewline = /\n/.test(newContent);
    
    this.lastContentLength = newContent.length;
    
    return significantChange || hasNewStructure || hasPunctuation || hasNewline;
  }

  /**
   * 立即更新消息
   */
  private updateMessageImmediately(messageId: string, updateData: Partial<Message>): void {
    const currentMessages = this.messagesSubject.value;
    const messageIndex = currentMessages.findIndex(msg => msg.id === messageId);

    if (messageIndex !== -1) {
      // 预处理内容，修复流式数据拼接问题
      let processedContent = updateData.content || '';
      if (processedContent) {
        processedContent = this.preprocessStreamingContent(processedContent);
      }

      const updatedMessage: Message = {
        ...currentMessages[messageIndex],
        ...updateData,
        content: processedContent
      };

      const updatedMessages = [...currentMessages];
      updatedMessages[messageIndex] = updatedMessage;

      console.log('=== 更新流式AI消息 ===');
      console.log('更新后的消息内容长度:', updatedMessage.content.length);
      console.log('Markdown模式:', updatedMessage.isMarkdown);
      console.log('消息状态:', updatedMessage.status);

      this.messagesSubject.next(updatedMessages);
      this.lastUpdateTime = Date.now();
      
      // 只在流式传输完成时保存到本地存储
      if (updateData.status === 'sent' || updateData.status === 'error') {
        this.saveToLocalStorage(updatedMessages);
      }
    }
  }

  /**
   * 预处理流式内容，修复不完整的Markdown语法
   * @param content 原始内容
   * @returns 处理后的内容
   */
  private preprocessStreamingContent(content: string): string {
    if (!content) return content;

    let processedContent = content;

    // 只在内容末尾处理不完整的Markdown语法
    const lines = processedContent.split('\n');
    const lastLine = lines[lines.length - 1];

    // 检查最后一行是否是不完整的Markdown语法
    if (lastLine && this.isIncompleteMarkdownLine(lastLine)) {
      // 移除最后一行
      lines.pop();
      processedContent = lines.join('\n');
    }

    // 移除多余的空行（保留最多两个连续空行）
    processedContent = processedContent.replace(/\n\s*\n\s*\n/g, '\n\n');

    return processedContent;
  }

  /**
   * 检查是否为不完整的Markdown行
   * @param line 行内容
   * @returns 是否为不完整的Markdown行
   */
  private isIncompleteMarkdownLine(line: string): boolean {
    const trimmedLine = line.trim();
    
    // 检查是否为不完整的Markdown语法
    const incompletePatterns = [
      /^#{1,6}$/,              // 单独的标题符号
      /^\*\*$/,                // 单独的粗体开始
      /^\*$/,                  // 单独的斜体开始
      /^`$/,                   // 单独的行内代码开始
      /^```$/,                 // 单独的代码块开始
      /^\[$/,                  // 单独的链接开始
      /^[-*+]$/,               // 单独的列表符号
      /^>$/,                   // 单独的引用符号
      /^~~$/,                  // 单独的删除线开始
      /^!\[$/,                 // 单独的图片开始
    ];
    
    return incompletePatterns.some(pattern => pattern.test(trimmedLine));
  }

  /**
   * 添加消息到聊天历史
   * @param message 消息对象
   */
  private addMessage(message: Message): void {
    const currentMessages = this.messagesSubject.value;
    const updatedMessages = [...currentMessages, message];
    this.messagesSubject.next(updatedMessages);
    this.saveToLocalStorage(updatedMessages);
  }

  /**
   * 清除所有聊天记录
   */
  clearMessages(): void {
    console.log('=== 清除流式聊天记录 ===');
    this.messagesSubject.next([]);
    this.isTypingSubject.next(false);
    this.isStreamingSubject.next(false);
    localStorage.removeItem('chat_stream_messages');
    this.loadInitialMessage();
    console.log('流式聊天记录已清除');
  }

  /**
   * 检测响应内容是否为Markdown格式
   * @param content 响应内容
   * @returns 是否为Markdown格式
   */
  private detectMarkdown(content: string): boolean {
    if (!content || typeof content !== 'string') return false;
    
    console.log('=== 检测流式内容Markdown格式 ===');
    console.log('检测内容长度:', content.length);
    
    // 检测常见的Markdown语法
    const markdownPatterns = [
      /^#{1,6}\s/m,           // 标题
      /\*\*[^*]+\*\*/,        // 粗体
      /\*[^*]+\*/,            // 斜体
      /`[^`]+`/,              // 行内代码
      /```[\s\S]*```/m,       // 代码块
      /\[[^\]]+\]\([^)]+\)/,  // 链接
      /^\s*[-*+]\s/m,         // 无序列表
      /^\s*\d+\.\s/m,         // 有序列表
      /^\|.+\|$/m,            // 表格
      /^\s*>\s/m,             // 引用
      /^\s*`{3,}/m,           // 代码块开始
      /~~[^~]+~~/,            // 删除线
      /^---+$/m,              // 水平分割线
      /^===+$/m,              // 水平分割线
      /!\[[^\]]*\]\([^)]+\)/, // 图片
      /^\s*```\w*$/m,         // 代码块开始
      /^\s*```$/m             // 代码块结束
    ];
    
    // 计算匹配的特征数量
    const matches = [];
    for (let i = 0; i < markdownPatterns.length; i++) {
      if (markdownPatterns[i].test(content)) {
        matches.push(i);
      }
    }
    
    console.log('匹配的Markdown特征数量:', matches.length);
    
    // 特殊检测
    const hasCodeBlock = /```[\s\S]*```/m.test(content);
    const hasHeaders = /^#{1,6}\s/m.test(content);
    const hasLists = /^\s*[-*+]\s/m.test(content) || /^\s*\d+\.\s/m.test(content);
    const hasStructuredContent = /\d+\.\s+[^\n]+/.test(content);
    
    // 检测流式数据拼接问题 - 不完整的Markdown语法
    const hasIncompleteMarkdown = this.detectIncompleteMarkdown(content);
    
    // 更智能的Markdown检测逻辑
    const isMarkdown = hasCodeBlock || 
                      hasHeaders || 
                      matches.length >= 2 || 
                      (content.length > 100 && matches.length >= 1) ||
                      (hasHeaders && hasLists) ||
                      hasStructuredContent ||
                      hasIncompleteMarkdown ||
                      this.hasStrongMarkdownIndicators(content);
    
    console.log('是否检测为Markdown:', isMarkdown);
    return isMarkdown;
  }

  /**
   * 检测强Markdown指示器
   * @param content 内容
   * @returns 是否有强Markdown指示器
   */
  private hasStrongMarkdownIndicators(content: string): boolean {
    // 检测强Markdown指示器
    const strongIndicators = [
      /#{1,6}\s+[^\n]+/,      // 标题格式
      /\*\*[^*]+\*\*/,        // 粗体文本
      /`[^`]+`/,              // 行内代码
      /^\s*[-*+]\s+[^\n]+/m,  // 列表项
      /^\s*\d+\.\s+[^\n]+/m,  // 有序列表
      /^\s*>\s+[^\n]+/m,      // 引用
    ];
    
    return strongIndicators.some(pattern => pattern.test(content));
  }

  /**
   * 检测不完整的Markdown语法
   * @param content 内容
   * @returns 是否包含不完整的Markdown语法
   */
  private detectIncompleteMarkdown(content: string): boolean {
    // 检测不完整的Markdown语法
    const incompletePatterns = [
      /^#{1,6}$/m,            // 单独的标题符号
      /^\*\*[^*]*$/m,         // 不完整的粗体
      /^\*[^*]*$/m,           // 不完整的斜体
      /^`[^`]*$/m,            // 不完整的行内代码
      /^```[\s\S]*$/m,        // 不完整的代码块
      /^\[[^\]]*$/m,          // 不完整的链接
      /^[-*+]\s*$/m,          // 不完整的列表项
      /^\d+\.\s*$/m,          // 不完整的有序列表
      /^>\s*$/m,              // 不完整的引用
      /^`{3,}[\s\S]*$/m,      // 不完整的代码块开始
      /^~~[^~]*$/m,           // 不完整的删除线
      /^---+$/m,              // 水平分割线
      /^===+$/m,              // 水平分割线
      /^!\[[^\]]*$/m,         // 不完整的图片
      /^```\w*$/m,            // 代码块开始
      /^```$/m                // 代码块结束
    ];
    
    return incompletePatterns.some(pattern => pattern.test(content));
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * 保存到本地存储
   */
  private saveToLocalStorage(messages: Message[]): void {
    try {
      localStorage.setItem('chat_stream_messages', JSON.stringify(messages));
    } catch (error) {
      console.warn('保存流式聊天记录到本地存储失败:', error);
    }
  }

  /**
   * 从本地存储加载
   */
  private loadFromLocalStorage(): Message[] {
    try {
      const stored = localStorage.getItem('chat_stream_messages');
      if (stored) {
        const messages = JSON.parse(stored);
        return messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (error) {
      console.warn('从本地存储加载流式聊天记录失败:', error);
    }
    return [];
  }
}
