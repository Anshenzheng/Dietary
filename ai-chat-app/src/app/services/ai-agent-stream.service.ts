import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface StreamChunk {
  content: string;
  isComplete: boolean;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class AiAgentStreamService {
  private readonly baseUrl = 'http://localhost:8090/spring-ai/ai/agent/stream';

  constructor() {}

  /**
   * 发送消息到流式AI Agent
   * @param userInput 用户输入内容
   * @returns 流式响应Observable
   */
  sendMessageStream(userInput: string): Observable<StreamChunk> {
    if (!userInput || userInput.trim().length === 0) {
      return throwError(() => new Error('用户输入不能为空'));
    }

    console.log('=== 发送消息到流式AI ===');
    console.log('用户输入:', userInput);
    console.log('用户输入长度:', userInput.length);

    return new Observable<StreamChunk>(observer => {
      const params = new URLSearchParams();
      params.set('userInput', userInput.trim());

      const url = `${this.baseUrl}?${params.toString()}`;
      console.log('流式API URL:', url);

      // 使用fetch API来手动处理SSE，避免EventSource的自动处理
      fetch(url)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          console.log('SSE连接已建立');
          
          const reader = response.body?.getReader();
          const decoder = new TextDecoder('utf-8');
          let rawBuffer = ''; // 用于存储原始SSE数据
          let contentBuffer = ''; // 用于存储处理后的内容
          let isComplete = false;
          let chunkCount = 0;

          if (!reader) {
            throw new Error('无法获取响应流读取器');
          }

          const processStream = async () => {
            try {
              while (true) {
                const { done, value } = await reader.read();
                
                if (done) {
                  console.log('SSE流结束');
                  break;
                }

                // 解码二进制数据
                const chunk = decoder.decode(value, { stream: true });
                rawBuffer += chunk;
                
                console.log('=== 收到原始SSE数据块 ===');
                console.log('原始chunk:', chunk);
                console.log('累积rawBuffer:', rawBuffer);
                
                // 按行分割处理SSE数据
                const lines = rawBuffer.split('\n');
                rawBuffer = lines.pop() || ''; // 保留不完整的行
                
                for (const line of lines) {
                  if (line.trim() === '') continue; // 跳过空行
                  
                  chunkCount++;
                  console.log(`=== 处理第${chunkCount}行SSE数据 ===`);
                  console.log('原始行:', line);
                  console.log('行长度:', line.length);
                  
                  // 检查是否为结束标志（在任何处理之前）
                  if (line === '[complete]') {
                    console.log('收到流式结束标志');
                    isComplete = true;
                    observer.next({
                      content: contentBuffer,
                      isComplete: true,
                      timestamp: new Date()
                    });
                    observer.complete();
                    return;
                  }
                  
                  // 处理SSE数据行
                  let data = line;
                  
                  // 检查并移除SSE格式的"data:"前缀
                  if (data.startsWith('data:')) {
                    console.log('检测到SSE data: 前缀，移除前缀');
                    console.log('移除前缀前的数据:', data);
                    data = data.substring(5);
                    console.log('移除前缀后的数据:', data);
                    console.log('移除前缀后的数据长度:', data.length);
                  } else {
                    console.log('未检测到SSE data: 前缀，使用原始数据');
                  }
                  
                  // 检查数据是否为空
                  if (data === null || data === undefined || data.trim() === '') {
                    console.log('数据为空，跳过处理');
                    continue;
                  }
                  
                  // 再次检查移除前缀后是否为结束标志
                  if (data === '[complete]') {
                    console.log('收到流式结束标志（移除前缀后）');
                    isComplete = true;
                    observer.next({
                      content: contentBuffer,
                      isComplete: true,
                      timestamp: new Date()
                    });
                    observer.complete();
                    return;
                  }
                  
                  // 累积内容 - 直接拼接，不进行任何处理
                  const oldContentBuffer = contentBuffer;
                  contentBuffer += data;
                  
                  console.log('=== 数据累积结果 ===');
                  console.log('旧contentBuffer长度:', oldContentBuffer.length);
                  console.log('新数据长度:', data.length);
                  console.log('新contentBuffer长度:', contentBuffer.length);
                  console.log('新数据内容:', data);
                  console.log('新数据中的空格数量:', (data.match(/ /g) || []).length);
                  console.log('新数据中的空格位置:', Array.from(data).map((c, i) => c === ' ' ? i : -1).filter(i => i !== -1));
                  
                  // 发送当前累积的内容
                  observer.next({
                    content: contentBuffer,
                    isComplete: false,
                    timestamp: new Date()
                  });
                }
              }
            } catch (error) {
              console.error('处理SSE流时出错:', error);
              observer.error(error);
            }
          };

          processStream();
        })
        .catch(error => {
          console.error('SSE连接错误:', error);
          observer.error(new Error('流式连接失败'));
        });

      // 返回清理函数
      return () => {
        console.log('清理SSE连接');
      };
    }).pipe(
      catchError(error => {
        console.error('流式API调用失败:', error);
        return throwError(() => new Error('流式服务暂时不可用，请稍后重试'));
      })
    );
  }

  /**
   * 测试流式API连接
   * @param userInput 测试输入
   */
  testStreamConnection(userInput: string): void {
    console.log('=== 测试流式API连接 ===');
    this.sendMessageStream(userInput).subscribe({
      next: (chunk) => {
        console.log('=== 流式数据块 ===');
        console.log('内容长度:', chunk.content.length);
        console.log('是否完成:', chunk.isComplete);
        console.log('内容预览:', chunk.content.substring(0, 200));
        console.log('内容中的空格数量:', (chunk.content.match(/ /g) || []).length);
      },
      error: (error) => {
        console.error('流式API测试失败:', error);
      },
      complete: () => {
        console.log('流式API测试完成');
      }
    });
  }
}
