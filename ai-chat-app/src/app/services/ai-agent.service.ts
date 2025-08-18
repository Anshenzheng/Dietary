import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AIResponse } from '../models/message.model';

@Injectable({
  providedIn: 'root'
})
export class AiAgentService {
  private readonly baseUrl = 'http://localhost:8090/spring-ai/ai/agent';

  constructor(private http: HttpClient) {}

  /**
   * 发送消息到AI Agent（流式响应）
   * @param userInput 用户输入内容
   * @returns 流式AI响应内容
   */
  sendMessageStream(userInput: string): Observable<string> {
    if (!userInput || userInput.trim().length === 0) {
      return throwError(() => new Error('用户输入不能为空'));
    }

    console.log('发送消息到AI（流式）:', userInput);
    
    return new Observable<string>(observer => {
      const params = new URLSearchParams();
      params.set('userInput', userInput.trim());
      
      const url = `${this.baseUrl}?${params.toString()}`;
      
      let isComplete = false; // 移到外部作用域
      
      fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        }
      })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        if (!response.body) {
          throw new Error('Response body is null');
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8', { fatal: false }); // 明确指定编码
        let buffer = '';
        
        const readStream = () => {
          reader.read().then(({ done, value }) => {
            if (done || isComplete) {
              console.log('流式响应完成');
              observer.complete();
              return;
            }
            
            // 解码数据块，确保正确处理空格字符
            const chunk = decoder.decode(value, { stream: true });
            console.log('收到原始数据块:', JSON.stringify(chunk));
            console.log('数据块字符长度:', chunk.length);
            console.log('数据块包含空格:', chunk.includes(' '));
            
            // 将新数据添加到缓冲区
            buffer += chunk;
            
            // 处理完整的行
            const lines = buffer.split('\n');
            
            // 保留最后一行（可能不完整）
            buffer = lines.pop() || '';
            
            console.log('=== 处理数据行 ===');
            console.log('缓冲区内容:', JSON.stringify(buffer));
            console.log('分割后的行数:', lines.length);
            
            // 按顺序处理每一行
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i];
              console.log(`处理第${i + 1}行:`, JSON.stringify(line));
              console.log(`第${i + 1}行字符长度:`, line.length);
              console.log(`第${i + 1}行包含空格:`, line.includes(' '));
              
              if (line.trim() === '') {
                console.log('跳过空行');
                continue;
              }
              
              // 统一处理data行，支持带空格和不带空格的格式
              if (line.startsWith('data:') || line.startsWith('data: ')) {
                const data = line.startsWith('data: ') ? line.substring(6) : line.substring(5);
                console.log('提取的数据内容:', JSON.stringify(data));
                console.log('数据内容字符长度:', data.length);
                console.log('数据内容包含空格:', data.includes(' '));
                
                if (data === '[complete]') {
                  console.log('收到结束标志');
                  isComplete = true;
                  observer.complete();
                  return;
                } else if (data.trim()) {
                  // 发送数据内容，确保空格字符被正确保留
                  console.log('发送数据内容:', JSON.stringify(data));
                  console.log('数据内容长度:', data.length);
                  console.log('数据内容包含空格:', data.includes(' '));
                  observer.next(data);
                }
              } else {
                console.log('跳过非data行:', JSON.stringify(line));
              }
            }
            
            // 继续读取
            readStream();
          }).catch(error => {
            console.error('读取流时出错:', error);
            observer.error(error);
          });
        };
        
        readStream();
      })
      .catch(error => {
        console.error('AI Agent流式服务调用失败:', error);
        observer.error(new Error('AI服务暂时不可用，请稍后重试'));
      });
      
      // 返回清理函数
      return () => {
        console.log('取消流式请求');
        isComplete = true;
      };
    });
  }

  /**
   * 发送消息到AI Agent（兼容旧版本）
   * @param userInput 用户输入内容
   * @returns AI响应内容
   */
  sendMessage(userInput: string): Observable<AIResponse> {
    if (!userInput || userInput.trim().length === 0) {
      return throwError(() => new Error('用户输入不能为空'));
    }

    console.log('发送消息到AI:', userInput);
    const params = new HttpParams().set('userInput', userInput.trim());
    
    return this.http.get(this.baseUrl, { params, responseType: 'text' }).pipe(
      map(response => {
        console.log('AI响应原始内容:', response);
        console.log('AI响应类型:', typeof response);
        console.log('AI响应长度:', response ? response.length : 0);
        
        // 确保响应内容是字符串
        let content = response;
        if (typeof response !== 'string') {
          content = String(response);
          console.log('响应内容转换为字符串:', content);
        }
        
        // 检查内容是否为空
        if (!content || content.trim() === '') {
          console.warn('AI响应内容为空');
          content = '抱歉，我暂时无法生成回复，请稍后重试。';
        }
        
        const isMarkdown = this.detectMarkdown(content);
        console.log('检测到Markdown:', isMarkdown);
        
        const aiResponse: AIResponse = {
          content: content,
          isMarkdown: isMarkdown,
          timestamp: new Date()
        };
        
        console.log('构建的AI响应对象:', aiResponse);
        return aiResponse;
      }),
      catchError(error => {
        console.error('AI Agent服务调用失败:', error);
        return throwError(() => new Error('AI服务暂时不可用，请稍后重试'));
      })
    );
  }

  /**
   * 检测响应内容是否为Markdown格式
   * @param content 响应内容
   * @returns 是否为Markdown格式
   */
  private detectMarkdown(content: string): boolean {
    if (!content || typeof content !== 'string') return false;
    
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
      /^\s*#{1,6}\s/m         // 标题 (多行匹配)
    ];
    
    // 如果内容包含多个markdown特征，则认为是markdown
    const matchCount = markdownPatterns.filter(pattern => pattern.test(content)).length;
    
    // 如果匹配的特征数量大于等于2，或者内容长度超过100字符且包含明显的markdown语法，则认为是markdown
    return matchCount >= 2 || (content.length > 100 && matchCount >= 1);
  }

  /**
   * 测试流式数据的原始内容（用于调试）
   * @param userInput 用户输入内容
   */
  testStreamRawData(userInput: string): void {
    if (!userInput || userInput.trim().length === 0) {
      console.error('用户输入不能为空');
      return;
    }

    console.log('=== 开始测试流式数据原始内容 ===');
    console.log('用户输入:', userInput);
    
    const params = new URLSearchParams();
    params.set('userInput', userInput.trim());
    
    const url = `${this.baseUrl}?${params.toString()}`;
    console.log('请求URL:', url);
    
    fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    })
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      if (!response.body) {
        throw new Error('Response body is null');
      }
      
      console.log('=== 开始读取原始流数据 ===');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let buffer = '';
      let totalData = '';
      let chunkCount = 0;
      
      const readStream = () => {
        reader.read().then(({ done, value }) => {
          if (done) {
            console.log('=== 流式数据读取完成 ===');
            console.log('总数据块数量:', chunkCount);
            console.log('最终累积内容:', JSON.stringify(totalData));
            console.log('最终内容长度:', totalData.length);
            console.log('最终内容包含空格:', totalData.includes(' '));
            console.log('最终内容空格数量:', (totalData.match(/ /g) || []).length);
            return;
          }
          
          chunkCount++;
          const chunk = decoder.decode(value, { stream: true });
          
          console.log(`=== 第${chunkCount}个数据块 ===`);
          console.log('原始字节长度:', value.length);
          console.log('解码后内容:', JSON.stringify(chunk));
          console.log('解码后长度:', chunk.length);
          console.log('包含空格:', chunk.includes(' '));
          console.log('空格数量:', (chunk.match(/ /g) || []).length);
          
          // 累积所有数据
          totalData += chunk;
          
          // 处理SSE格式
          buffer += chunk;
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          console.log('=== SSE行处理 ===');
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            console.log(`第${i + 1}行:`, JSON.stringify(line));
            
            if (line.startsWith('data:') || line.startsWith('data: ')) {
              const data = line.startsWith('data: ') ? line.substring(6) : line.substring(5);
              console.log(`提取的数据:`, JSON.stringify(data));
              console.log(`数据长度:`, data.length);
              console.log(`包含空格:`, data.includes(' '));
              console.log(`空格数量:`, (data.match(/ /g) || []).length);
            }
          }
          
          readStream();
        }).catch(error => {
          console.error('读取流时出错:', error);
        });
      };
      
      readStream();
    })
    .catch(error => {
      console.error('测试流式数据失败:', error);
    });
  }

  /**
   * 简单测试流式响应
   * @param userInput 用户输入内容
   */
  simpleTestStream(userInput: string): void {
    if (!userInput || userInput.trim().length === 0) {
      return;
    }

    console.log('=== 简单测试流式响应 ===');
    console.log('用户输入:', userInput);
    
    const params = new URLSearchParams();
    params.set('userInput', userInput.trim());
    
    const url = `${this.baseUrl}?${params.toString()}`;
    
    fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    })
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      if (!response.body) {
        throw new Error('Response body is null');
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let allData = '';
      let chunkCount = 0;
      
      const readStream = () => {
        reader.read().then(({ done, value }) => {
          if (done) {
            console.log('=== 测试完成 ===');
            console.log('总数据块数量:', chunkCount);
            console.log('所有原始数据:', allData);
            console.log('所有原始数据长度:', allData.length);
            return;
          }
          
          chunkCount++;
          const chunk = decoder.decode(value, { stream: true });
          allData += chunk;
          
          console.log(`=== 第${chunkCount}个数据块 ===`);
          console.log('原始数据:', chunk);
          console.log('JSON字符串:', JSON.stringify(chunk));
          console.log('数据块长度:', chunk.length);
          console.log('累积数据长度:', allData.length);
          
          readStream();
        }).catch(error => {
          console.error('读取测试流时出错:', error);
        });
      };
      
      readStream();
    })
    .catch(error => {
      console.error('测试流式响应失败:', error);
    });
  }
}
