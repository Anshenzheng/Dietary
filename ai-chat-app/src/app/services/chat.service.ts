import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Message, AIResponse } from '../models/message.model';
import { AiAgentService } from './ai-agent.service';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private messagesSubject = new BehaviorSubject<Message[]>([]);
  private isTypingSubject = new BehaviorSubject<boolean>(false);
  
  public messages$ = this.messagesSubject.asObservable();
  public isTyping$ = this.isTypingSubject.asObservable();

  constructor(private aiAgentService: AiAgentService) {
    this.loadInitialMessage();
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

    console.log('=== 发送用户消息 ===');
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

    // 发送到AI并获取响应（非流式）
    this.sendToAI(content.trim());
  }

  /**
   * 发送消息到AI并获取响应（非流式）
   * @param content 用户消息内容
   */
  private sendToAI(content: string): void {
    console.log('=== 开始发送消息到AI（非流式） ===');
    console.log('用户输入内容:', content);
    this.isTypingSubject.next(true);

    // 创建AI消息占位符
    const aiMessageId = this.generateId();
    const aiMessage: Message = {
      id: aiMessageId,
      content: '',
      sender: 'ai',
      timestamp: new Date(),
      status: 'sending' as const,
      isMarkdown: true // 默认使用Markdown模式
    };

    // 先添加空的AI消息
    this.addMessage(aiMessage);

    // 发送非流式请求
    this.aiAgentService.sendMessage(content).subscribe({
      next: (response: AIResponse) => {
        console.log('=== 收到AI响应 ===');
        console.log('AI响应对象:', response);
        console.log('AI响应内容:', response.content);
        console.log('AI响应内容类型:', typeof response.content);
        console.log('AI响应内容长度:', response.content?.length || 0);
        console.log('是否Markdown:', response.isMarkdown);
        
        // 更新AI消息内容
        const currentMessages = this.messagesSubject.value;
        const messageIndex = currentMessages.findIndex(msg => msg.id === aiMessageId);
        
        if (messageIndex !== -1) {
          const updatedMessage: Message = {
            ...currentMessages[messageIndex],
            content: response.content, // 直接使用原始内容，让ngx-markdown处理
            isMarkdown: response.isMarkdown,
            status: 'sent' as const
          };
          
          const updatedMessages = [...currentMessages];
          updatedMessages[messageIndex] = updatedMessage;
          
          console.log('=== 更新AI消息 ===');
          console.log('更新后的消息内容:', updatedMessage.content);
          console.log('更新后的消息长度:', updatedMessage.content.length);
          console.log('Markdown模式:', updatedMessage.isMarkdown);
          
          this.messagesSubject.next(updatedMessages);
          this.saveToLocalStorage(updatedMessages);
        }
        
        this.isTypingSubject.next(false);
      },
      error: (error) => {
        console.error('=== AI响应错误 ===');
        console.error('错误详情:', error);
        
        // 更新错误消息
        const currentMessages = this.messagesSubject.value;
        const messageIndex = currentMessages.findIndex(msg => msg.id === aiMessageId);
        
        if (messageIndex !== -1) {
          const updatedMessage: Message = {
            ...currentMessages[messageIndex],
            content: error.message || 'AI服务暂时不可用，请稍后重试',
            status: 'error' as const,
            isMarkdown: false
          };
          
          const updatedMessages = [...currentMessages];
          updatedMessages[messageIndex] = updatedMessage;
          
          this.messagesSubject.next(updatedMessages);
          this.saveToLocalStorage(updatedMessages);
        }
        
        this.isTypingSubject.next(false);
      }
    });
  }

  /**
   * 更新消息内容（用于流式响应）
   * @param messageId 消息ID
   * @param newContent 新内容
   */
  private updateMessageContent(messageId: string, newContent: string): void {
    const currentMessages = this.messagesSubject.value;
    const messageIndex = currentMessages.findIndex(msg => msg.id === messageId);
    
    if (messageIndex !== -1) {
      const currentMessage = currentMessages[messageIndex];
      
      console.log('=== 更新消息内容 ===');
      console.log('消息ID:', messageId);
      console.log('新内容:', JSON.stringify(newContent));
      console.log('新内容长度:', newContent.length);
      
      const updatedMessage = {
        ...currentMessage,
        content: newContent
      };
      
      // 检测是否为Markdown格式
      updatedMessage.isMarkdown = this.detectMarkdown(newContent);
      
      const updatedMessages = [...currentMessages];
      updatedMessages[messageIndex] = updatedMessage;
      
      this.messagesSubject.next(updatedMessages);
      this.saveToLocalStorage(updatedMessages);
    }
  }

  /**
   * 更新消息状态
   * @param messageId 消息ID
   * @param status 新状态
   */
  private updateMessageStatus(messageId: string, status: 'sending' | 'sent' | 'error'): void {
    const currentMessages = this.messagesSubject.value;
    const messageIndex = currentMessages.findIndex(msg => msg.id === messageId);
    
    if (messageIndex !== -1) {
      const updatedMessage = {
        ...currentMessages[messageIndex],
        status: status
      };
      
      const updatedMessages = [...currentMessages];
      updatedMessages[messageIndex] = updatedMessage;
      
      this.messagesSubject.next(updatedMessages);
      this.saveToLocalStorage(updatedMessages);
    }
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
    console.log('=== 清除聊天记录 ===');
    this.messagesSubject.next([]);
    this.isTypingSubject.next(false);
    localStorage.removeItem('chat_messages');
    console.log('聊天记录已清除');
  }

  /**
   * 获取消息历史
   * @returns 消息数组
   */
  getMessageHistory(): Message[] {
    return this.messagesSubject.value;
  }

  /**
   * 清空聊天历史
   */
  clearHistory(): void {
    this.messagesSubject.next([]);
    localStorage.removeItem('chat_history');
  }

  /**
   * 加载初始欢迎消息
   */
  private loadInitialMessage(): void {
    // 每次应用启动时清除缓存数据
    console.log('=== 应用启动，清除缓存数据 ===');
    localStorage.removeItem('chat_history');
    localStorage.removeItem('chat_theme');
    
    // 显示欢迎消息
      const welcomeMessage: Message = {
        id: this.generateId(),
        content: '👋 你好！我是AI助手，有什么可以帮助你的吗？',
        sender: 'ai',
        timestamp: new Date(),
        status: 'sent'
      };
      this.messagesSubject.next([welcomeMessage]);
  }

  /**
   * 生成唯一ID
   * @returns 唯一ID字符串
   */
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * 保存消息到本地存储
   * @param messages 消息数组
   */
  private saveToLocalStorage(messages: Message[]): void {
    try {
      const serializedMessages = messages.map(msg => ({
        ...msg,
        timestamp: msg.timestamp.toISOString()
      }));
      localStorage.setItem('chat_history', JSON.stringify(serializedMessages));
    } catch (error) {
      console.warn('无法保存聊天历史到本地存储:', error);
    }
  }

  /**
   * 从本地存储加载消息
   * @returns 消息数组
   */
  private loadFromLocalStorage(): Message[] {
    try {
      const saved = localStorage.getItem('chat_history');
      if (saved) {
        const parsedMessages = JSON.parse(saved);
        return parsedMessages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (error) {
      console.warn('无法从本地存储加载聊天历史:', error);
    }
    return [];
  }

  /**
   * 检测响应内容是否为Markdown格式
   * @param content 响应内容
   * @returns 是否为Markdown格式
   */
  private detectMarkdown(content: string): boolean {
    if (!content || typeof content !== 'string') return false;
    
    console.log('=== 检测Markdown格式 ===');
    console.log('检测内容:', content.substring(0, 200) + (content.length > 200 ? '...' : ''));
    console.log('内容总长度:', content.length);
    
    // 检测常见的Markdown语法
    const markdownPatterns = [
      /^#{1,6}\s/m,           // 标题 (多行匹配)
      /\*\*[^*]+\*\*/,        // 粗体
      /\*[^*]+\*/,            // 斜体
      /`[^`]+`/,              // 行内代码
      /```[\s\S]*```/m,       // 代码块 (多行匹配)
      /\[[^\]]+\]\([^)]+\)/,  // 链接
      /^\s*[-*+]\s/m,         // 无序列表 (多行匹配)
      /^\s*\d+\.\s/m,         // 有序列表 (多行匹配)
      /^\|.+\|$/m,            // 表格 (多行匹配)
      /^\s*>\s/m,             // 引用 (多行匹配)
      /^\s*`{3,}/m,           // 代码块开始 (多行匹配)
      /^\s*#{1,6}\s/m,        // 标题 (多行匹配)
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
    
    console.log('匹配的Markdown特征:', matches);
    console.log('匹配数量:', matches.length);
    
    // 特殊检测：代码块
    const hasCodeBlock = /```[\s\S]*```/m.test(content);
    const hasCodeBlockStart = /^\s*```\w*$/m.test(content);
    const hasInlineCode = /`[^`]+`/.test(content);
    
    // 特殊检测：标题 - 更宽松的检测
    const hasHeaders = /^#{1,6}\s/m.test(content);
    const hasHeadersAnywhere = /#{1,6}\s/.test(content); // 检测任何位置的标题
    
    // 特殊检测：列表
    const hasUnorderedList = /^\s*[-*+]\s/m.test(content);
    const hasOrderedList = /^\s*\d+\.\s/m.test(content);
    const hasLists = hasUnorderedList || hasOrderedList;
    
    // 特殊检测：其他Markdown元素
    const hasBold = /\*\*[^*]+\*\*/.test(content);
    const hasItalic = /\*[^*]+\*/.test(content);
    const hasLinks = /\[[^\]]+\]\([^)]+\)/.test(content);
    const hasBlockquotes = /^\s*>\s/m.test(content);
    const hasTables = /^\|.+\|$/m.test(content);
    
    console.log('代码块检测:', { hasCodeBlock, hasCodeBlockStart, hasInlineCode });
    console.log('标题检测:', { hasHeaders, hasHeadersAnywhere });
    console.log('列表检测:', { hasUnorderedList, hasOrderedList, hasLists });
    console.log('其他元素检测:', { hasBold, hasItalic, hasLinks, hasBlockquotes, hasTables });
    
    // 判断逻辑 - 更宽松的检测
    // 1. 如果包含代码块，则认为是markdown
    // 2. 如果包含标题（任何位置），则认为是markdown
    // 3. 如果匹配的特征数量大于等于2，则认为是markdown
    // 4. 如果内容长度超过100字符且包含明显的markdown语法，则认为是markdown
    // 5. 如果同时包含标题和列表，则认为是markdown
    // 6. 如果包含多个Markdown元素（粗体、斜体、链接等），则认为是markdown
    // 7. 如果内容包含明显的结构化特征（如数字编号的列表），则认为是markdown
    
    const matchCount = matches.length;
    const hasMultipleElements = [hasBold, hasItalic, hasLinks, hasBlockquotes, hasTables].filter(Boolean).length >= 2;
    
    // 检测结构化内容（如 "1. 智能答疑" 这样的格式）
    const hasStructuredContent = /\d+\.\s+[^\n]+/.test(content);
    
    const isMarkdown = hasCodeBlock || 
                      hasHeadersAnywhere || // 更宽松的标题检测
                      matchCount >= 2 || 
                      (content.length > 100 && matchCount >= 1) ||
                      (hasHeaders && hasLists) ||
                      hasMultipleElements ||
                      hasStructuredContent; // 新增：结构化内容检测
    
    console.log('是否检测为Markdown:', isMarkdown);
    console.log('包含代码块:', hasCodeBlock);
    console.log('包含标题（任何位置）:', hasHeadersAnywhere);
    console.log('包含标题和列表:', hasHeaders && hasLists);
    console.log('包含多个元素:', hasMultipleElements);
    console.log('包含结构化内容:', hasStructuredContent);
    
    return isMarkdown;
  }
}