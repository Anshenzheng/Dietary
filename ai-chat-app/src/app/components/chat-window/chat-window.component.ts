import { Component, OnInit, ChangeDetectorRef, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { MessageBubbleComponent } from '../message-bubble/message-bubble.component';
import { MessageInputComponent } from '../message-input/message-input.component';
import { ChatService } from '../../services/chat.service';
import { Message } from '../../models/message.model';
import { AiAgentService } from '../../services/ai-agent.service';

@Component({
  selector: 'app-chat-window',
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
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    <div class="chat-container">
      <!-- 聊天标题 -->
      <div class="chat-header">
        <div class="header-content">
          <div class="header-left">
            <mat-icon class="ai-icon">smart_toy</mat-icon>
            <div class="title-section">
              <h1 class="chat-title">AI小助理 - Dietary</h1>
              <p class="chat-subtitle">智能对话助手，为您提供专业服务</p>
            </div>
          </div>
          
          <div class="header-actions">
            <button mat-icon-button matTooltip="测试语法高亮" (click)="testSyntaxHighlighting()" class="action-button">
              <mat-icon>code</mat-icon>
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
        <div *ngFor="let message of messages" class="message-wrapper">
          <app-message-bubble [message]="message"></app-message-bubble>
        </div>
        
        <!-- 输入中状态 -->
        <div class="typing-indicator" *ngIf="isTyping && !hasStreamingMessage">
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
  styleUrls: ['./chat-window.component.scss']
})
export class ChatWindowComponent implements OnInit, OnDestroy {
  messages: Message[] = [];
  isTyping = false;
  hasStreamingMessage = false;
  private messagesSubscription: any;
  private typingSubscription: any;

  constructor(
    private chatService: ChatService,
    private aiAgentService: AiAgentService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // 订阅消息变化
    this.messagesSubscription = this.chatService.messages$.subscribe((messages: Message[]) => {
      this.messages = messages;
      this.hasStreamingMessage = messages.some((msg: Message) => msg.status === 'sending');
      this.cdr.detectChanges();
      
      // 滚动到底部
      setTimeout(() => {
        this.scrollToBottom();
      }, 100);
    });

    // 订阅输入状态变化
    this.typingSubscription = this.chatService.isTyping$.subscribe((isTyping: boolean) => {
      this.isTyping = isTyping;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    if (this.messagesSubscription) {
      this.messagesSubscription.unsubscribe();
    }
    if (this.typingSubscription) {
      this.typingSubscription.unsubscribe();
    }
  }

  onMessageSent(content: string): void {
    if (content && content.trim()) {
      this.chatService.sendUserMessage(content.trim());
    }
  }

  /**
   * 测试流式数据（用于调试）
   */
  testStreamData(): void {
    console.log('=== 开始测试流式数据 ===');
    const testInput = 'Hello, can you help me?';
    this.aiAgentService.testStreamRawData(testInput);
  }

  /**
   * 测试语法高亮功能
   */
  testSyntaxHighlighting(): void {
    console.log('=== 开始测试语法高亮 ===');
    
    // 创建测试消息
    const testMessage: Message = {
      id: 'test-' + Date.now(),
      content: `# 语法高亮测试

## JavaScript代码
\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}

const message = greet('World');
console.log(message);
\`\`\`

## SQL查询
\`\`\`sql
SELECT 
  user_id,
  username,
  email
FROM users 
WHERE status = 'active'
ORDER BY created_at DESC;
\`\`\`

## JSON数据
\`\`\`json
{
  "name": "John Doe",
  "age": 30,
  "email": "john@example.com",
  "active": true
}
\`\`\`

## Java代码
\`\`\`java
public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        
        int sum = 0;
        for (int i = 1; i <= 10; i++) {
            sum += i;
        }
        System.out.println("Sum: " + sum);
    }
}
\`\`\``,
      sender: 'ai',
      timestamp: new Date(),
      status: 'sent' as const,
      isMarkdown: true
    };
    
    // 添加到消息列表
    this.messages.unshift(testMessage);
    this.cdr.detectChanges();
    
    console.log('测试消息已添加，请检查语法高亮效果');
  }

  /**
   * 清除聊天记录
   */
  clearChat(): void {
    if (confirm('确定要清除所有聊天记录吗？此操作不可恢复。')) {
      this.chatService.clearMessages();
      console.log('聊天记录已清除');
    }
  }

  /**
   * 打开设置
   */
  openSettings(): void {
    console.log('打开设置面板');
    // TODO: 实现设置面板
    alert('设置功能正在开发中...');
  }

  /**
   * 显示帮助
   */
  showHelp(): void {
    console.log('显示帮助信息');
    // TODO: 实现帮助面板
    alert('帮助功能正在开发中...');
  }

  private scrollToBottom(): void {
    const messagesContainer = document.querySelector('.chat-messages');
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }
}
