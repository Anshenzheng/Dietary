import { Component, EventEmitter, Output, ViewChild, ElementRef, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-message-input',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="message-input-container">
      <mat-form-field appearance="outline" class="input-field">
        <mat-label>输入消息...</mat-label>
        <textarea
          matInput
          #messageInput
          [(ngModel)]="messageText"
          (keydown)="onKeyDown($event)"
          placeholder="输入消息，按Enter发送，Shift+Enter换行"
          rows="3"
          maxlength="1000"
          cdkTextareaAutosize
          cdkAutosizeMinRows="1"
          cdkAutosizeMaxRows="5">
        </textarea>
        <mat-hint align="end">{{ messageText.length }}/1000</mat-hint>
      </mat-form-field>
      
      <div class="input-actions">
        <button
          mat-icon-button
          matTooltip="清空输入"
          (click)="clearInput()"
          [disabled]="!messageText || messageText.trim().length === 0"
          class="clear-button">
          <mat-icon>clear</mat-icon>
        </button>
        
        <button
          mat-raised-button
          color="primary"
          (click)="sendMessage()"
          [disabled]="!canSendMessage()"
          class="send-button">
          <mat-icon>send</mat-icon>
          发送
        </button>
      </div>
    </div>
  `,
  styleUrls: ['./message-input.component.scss']
})
export class MessageInputComponent {
  @Output() messageSent = new EventEmitter<string>();
  @ViewChild('messageInput', { static: true }) messageInput!: ElementRef<HTMLTextAreaElement>;
  
  messageText = '';
  private readonly maxLength = 1000;

  constructor(private cdr: ChangeDetectorRef) {}

  /**
   * 检查是否可以发送消息
   */
  canSendMessage(): boolean {
    return !!(this.messageText && 
           this.messageText.trim().length > 0 && 
           this.messageText.length <= this.maxLength);
  }

  /**
   * 发送消息
   */
  sendMessage(): void {
    if (this.canSendMessage()) {
      const trimmedMessage = this.messageText.trim();
      this.messageSent.emit(trimmedMessage);
      this.clearInput();
      this.focusInput();
    }
  }

  /**
   * 清空输入
   */
  clearInput(): void {
    this.messageText = '';
    // 强制触发变更检测，确保输入框立即清空
    this.cdr.detectChanges();
    this.focusInput();
  }

  /**
   * 聚焦输入框
   */
  focusInput(): void {
    setTimeout(() => {
      this.messageInput.nativeElement.focus();
    }, 100);
  }

  /**
   * 键盘事件处理
   * @param event 键盘事件
   */
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  /**
   * 设置消息文本（用于外部调用）
   * @param text 消息文本
   */
  setMessageText(text: string): void {
    this.messageText = text;
    this.cdr.detectChanges();
  }
}
