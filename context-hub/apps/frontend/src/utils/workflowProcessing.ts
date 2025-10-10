/**
 * Workflow processing API utilities
 */

import { 
  ProcessingStatusResponse, 
  ProcessingListResponse, 
  SendToAgentResponse,
  ProcessingStats,
  WorkflowProcessingRequest 
} from '../types/workflowProcessing';

const API_BASE_URL = '/api/v1/document-conversion';

// 중복 요청 방지를 위한 전역 캐시
const activeRequests = new Map<string, Promise<SendToAgentResponse>>();

/**
 * n8n으로 문서 데이터 전송 (중복 요청 방지)
 */
export async function sendToAgent(data: WorkflowProcessingRequest): Promise<SendToAgentResponse> {
  const requestId = `req-${data.timestamp}`;
  
  // 중복 요청 키 생성 (filename + markdown hash)
  const createHash = (content: string) => {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString();
  };
  const requestKey = `${data.filename}:${createHash(data.markdown || '')}:${data.title || ''}`;
  
  // 이미 동일한 요청이 진행 중인지 확인
  if (activeRequests.has(requestKey)) {
    console.log(`🔄 [${requestId}] 중복 요청 감지 - 기존 요청 대기 중:`, requestKey);
    return activeRequests.get(requestKey)!;
  }
  
  console.log(`📤 [${requestId}] sendToAgent 호출 시작:`, {
    filename: data.filename,
    title: data.title,
    markdownLength: data.markdown.length,
    timestamp: data.timestamp,
    requestKey: requestKey
  });
  
  // 요청 Promise 생성 및 캐시에 저장
  const requestPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/send-to-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      console.log(`📝 [${requestId}] API 응답 상태:`, response.status);
      
      if (!response.ok) {
        const error = await response.text();
        console.error(`❌ [${requestId}] API 오류:`, error);
        throw new Error(`Failed to send to agent: ${error}`);
      }

      const result = await response.json();
      console.log(`✅ [${requestId}] API 성공:`, {
        processing_id: result.processing_id,
        webhook_status: result.webhook_status,
        is_duplicate: result.is_duplicate
      });
      
      return result;
    } finally {
      // 요청 완료 후 캐시에서 제거
      activeRequests.delete(requestKey);
      console.log(`🗑️ [${requestId}] 요청 캐시 정리 완료:`, requestKey);
    }
  })();
  
  // 캐시에 저장
  activeRequests.set(requestKey, requestPromise);
  
  return requestPromise;
}

/**
 * 처리 상태 조회
 */
export async function getProcessingStatus(processingId: string): Promise<ProcessingStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/processing-status/${processingId}`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Processing ID not found');
    }
    const error = await response.text();
    throw new Error(`Failed to get processing status: ${error}`);
  }

  return response.json();
}

/**
 * 처리 목록 조회
 */
export async function getProcessingList(
  page: number = 1,
  size: number = 20,
  status?: string
): Promise<ProcessingListResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    size: size.toString(),
  });

  if (status) {
    params.append('status', status);
  }

  const response = await fetch(`${API_BASE_URL}/processing-list?${params}`);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get processing list: ${error}`);
  }

  return response.json();
}

/**
 * 처리 통계 조회
 */
export async function getProcessingStats(): Promise<{ success: boolean; stats: ProcessingStats; message: string }> {
  const response = await fetch(`${API_BASE_URL}/processing-stats`);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get processing stats: ${error}`);
  }

  return response.json();
}

/**
 * 오래된 처리 기록 정리
 */
export async function cleanupOldRecords(days: number = 7): Promise<{ success: boolean; cleaned_count: number; message: string }> {
  const response = await fetch(`${API_BASE_URL}/processing-cleanup?days=${days}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to cleanup old records: ${error}`);
  }

  return response.json();
}

/**
 * 처리 상태 폴링 훅
 */
export class ProcessingStatusPoller {
  private intervalId: number | null = null;
  private callbacks: Set<(status: ProcessingStatusResponse) => void> = new Set();

  constructor(
    private processingId: string,
    private pollInterval: number = 1000 // 1초마다 폴링 (빠른 응답)
  ) {}

  /**
   * 상태 변경 콜백 등록
   */
  onStatusChange(callback: (status: ProcessingStatusResponse) => void): () => void {
    this.callbacks.add(callback);
    
    // 구독 해제 함수 반환
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * 폴링 시작
   */
  start(): void {
    if (this.intervalId) {
      return; // 이미 시작됨
    }

    console.log(`📋 폴링 시작: ${this.processingId}`);
    
    // 약간 지연 후 첫 번째 폴링 (웹훅이 빠르게 오는 경우 대비)
    setTimeout(() => {
      this.poll();
    }, 200); // 200ms 후 첫 번째 폴링 (더 빠르게)

    // 주기적 폴링 시작
    this.intervalId = window.setInterval(() => {
      this.poll();
    }, this.pollInterval);
  }

  /**
   * 폴링 중지
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * 단일 폴링 실행
   */
  private async poll(): Promise<void> {
    try {
      console.log(`🔄 폴링 상태 확인: ${this.processingId} (${new Date().toLocaleTimeString()})`);
      const status = await getProcessingStatus(this.processingId);
      console.log(`📊 상태 응답 (${new Date().toLocaleTimeString()}):`, {
        id: this.processingId,
        status: status.status,
        progress: status.progress_percentage,
        hasResult: !!status.result_data,
        error: status.error_message
      });
      
      // 모든 콜백에 상태 전달
      this.callbacks.forEach(callback => {
        try {
          callback(status);
        } catch (error) {
          console.error('Error in status callback:', error);
        }
      });

      // 완료되거나 실패한 경우 폴링 중지
      if (status.status === 'completed' || status.status === 'failed' || status.status === 'timeout') {
        console.log(`✅ 폴링 완료: ${status.status} (${new Date().toLocaleTimeString()})`);
        // 즉시 폴링 중지 (지연 제거)
        this.stop();
      }
    } catch (error) {
      console.error('❌ 폴링 오류:', error);
      
      // 404 오류인 경우 폴링 중지
      if (error instanceof Error && error.message.includes('not found')) {
        console.log('🛑 Processing ID를 찾을 수 없어 폴링 중지');
        this.stop();
      }
    }
  }

  /**
   * 정리 함수
   */
  destroy(): void {
    this.stop();
    this.callbacks.clear();
  }
}