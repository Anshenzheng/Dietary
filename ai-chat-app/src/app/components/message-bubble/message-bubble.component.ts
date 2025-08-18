import { Component, Input, ChangeDetectionStrategy, OnInit, ChangeDetectorRef, OnChanges, SimpleChanges, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MarkdownModule } from 'ngx-markdown';
import { Message } from '../../models/message.model';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import typescript from 'highlight.js/lib/languages/typescript';
import java from 'highlight.js/lib/languages/java';
import bash from 'highlight.js/lib/languages/bash';

// 注册常用语言
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('java', java);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('shell', bash);

@Component({
  selector: 'app-message-bubble',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MarkdownModule],
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    <div class="message-container" [ngClass]="message.sender" #messageContainer>
      <div class="message-bubble" [ngClass]="message.status">
        <div class="message-header">
          <span class="sender-name">{{ getSenderName() }}</span>
          <span class="timestamp">{{ getFormattedTime() }}</span>
          <!-- 流式响应状态指示器 -->
          <span class="streaming-status" *ngIf="message.status === 'sending'">
            <mat-icon class="streaming-icon">sync</mat-icon>
            <span class="streaming-text">生成中...</span>
          </span>
        </div>
        
        <div class="message-content">
          <!-- 内容显示 -->
          <div class="content-display">
            <!-- 对于AI消息，优先使用Markdown渲染 -->
            <ng-container *ngIf="message.sender === 'ai' && message.isMarkdown && message.content; else plainText">
              <div class="markdown-content" [class.fade-in]="message.isMarkdown" #markdownContent>
                <markdown [data]="message.content" (ready)="onMarkdownReady()"></markdown>
              </div>
            </ng-container>
            
            <!-- 普通文本显示 -->
            <ng-template #plainText>
              <div class="text-content">
                <span *ngIf="message.content; else thinkingContent">{{ message.content }}</span>
                <ng-template #thinkingContent>
                  <span *ngIf="message.status === 'sending'; else noContent">
                    <mat-icon class="thinking-icon">psychology</mat-icon>
                    AI正在思考中，请稍候...
                  </span>
                  <ng-template #noContent>
                    <span>暂无内容</span>
                  </ng-template>
                </ng-template>
              </div>
            </ng-template>
          </div>
        </div>
        
        <!-- 消息状态指示器 -->
        <div class="message-status" *ngIf="message.status === 'error'">
          <mat-icon class="error-icon">error</mat-icon>
          <span class="error-text">发送失败</span>
        </div>
        
        <div class="message-status" *ngIf="message.status === 'sending' && message.content">
          <mat-icon class="sending-icon">schedule</mat-icon>
          <span class="sending-text">正在生成...</span>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./message-bubble.component.scss']
})
export class MessageBubbleComponent implements OnInit, OnChanges, AfterViewInit {
  @Input() message!: Message;
  @ViewChild('messageContainer', { static: true }) messageContainer!: ElementRef;
  @ViewChild('markdownContent', { static: false }) markdownContent!: ElementRef;
  private markdownError = false;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    console.log('=== 消息气泡组件初始化 ===');
    console.log('消息对象:', this.message);
    console.log('消息内容:', this.message.content);
    console.log('消息类型:', this.message.sender);
    console.log('消息状态:', this.message.status);
    console.log('是否Markdown:', this.message.isMarkdown);
    console.log('内容长度:', this.message.content?.length || 0);
    
    // 强制触发变更检测
    setTimeout(() => {
      console.log('延迟检查 - 消息内容:', this.message.content);
      this.cdr.detectChanges();
    }, 100);
    
    // 再次强制刷新
    setTimeout(() => {
      console.log('再次检查 - 消息内容:', this.message.content);
      this.cdr.detectChanges();
    }, 500);
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('=== 消息气泡组件输入变化 ===');
    if (changes['message']) {
      console.log('消息输入变化:', changes['message']);
      console.log('当前值:', changes['message'].currentValue);
      console.log('之前值:', changes['message'].previousValue);
      
      // 只在内容真正变化时才触发更新
      const currentContent = changes['message'].currentValue?.content;
      const previousContent = changes['message'].previousValue?.content;
      
      if (currentContent !== previousContent) {
        console.log('内容发生变化，触发更新');
        
        // 直接触发变更检测，不使用延迟
        this.cdr.detectChanges();
      } else {
        console.log('内容未变化，跳过更新');
      }
    }
  }

  ngAfterViewInit(): void {
    // 在视图初始化后应用语法高亮
    setTimeout(() => {
      this.highlightCode();
    }, 200);
  }

  /**
   * Markdown渲染完成后的回调
   */
  onMarkdownReady(): void {
    console.log('Markdown渲染完成，应用语法高亮');
    
    // 直接应用语法高亮，不使用延迟
    this.highlightCode();
  }

  /**
   * 修复流式Markdown内容
   */
  private fixStreamingMarkdown(): void {
    // 移除DOM修复逻辑，避免抖动
    // 让ngx-markdown自然处理内容
  }

  /**
   * 修复不完整的标题
   */
  private fixIncompleteHeaders(element: Element): void {
    // 移除DOM修复逻辑，避免抖动
  }

  /**
   * 修复不完整的代码块
   */
  private fixIncompleteCodeBlocks(element: Element): void {
    // 移除DOM修复逻辑，避免抖动
  }

  /**
   * 修复不完整的列表
   */
  private fixIncompleteLists(element: Element): void {
    // 移除DOM修复逻辑，避免抖动
  }

  /**
   * 修复不完整的格式化
   */
  private fixIncompleteFormatting(element: Element): void {
    // 移除DOM修复逻辑，避免抖动
  }

  /**
   * 应用语法高亮
   */
  private highlightCode(): void {
    try {
      console.log('=== 开始应用语法高亮 ===');
      
      // 使用ViewChild获取当前组件的元素
      if (this.messageContainer && this.messageContainer.nativeElement) {
        const element = this.messageContainer.nativeElement;
        console.log('找到组件元素:', element);
        
        // 查找所有代码块 - 只处理pre code，不处理行内code
        const codeBlocks: NodeListOf<Element> = element.querySelectorAll('pre code');
        console.log('找到pre code代码块数量:', codeBlocks.length);
        
        codeBlocks.forEach((codeBlock: Element, index: number) => {
          console.log(`处理代码块 ${index + 1}:`, codeBlock);
          console.log('代码块类名:', codeBlock.className);
          console.log('代码块内容:', codeBlock.textContent?.substring(0, 100));
          console.log('代码块HTML:', codeBlock.outerHTML);
          
          if (!codeBlock.classList.contains('hljs')) {
            try {
              // 尝试从父元素获取语言信息
              const preElement = codeBlock.parentElement;
              let language = '';
              
              if (preElement) {
                // 从pre元素的class中提取语言
                const preClasses = preElement.className;
                console.log('pre元素类名:', preClasses);
                
                // 尝试多种语言标识符格式
                const langMatch = preClasses.match(/language-(\w+)/) || 
                                preClasses.match(/lang-(\w+)/) ||
                                preClasses.match(/(\w+)/);
                                
                if (langMatch) {
                  language = langMatch[1];
                  console.log('检测到语言:', language);
                }
                
                // 如果没有从class中检测到，尝试从data属性检测
                if (!language && preElement.hasAttribute('data-lang')) {
                  language = preElement.getAttribute('data-lang') || '';
                  console.log('从data-lang属性检测到语言:', language);
                }
              }
              
              // 应用语法高亮
              if (language && hljs.getLanguage(language)) {
                console.log(`使用语言 ${language} 进行高亮`);
                const highlighted = hljs.highlight(codeBlock.textContent || '', { language });
                codeBlock.innerHTML = highlighted.value;
                codeBlock.classList.add('hljs');
                console.log('高亮后的HTML:', codeBlock.innerHTML);
              } else {
                console.log('使用自动检测进行高亮');
                const highlighted = hljs.highlightAuto(codeBlock.textContent || '');
                console.log('自动检测到的语言:', highlighted.language);
                codeBlock.innerHTML = highlighted.value;
                codeBlock.classList.add('hljs');
                console.log('高亮后的HTML:', codeBlock.innerHTML);
              }
              
              console.log('语法高亮应用成功');
            } catch (highlightError) {
              console.warn('单个代码块高亮失败:', highlightError);
            }
          } else {
            console.log('代码块已经高亮过了');
          }
        });
        
        // 处理行内代码样式
        this.styleInlineCode(element);
        
        // 如果没有找到代码块，记录更多调试信息
        if (codeBlocks.length === 0) {
          console.log('没有找到代码块，检查整个组件的HTML结构:');
          console.log('组件HTML:', element.innerHTML);
          
          // 查找所有可能的代码相关元素
          const allCodeElements = element.querySelectorAll('*');
          console.log('组件内所有元素数量:', allCodeElements.length);
          
          allCodeElements.forEach((el: Element, index: number) => {
            if (el.tagName === 'PRE' || el.tagName === 'CODE') {
              console.log(`找到代码相关元素 ${index}:`, el.tagName, el.className, el.textContent?.substring(0, 50));
            }
          });
        }
      } else {
        console.warn('组件元素未找到');
      }
    } catch (error) {
      console.error('语法高亮应用失败:', error);
    }
  }

  /**
   * 处理行内代码样式
   */
  private styleInlineCode(element: Element): void {
    try {
      // 查找所有行内代码元素（不在pre标签内的code元素）
      const inlineCodes = element.querySelectorAll('code:not(pre code)');
      console.log('找到行内代码元素数量:', inlineCodes.length);
      
      inlineCodes.forEach((codeElement: Element, index: number) => {
        console.log(`处理行内代码 ${index + 1}:`, codeElement.textContent);
        
        // 检查是否为SQL相关的字段名或表名
        const content = codeElement.textContent || '';
        if (this.isSqlIdentifier(content)) {
          console.log('检测到SQL标识符:', content);
          codeElement.classList.add('sql-identifier');
        }
        
        // 确保行内代码有正确的样式
        if (!codeElement.classList.contains('inline-code')) {
          codeElement.classList.add('inline-code');
        }
      });
    } catch (error) {
      console.warn('处理行内代码样式失败:', error);
    }
  }

  /**
   * 检测是否为SQL标识符（字段名、表名等）
   */
  private isSqlIdentifier(content: string): boolean {
    // SQL标识符的常见模式
    const sqlPatterns = [
      /^[a-zA-Z_][a-zA-Z0-9_]*$/, // 标准SQL标识符
      /^[a-zA-Z_][a-zA-Z0-9_]*\.[a-zA-Z_][a-zA-Z0-9_]*$/, // 表名.字段名
      /^[a-zA-Z_][a-zA-Z0-9_]*\([^)]*\)$/, // 函数调用
      /^[a-zA-Z_][a-zA-Z0-9_]*\s+[a-zA-Z_][a-zA-Z0-9_]*$/, // 表名 别名
    ];
    
    return sqlPatterns.some(pattern => pattern.test(content.trim()));
  }

  /**
   * 获取发送者名称
   */
  getSenderName(): string {
    return this.message.sender === 'user' ? '我' : 'AI助手';
  }

  /**
   * 获取格式化的时间
   */
  getFormattedTime(): string {
    if (!this.message.timestamp) {
      return '';
    }
    
    const now = new Date();
    const messageTime = new Date(this.message.timestamp);
    const diffInMinutes = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      return '刚刚';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}分钟前`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours}小时前`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days}天前`;
    }
  }
}
