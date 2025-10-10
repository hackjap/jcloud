/**
 * Workflow processing types for n8n integration
 */

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'timeout';

export interface WorkflowProcessingRequest {
  filename: string;
  title: string;
  markdown: string;
  processingTime?: number;
  fileSize?: number;
  timestamp: string;
}

export interface ProcessingStatusResponse {
  id: string;
  status: ProcessingStatus;
  created_at: string;
  completed_at?: string; // 완료 시간 필드 추가
  progress_percentage?: number;
  estimated_completion_time?: string;
  result_data?: Record<string, any>;
  error_message?: string;
}

export interface ProcessingListResponse {
  total: number;
  items: ProcessingStatusResponse[];
  page: number;
  size: number;
}

export interface SendToAgentResponse {
  success: boolean;
  processing_id: string;
  message: string;
  webhook_status: number;
  status_check_url: string;
}

export interface ProcessingStats {
  total: number;
  by_status: Record<ProcessingStatus, number>;
  avg_processing_time: number;
  success_rate: number;
}