import { Message, AIResponse } from '../models/message.model';

export interface ChatServiceInterface {
  sendMessage(content: string): Promise<AIResponse>;
  getMessageHistory(): Message[];
  clearHistory(): void;
}

export interface ChatConfig {
  apiUrl: string;
  maxMessageLength: number;
  autoScroll: boolean;
  theme: 'light' | 'dark';
}

export interface MessageInputConfig {
  placeholder: string;
  maxLength: number;
  enableMarkdown: boolean;
}

export interface ChatWindowConfig {
  maxHeight: string;
  enableScroll: boolean;
  showTimestamp: boolean;
}
