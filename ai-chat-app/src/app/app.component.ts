import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { ChatWindowComponent } from './components/chat-window/chat-window.component';
import { ChatWindowStreamComponent } from './components/chat-window-stream/chat-window-stream.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    MatIconModule,
    ChatWindowComponent,
    ChatWindowStreamComponent
  ],
  template: `
    <div class="app-container">
      <mat-tab-group class="chat-tabs" animationDuration="300ms">
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>chat</mat-icon>
            <span>普通聊天</span>
          </ng-template>
          <app-chat-window></app-chat-window>
        </mat-tab>
        
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>stream</mat-icon>
            <span>流式聊天</span>
          </ng-template>
          <app-chat-window-stream></app-chat-window-stream>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    .app-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .chat-tabs {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    
    ::ng-deep .mat-mdc-tab-group {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    
    ::ng-deep .mat-mdc-tab-body-wrapper {
      flex: 1;
    }
    
    ::ng-deep .mat-mdc-tab-body {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    
    ::ng-deep .mat-mdc-tab-body-content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    
    ::ng-deep .mat-mdc-tab-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
    }
    
    ::ng-deep .mat-mdc-tab-label mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    
    ::ng-deep .mat-mdc-tab-header {
      background: white;
      border-bottom: 1px solid #e0e0e0;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    
    ::ng-deep .mat-mdc-tab-group.mat-mdc-tab-group-stretch-tabs > .mat-mdc-tab-header .mat-mdc-tab-label-container {
      flex: 1;
    }
    
    ::ng-deep .mat-mdc-tab-label-container {
      flex: 1;
    }
    
    ::ng-deep .mat-mdc-tab-label {
      flex: 1;
      justify-content: center;
    }
  `]
})
export class AppComponent {
  title = 'AI智能助手';
}
