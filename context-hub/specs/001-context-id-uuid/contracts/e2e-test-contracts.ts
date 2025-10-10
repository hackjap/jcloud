/**
 * E2E Test Contracts: Copy Context ID Button
 * 
 * 이 파일은 Playwright E2E 테스트의 계약을 정의합니다.
 * 실제 테스트 구현 전에 테스트 시나리오와 기대 동작을 명시합니다.
 */

// ===== TEST SCENARIO CONTRACTS =====

/**
 * 기본 기능 테스트 시나리오
 */
export interface BasicFunctionalityTests {
  /** 복사 버튼이 헤더 영역에 표시되는지 확인 */
  'should display copy button in header area': TestContract;
  
  /** 복사 버튼이 액션 버튼 영역 가장 좌측에 위치하는지 확인 */
  'should position copy button as leftmost in action area': TestContract;
  
  /** 복사 버튼이 올바른 텍스트를 표시하는지 확인 */
  'should display correct button text': TestContract;
  
  /** 복사 버튼이 강조된 스타일로 표시되는지 확인 */
  'should display emphasized button style': TestContract;
}

/**
 * 클릭 동작 테스트 시나리오
 */
export interface ClickBehaviorTests {
  /** 복사 버튼 클릭 시 컨텍스트 ID가 클립보드에 복사되는지 확인 */
  'should copy context id to clipboard on click': TestContract;
  
  /** 복사 성공 시 성공 토스트 메시지가 표시되는지 확인 */
  'should show success toast on successful copy': TestContract;
  
  /** 복사 버튼 클릭 시 로딩 상태가 표시되는지 확인 */
  'should show loading state during copy operation': TestContract;
  
  /** 복사 성공 후 버튼 상태가 정상으로 복귀하는지 확인 */
  'should reset button state after successful copy': TestContract;
}

/**
 * 에러 처리 테스트 시나리오
 */
export interface ErrorHandlingTests {
  /** 클립보드 API 실패 시 에러 토스트가 표시되는지 확인 */
  'should show error toast on clipboard failure': TestContract;
  
  /** 네트워크 오류 시 적절한 에러 메시지가 표시되는지 확인 */
  'should handle network errors gracefully': TestContract;
  
  /** 보안 컨텍스트 부족 시 fallback이 동작하는지 확인 */
  'should fallback when secure context unavailable': TestContract;
}

/**
 * 반응형 디자인 테스트 시나리오
 */
export interface ResponsiveDesignTests {
  /** 데스크탑에서 전체 텍스트가 표시되는지 확인 */
  'should display full text on desktop': TestContract;
  
  /** 모바일에서 축약된 텍스트가 표시되는지 확인 */
  'should display short text on mobile': TestContract;
  
  /** 태블릿에서 적절한 크기로 표시되는지 확인 */
  'should display appropriately on tablet': TestContract;
}

/**
 * 접근성 테스트 시나리오
 */
export interface AccessibilityTests {
  /** 키보드로 버튼에 포커스할 수 있는지 확인 */
  'should be focusable with keyboard': TestContract;
  
  /** 스페이스바/엔터키로 버튼을 활성화할 수 있는지 확인 */
  'should be activatable with keyboard': TestContract;
  
  /** 스크린 리더용 적절한 라벨이 제공되는지 확인 */
  'should provide proper aria labels': TestContract;
  
  /** 포커스 인디케이터가 표시되는지 확인 */
  'should show focus indicator': TestContract;
}

// ===== TEST CONTRACT INTERFACE =====

/**
 * 개별 테스트 케이스의 계약
 */
export interface TestContract {
  /** 테스트 설명 */
  description: string;
  
  /** 사전 조건 */
  preconditions: string[];
  
  /** 테스트 단계 */
  steps: TestStep[];
  
  /** 기대 결과 */
  expectedResults: string[];
  
  /** 테스트 데이터 */
  testData?: TestData;
  
  /** 태그 (그룹화용) */
  tags: TestTag[];
  
  /** 우선순위 */
  priority: TestPriority;
}

/**
 * 테스트 단계
 */
export interface TestStep {
  /** 단계 번호 */
  step: number;
  
  /** 액션 설명 */
  action: string;
  
  /** CSS 셀렉터 또는 테스트 ID */
  selector?: string;
  
  /** 입력 데이터 */
  input?: string | number | boolean;
  
  /** 대기 조건 */
  waitFor?: WaitCondition;
}

/**
 * 대기 조건
 */
export interface WaitCondition {
  type: 'visible' | 'hidden' | 'enabled' | 'disabled' | 'text' | 'count';
  selector?: string;
  text?: string;
  timeout?: number;
}

/**
 * 테스트 데이터
 */
export interface TestData {
  /** 테스트용 컨텍스트 ID */
  contextId: string;
  
  /** 테스트용 컨텍스트 이름 */
  contextName: string;
  
  /** 예상 클립보드 내용 */
  expectedClipboardContent: string;
  
  /** 예상 토스트 메시지 */
  expectedToastMessage: string;
}

/**
 * 테스트 태그
 */
export type TestTag = 
  | 'basic' 
  | 'click' 
  | 'error' 
  | 'responsive' 
  | 'accessibility' 
  | 'integration' 
  | 'regression';

/**
 * 테스트 우선순위
 */
export type TestPriority = 'high' | 'medium' | 'low';

// ===== PAGE OBJECT CONTRACTS =====

/**
 * 컨텍스트 상세 페이지 Page Object 계약
 */
export interface ContextDetailPageObject {
  /** 페이지 URL로 이동 */
  goto(contextId: string): Promise<void>;
  
  /** 복사 버튼 요소 가져오기 */
  getCopyButton(): Promise<ElementHandle>;
  
  /** 복사 버튼 클릭 */
  clickCopyButton(): Promise<void>;
  
  /** 복사 버튼 텍스트 가져오기 */
  getCopyButtonText(): Promise<string>;
  
  /** 복사 버튼이 표시되는지 확인 */
  isCopyButtonVisible(): Promise<boolean>;
  
  /** 복사 버튼이 활성화되어 있는지 확인 */
  isCopyButtonEnabled(): Promise<boolean>;
  
  /** 토스트 메시지 가져오기 */
  getToastMessage(): Promise<string>;
  
  /** 클립보드 내용 가져오기 */
  getClipboardContent(): Promise<string>;
  
  /** 버튼 위치 확인 (가장 좌측인지) */
  isCopyButtonLeftmost(): Promise<boolean>;
}

// ===== MOCK DATA CONTRACTS =====

/**
 * 테스트용 모의 데이터
 */
export interface MockTestData {
  /** 유효한 컨텍스트 데이터 */
  validContext: {
    id: string;
    name: string;
    description: string;
    content: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
  
  /** 잘못된 컨텍스트 ID */
  invalidContextId: string;
  
  /** 빈 컨텍스트 ID */
  emptyContextId: string;
  
  /** 긴 컨텍스트 ID (경계값 테스트) */
  longContextId: string;
}

// ===== ASSERTION CONTRACTS =====

/**
 * 커스텀 Assertion 메서드 계약
 */
export interface CustomAssertions {
  /** 버튼이 강조된 스타일을 가지는지 확인 */
  toHaveEmphasizedStyle(element: ElementHandle): Promise<void>;
  
  /** 클립보드에 특정 텍스트가 있는지 확인 */
  toHaveClipboardContent(expectedText: string): Promise<void>;
  
  /** 토스트 메시지가 표시되는지 확인 */
  toShowToastMessage(expectedMessage: string): Promise<void>;
  
  /** 버튼이 특정 상태인지 확인 */
  toHaveButtonState(state: 'default' | 'loading' | 'success' | 'error'): Promise<void>;
}

// ===== TEST CONFIGURATION =====

/**
 * E2E 테스트 설정
 */
export interface E2ETestConfig {
  /** 테스트 실행 브라우저 */
  browsers: ('chromium' | 'firefox' | 'webkit')[];
  
  /** 뷰포트 크기 (반응형 테스트용) */
  viewports: {
    name: string;
    width: number;
    height: number;
  }[];
  
  /** 기본 타임아웃 */
  timeout: number;
  
  /** 스크린샷 설정 */
  screenshot: 'only-on-failure' | 'off' | 'on';
  
  /** 비디오 녹화 설정 */
  video: 'retain-on-failure' | 'off' | 'on';
  
  /** 테스트 데이터 베이스 URL */
  baseUrl: string;
}

// ===== PERFORMANCE TEST CONTRACTS =====

/**
 * 성능 테스트 계약
 */
export interface PerformanceTestContract {
  /** 복사 버튼 클릭 응답 시간 */
  'copy button click response time should be under 100ms': TestContract;
  
  /** 클립보드 API 호출 시간 */
  'clipboard api call should complete within 1 second': TestContract;
  
  /** 토스트 메시지 표시 시간 */
  'toast message should appear within 500ms': TestContract;
  
  /** 버튼 상태 리셋 시간 */
  'button state should reset within 2 seconds': TestContract;
}
