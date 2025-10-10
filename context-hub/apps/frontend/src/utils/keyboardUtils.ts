/**
 * 키보드 이벤트 처리를 위한 유틸리티 함수들
 */

/**
 * 현재 포커스된 요소가 입력 가능한 요소인지 확인
 * input, textarea, contentEditable 요소에서는 전역 키보드 단축키를 비활성화해야 함
 */
export function isInputElementFocused(): boolean {
  const activeElement = document.activeElement;
  
  if (!activeElement) return false;
  
  const tagName = activeElement.tagName.toLowerCase();
  
  // 일반적인 입력 요소들
  if (tagName === 'input' || tagName === 'textarea') {
    return true;
  }
  
  // contentEditable 요소 (리치 에디터 등)
  if (activeElement.getAttribute('contenteditable') === 'true') {
    return true;
  }
  
  // select 요소
  if (tagName === 'select') {
    return true;
  }
  
  // ToastUI Editor 관련 요소들
  if (activeElement.closest('.toastui-editor') || 
      activeElement.closest('.ProseMirror') ||
      activeElement.closest('[data-editor]')) {
    return true;
  }
  
  // 기타 에디터 관련 클래스들
  if (activeElement.classList.contains('CodeMirror-code') ||
      activeElement.classList.contains('monaco-editor') ||
      activeElement.closest('.monaco-editor') ||
      activeElement.closest('.CodeMirror')) {
    return true;
  }
  
  return false;
}

/**
 * 전역 키보드 이벤트가 처리되어야 하는지 확인
 * 입력 요소에 포커스가 있으면 false 반환
 */
export function shouldHandleGlobalKeyboardEvent(): boolean {
  return !isInputElementFocused();
}

/**
 * 모달이나 다이얼로그가 열려있을 때만 처리해야 하는 키 이벤트 체크
 * ESC 키 등은 입력 필드에 포커스가 있어도 처리되어야 함
 */
export function shouldHandleModalKeyboardEvent(key: string): boolean {
  // ESC 키는 항상 처리 (모달 닫기용)
  if (key === 'Escape') {
    return true;
  }
  
  // 기타 모달 전용 키들은 입력 필드가 포커스되어 있지 않을 때만 처리
  return shouldHandleGlobalKeyboardEvent();
}

/**
 * 네비게이션 관련 키보드 이벤트가 처리되어야 하는지 확인
 */
export function shouldHandleNavigationKeyboardEvent(): boolean {
  return shouldHandleGlobalKeyboardEvent();
}
