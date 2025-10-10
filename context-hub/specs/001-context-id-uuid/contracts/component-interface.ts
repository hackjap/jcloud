/**
 * Component Interface Contract: Copy Context ID Button
 * 
 * 이 파일은 컨텍스트 ID 복사 버튼의 인터페이스 계약을 정의합니다.
 * 구현 전에 작성되어 개발 가이드라인 역할을 합니다.
 */

import { Context } from '../../../apps/frontend/src/lib/api';

// ===== TYPE DEFINITIONS =====

/**
 * 복사 버튼의 상태를 관리하는 인터페이스
 */
export interface CopyButtonState {
  /** 복사 작업 진행 중 여부 */
  isLoading: boolean;
  /** 복사 성공 상태 (일시적 표시용) */
  isSuccess: boolean;
  /** 복사 실패 상태 (일시적 표시용) */
  isError: boolean;
  /** 마지막 복사 실행 시점 (밀리초) */
  lastCopiedAt?: number;
}

/**
 * 클립보드 복사 결과 데이터
 */
export interface ClipboardResult {
  /** 복사 성공 여부 */
  success: boolean;
  /** 복사된 텍스트 */
  text: string;
  /** 실패 시 오류 메시지 */
  error?: string;
  /** 복사 실행 시점 */
  timestamp: number;
}

/**
 * 복사 버튼 컴포넌트의 Props (인라인 구현이므로 실제로는 사용하지 않음)
 */
export interface CopyContextIdButtonProps {
  /** 복사할 컨텍스트 객체 */
  context: Context;
  /** 버튼 스타일 클래스 (선택적) */
  className?: string;
  /** 버튼 비활성화 여부 */
  disabled?: boolean;
  /** 클릭 이벤트 핸들러 */
  onClick?: () => void;
}

// ===== FUNCTION CONTRACTS =====

/**
 * 컨텍스트 ID를 클립보드에 복사하는 함수
 * 
 * @param contextId - 복사할 컨텍스트 UUID
 * @returns Promise<ClipboardResult> - 복사 결과
 * 
 * @example
 * ```typescript
 * const result = await copyContextIdToClipboard('550e8400-e29b-41d4-a716-446655440000');
 * if (result.success) {
 *   toast.success('컨텍스트 ID 복사 완료');
 * } else {
 *   toast.error(result.error || '복사에 실패했습니다');
 * }
 * ```
 */
export declare function copyContextIdToClipboard(contextId: string): Promise<ClipboardResult>;

/**
 * 복사 버튼 클릭 이벤트 핸들러
 * 
 * @param context - 현재 컨텍스트 객체
 * @param setState - 버튼 상태 업데이트 함수
 * @returns Promise<void>
 * 
 * @example
 * ```typescript
 * const handleCopyClick = () => {
 *   handleCopyContextId(context, setCopyButtonState);
 * };
 * ```
 */
export declare function handleCopyContextId(
  context: Context,
  setState: React.Dispatch<React.SetStateAction<CopyButtonState>>
): Promise<void>;

// ===== VALIDATION CONTRACTS =====

/**
 * 컨텍스트 ID 유효성 검증
 * 
 * @param contextId - 검증할 컨텍스트 ID
 * @returns boolean - 유효한 UUID 형식 여부
 */
export declare function isValidContextId(contextId: string): boolean;

/**
 * 클립보드 API 사용 가능 여부 검증
 * 
 * @returns boolean - 클립보드 API 지원 여부
 */
export declare function isClipboardSupported(): boolean;

// ===== CONSTANTS =====

/**
 * 버튼 상태 전환 시간 (밀리초)
 */
export const BUTTON_STATE_RESET_DELAY = 2000;

/**
 * 컨텍스트 ID 최대 길이
 */
export const MAX_CONTEXT_ID_LENGTH = 100;

/**
 * UUID v4 정규식 패턴
 */
export const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// ===== ERROR TYPES =====

/**
 * 복사 작업 중 발생할 수 있는 에러 타입
 */
export enum CopyErrorType {
  /** 보안 컨텍스트 부족 (HTTP 환경) */
  SECURITY_CONTEXT = 'SECURITY_CONTEXT',
  /** 사용자 권한 거부 */
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  /** 브라우저 미지원 */
  NOT_SUPPORTED = 'NOT_SUPPORTED',
  /** 네트워크 오류 */
  NETWORK_ERROR = 'NETWORK_ERROR',
  /** 알 수 없는 오류 */
  UNKNOWN = 'UNKNOWN'
}

/**
 * 복사 에러 정보
 */
export interface CopyError {
  type: CopyErrorType;
  message: string;
  originalError?: Error;
}

// ===== UI STATE CONTRACTS =====

/**
 * 복사 버튼의 시각적 상태
 */
export type CopyButtonVisualState = 'default' | 'loading' | 'success' | 'error';

/**
 * 버튼 텍스트 매핑
 */
export const BUTTON_TEXT_MAP: Record<CopyButtonVisualState, { full: string; short: string }> = {
  default: { full: 'Copy ID', short: 'Copy' },
  loading: { full: 'Copying...', short: '...' },
  success: { full: 'Copied!', short: '✓' },
  error: { full: 'Failed', short: '✗' }
};

/**
 * 버튼 스타일 클래스 매핑
 */
export const BUTTON_STYLE_MAP: Record<CopyButtonVisualState, string> = {
  default: 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white',
  loading: 'bg-gray-400 text-white cursor-wait',
  success: 'bg-green-500 text-white',
  error: 'bg-red-500 text-white'
};

// ===== ACCESSIBILITY CONTRACTS =====

/**
 * 접근성 속성 정의
 */
export interface AccessibilityProps {
  /** 버튼 제목 (툴팁) */
  title: string;
  /** ARIA 라벨 */
  'aria-label': string;
  /** ARIA 설명 */
  'aria-describedby'?: string;
  /** 현재 상태 */
  'aria-pressed'?: boolean;
}

/**
 * 복사 버튼의 접근성 속성 생성
 * 
 * @param state - 현재 버튼 상태
 * @returns AccessibilityProps - 접근성 속성 객체
 */
export declare function getAccessibilityProps(state: CopyButtonVisualState): AccessibilityProps;
