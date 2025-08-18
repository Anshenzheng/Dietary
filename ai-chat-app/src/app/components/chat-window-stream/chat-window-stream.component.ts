import { Component, OnInit, OnDestroy, ChangeDetectorRef, ViewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { Message } from '../../models/message.model';
import { ChatStreamService } from '../../services/chat-stream.service';
import { AiAgentStreamService } from '../../services/ai-agent-stream.service';
import { MessageBubbleComponent } from '../message-bubble/message-bubble.component';
import { MessageInputComponent } from '../message-input/message-input.component';

@Component({
  selector: 'app-chat-window-stream',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    FormsModule,
    MessageBubbleComponent,
    MessageInputComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chat-container">
      <!-- 聊天标题 -->
      <div class="chat-header">
        <div class="header-content">
          <div class="header-left">
            <mat-icon class="ai-icon">stream</mat-icon>
            <div class="title-section">
              <h1 class="chat-title">流式AI助手 - Dietary</h1>
              <p class="chat-subtitle">实时流式响应，动态显示AI回复</p>
            </div>
          </div>
          
          <div class="header-actions">
            <button mat-icon-button matTooltip="测试流式连接" (click)="testStreamConnection()" class="action-button">
              <mat-icon>wifi</mat-icon>
            </button>
            <button mat-icon-button matTooltip="清除聊天记录" (click)="clearChat()" class="action-button">
              <mat-icon>clear_all</mat-icon>
            </button>
            <button mat-icon-button matTooltip="设置" (click)="openSettings()" class="action-button">
              <mat-icon>settings</mat-icon>
            </button>
            <button mat-icon-button matTooltip="帮助" (click)="showHelp()" class="action-button">
              <mat-icon>help_outline</mat-icon>
            </button>
          </div>
        </div>
      </div>
      
      <!-- 聊天消息区域 -->
      <div class="chat-messages" #messagesContainer>
        <div *ngFor="let message of messages; trackBy: trackByMessageId" class="message-wrapper">
          <app-message-bubble [message]="message"></app-message-bubble>
        </div>
        
        <!-- 流式传输状态指示器 -->
        <div class="streaming-indicator" *ngIf="isStreaming">
          <div class="streaming-content">
            <mat-icon class="streaming-icon">sync</mat-icon>
            <span class="streaming-text">AI正在流式生成回复...</span>
            <div class="streaming-dots">
              <div class="dot"></div>
              <div class="dot"></div>
              <div class="dot"></div>
            </div>
          </div>
        </div>
        
        <!-- 输入中状态 -->
        <div class="typing-indicator" *ngIf="isTyping && !isStreaming">
          <div class="typing-content">
            <mat-icon class="typing-icon">smart_toy</mat-icon>
            <span class="typing-text">AI正在思考中...</span>
            <mat-spinner diameter="20" class="typing-spinner"></mat-spinner>
          </div>
        </div>
      </div>
      
      <!-- 消息输入区域 -->
      <div class="chat-input">
        <app-message-input (messageSent)="onMessageSent($event)"></app-message-input>
      </div>
    </div>
  `,
  styleUrls: ['./chat-window-stream.component.scss']
})
export class ChatWindowStreamComponent implements OnInit, OnDestroy {
  messages: Message[] = [];
  isTyping = false;
  isStreaming = false;
  private messagesSubscription: any;
  private typingSubscription: any;
  private streamingSubscription: any;
  
  // 添加防抖机制
  private updateTimeout: any = null;
  private lastUpdateTime = 0;
  private readonly UPDATE_THROTTLE_MS = 20; // 进一步减少到20ms防抖，确保UI更新及时

  @ViewChild('messagesContainer', { static: false }) messagesContainer!: ElementRef;

  constructor(
    private chatStreamService: ChatStreamService,
    private aiAgentStreamService: AiAgentStreamService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // 订阅消息变化 - 使用防抖减少频繁更新
    this.messagesSubscription = this.chatStreamService.messages$.subscribe((messages: Message[]) => {
      this.throttledUpdateMessages(messages);
    });

    // 订阅输入状态变化
    this.typingSubscription = this.chatStreamService.isTyping$.subscribe((isTyping: boolean) => {
      this.isTyping = isTyping;
      this.cdr.detectChanges();
    });

    // 订阅流式状态变化
    this.streamingSubscription = this.chatStreamService.isStreaming$.subscribe((isStreaming: boolean) => {
      this.isStreaming = isStreaming;
      this.cdr.detectChanges();
    });
  }

  /**
   * 防抖更新消息
   */
  private throttledUpdateMessages(messages: Message[]): void {
    const now = Date.now();
    
    // 清除之前的定时器
    if (this.updateTimeout) {
      clearTimeout(this.updateTimeout);
    }
    
    // 如果距离上次更新时间太短，使用防抖
    if (now - this.lastUpdateTime < this.UPDATE_THROTTLE_MS) {
      this.updateTimeout = setTimeout(() => {
        this.updateMessagesImmediately(messages);
      }, this.UPDATE_THROTTLE_MS);
    } else {
      // 立即更新
      this.updateMessagesImmediately(messages);
    }
  }

  /**
   * 立即更新消息
   */
  private updateMessagesImmediately(messages: Message[]): void {
    this.messages = messages;
    this.lastUpdateTime = Date.now();
    
    // 使用 requestAnimationFrame 优化DOM更新
    requestAnimationFrame(() => {
      this.cdr.detectChanges();
      
      // 延迟滚动到底部，避免频繁滚动
      setTimeout(() => {
        this.scrollToBottom();
      }, 20);
    });
  }

  /**
   * TrackBy函数优化ngFor性能
   */
  trackByMessageId(index: number, message: Message): string {
    return message.id;
  }

  ngOnDestroy(): void {
    if (this.messagesSubscription) {
      this.messagesSubscription.unsubscribe();
    }
    if (this.typingSubscription) {
      this.typingSubscription.unsubscribe();
    }
    if (this.streamingSubscription) {
      this.streamingSubscription.unsubscribe();
    }
  }

  onMessageSent(content: string): void {
    if (content && content.trim()) {
      this.chatStreamService.sendUserMessage(content.trim());
    }
  }

  /**
   * 测试流式连接
   */
  testStreamConnection(): void {
    console.log('=== 测试流式连接 ===');
    const testInput = 'Hello, can you help me with a simple question?';
    this.aiAgentStreamService.testStreamConnection(testInput);
  }

  /**
   * 清除聊天记录
   */
  clearChat(): void {
    if (confirm('确定要清除所有流式聊天记录吗？此操作不可恢复。')) {
      this.chatStreamService.clearMessages();
      console.log('流式聊天记录已清除');
    }
  }

  /**
   * 打开设置
   */
  openSettings(): void {
    console.log('打开流式设置面板');
    alert('流式设置功能正在开发中...');
  }

  /**
   * 显示帮助
   */
  showHelp(): void {
    console.log('显示流式帮助信息');
    alert('流式帮助功能正在开发中...');
  }

  private scrollToBottom(): void {
    if (this.messagesContainer && this.messagesContainer.nativeElement) {
      const messagesContainer = this.messagesContainer.nativeElement;
      
      // 使用平滑滚动
      messagesContainer.scrollTo({
        top: messagesContainer.scrollHeight,
        behavior: 'smooth'
      });
    }
  }
}
