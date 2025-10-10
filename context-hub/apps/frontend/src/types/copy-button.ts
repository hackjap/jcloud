/**
 * Copy Context ID Button Types
 * 
 * 컨텍스트 ID 복사 버튼의 상태 관리와 클립보드 작업을 위한 타입 정의
 */

/**
 * 복사 버튼의 UI 상태를 관리하는 인터페이스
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
 * 복사 버튼의 시각적 상태
 */
export type CopyButtonVisualState = 'default' | 'loading' | 'success' | 'error';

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
  default:
    'bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-600 border border-gray-200 hover:border-gray-300',
  loading: 'bg-gray-400 text-white cursor-wait border border-gray-500',
  success:
    'bg-green-100 hover:bg-green-200 text-green-700 hover:text-green-800 border border-green-200 hover:border-green-300',
  error:
    'bg-red-100 hover:bg-red-200 text-red-700 hover:text-red-800 border border-red-200 hover:border-red-300'
};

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
export function getAccessibilityProps(state: CopyButtonVisualState): AccessibilityProps {
  const baseProps: AccessibilityProps = {
    title: '컨텍스트 ID 복사',
    'aria-label': '컨텍스트 ID를 클립보드에 복사',
  };

  switch (state) {
    case 'loading':
      return {
        ...baseProps,
        title: '컨텍스트 ID 복사 중...',
        'aria-label': '컨텍스트 ID 복사 진행 중',
        'aria-pressed': true,
      };
    case 'success':
      return {
        ...baseProps,
        title: '컨텍스트 ID 복사 완료',
        'aria-label': '컨텍스트 ID 복사에 성공했습니다',
        'aria-pressed': false,
      };
    case 'error':
      return {
        ...baseProps,
        title: '컨텍스트 ID 복사 실패',
        'aria-label': '컨텍스트 ID 복사에 실패했습니다',
        'aria-pressed': false,
      };
    default:
      return baseProps;
  }
}

/**
 * CopyButtonState 객체에서 시각적 상태를 계산
 */
export function getVisualState(state: CopyButtonState): CopyButtonVisualState {
  if (state.isLoading) {
    return 'loading';
  }

  if (state.isSuccess) {
    return 'success';
  }

  if (state.isError) {
    return 'error';
  }

  return 'default';
}

/**
 * 컨텍스트 ID 유효성 검증
 * 
 * @param contextId - 검증할 컨텍스트 ID
 * @returns boolean - 유효한 UUID 형식 여부
 */
export function isValidContextId(contextId: string): boolean {
  if (!contextId || typeof contextId !== 'string') {
    return false;
  }
  
  if (contextId.length > MAX_CONTEXT_ID_LENGTH) {
    return false;
  }
  
  return UUID_V4_PATTERN.test(contextId);
}

/**
 * 클립보드 API 사용 가능 여부 검증
 * 
 * @returns boolean - 클립보드 API 지원 여부
 */
export function isClipboardSupported(): boolean {
  return !!(navigator.clipboard && window.isSecureContext);
}
