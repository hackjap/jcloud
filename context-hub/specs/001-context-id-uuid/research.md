# Research: 컨텍스트 ID 복사 버튼 구현

## Technical Decisions

### 1. 클립보드 API 구현 방식
**Decision**: 기존 `copyToClipboard` 유틸리티 함수 활용  
**Rationale**: 
- `apps/frontend/src/utils/deepLink.ts`에 이미 견고한 클립보드 구현이 존재
- 보안 컨텍스트 및 브라우저 호환성 fallback 포함
- `navigator.clipboard.writeText()` (모던 브라우저) + `document.execCommand('copy')` (레거시 브라우저) 지원
**Alternatives considered**: 
- 새로운 클립보드 함수 작성 → 중복 코드 생성 우려
- 직접 `navigator.clipboard` 사용 → 에러 핸들링 및 호환성 처리 부족

### 2. 버튼 애니메이션 패턴
**Decision**: `ACTION_BUTTON_CONFIG` + 강조 스타일 적용  
**Rationale**:
- 기존 액션 버튼들(Edit, Delete, Refresh)과 일관된 애니메이션 유지
- `whileHover: {y: -1, scale: 1.02}`, `whileTap: {scale: 0.98}` 패턴 재사용
- 추가로 시각적 강조를 위한 그라디언트 배경 적용
**Alternatives considered**:
- 완전히 새로운 애니메이션 → 디자인 일관성 저해
- 애니메이션 없음 → 사용자 피드백 부족

### 3. 버튼 디자인 강조 방식
**Decision**: 시그니처 Context Hub 그라디언트 스타일 적용  
**Rationale**:
- `ColorTestPage.tsx`에서 확인된 시그니처 버튼 패턴 활용
- `bg-gradient-to-r from-context-primary-600 via-context-primary-600 to-context-primary-700` 스타일
- 기존 회색 버튼들과 차별화하면서도 브랜드 일관성 유지
**Alternatives considered**:
- 단순 색상 변경 → 충분한 강조 효과 부족
- 크기 확대 → 레이아웃 불균형 우려

### 4. 반응형 디자인 구현
**Decision**: 기존 패턴 유지 (`hidden sm:inline`, `sm:hidden` 클래스)  
**Rationale**:
- 기존 액션 버튼들의 반응형 패턴과 동일하게 적용
- 모바일: "Copy", 데스크탑: "Copy ID" 또는 "Copy"
- `gap-2 sm:gap-3` 간격 일관성 유지
**Alternatives considered**:
- 고정 라벨 → 모바일에서 공간 부족
- 아이콘만 사용 → 기능 식별 어려움

### 5. 에러 핸들링 및 피드백
**Decision**: `toast` (Sonner) 메시지 활용  
**Rationale**:
- 기존 페이지에서 이미 `import { toast } from 'sonner'` 사용 중
- 성공: "컨텍스트 ID 복사 완료", 실패: "복사에 실패했습니다" 메시지
- 비침습적이면서도 명확한 피드백 제공
**Alternatives considered**:
- alert() 사용 → 사용자 경험 저해
- 인라인 상태 표시 → 복잡한 상태 관리 필요

## Browser Compatibility Analysis

### Clipboard API 지원 현황 (2025년 기준)
- **Modern browsers**: Chrome 66+, Firefox 63+, Safari 13.1+, Edge 79+
- **Fallback**: `document.execCommand('copy')` 레거시 브라우저 지원
- **Security requirements**: HTTPS 또는 localhost 환경 필수
- **TypeScript support**: DOM 타입 정의 완전 지원

### 구현 안정성
- 기존 `copyToClipboard` 함수에서 에러 핸들링 완비
- try-catch 블록으로 실패 시 사용자 친화적 메시지 제공
- 보안 컨텍스트 체크 (`window.isSecureContext`) 포함

## Implementation Patterns Found

### 1. 기존 복사 기능 패턴
```typescript
// apps/frontend/src/utils/deepLink.ts L203-227
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      // ... 레거시 구현
      return result;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};
```

### 2. 기존 액션 버튼 구조 패턴
```typescript
// apps/frontend/src/pages/ContextDetailPage.tsx L717-747
<motion.button
  {...ACTION_BUTTON_CONFIG}
  onClick={handleEdit}
  className="
    group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2
    bg-gray-100 hover:bg-blue-50
    text-gray-700 hover:text-blue-600
    font-medium text-xs sm:text-sm rounded-lg
    border border-gray-200 hover:border-blue-200
    shadow-sm hover:shadow-md
    transition-all duration-200
    min-w-0 flex-shrink-0
  "
  title="Edit context"
>
```

### 3. 토스트 메시지 패턴
```typescript
// 기존 페이지에서 사용되는 패턴
await navigator.clipboard.writeText(contentToCopy);
toast.success('복사 완료');
// 또는
toast.error('복사에 실패했습니다.');
```

## 성능 고려사항

### 클립보드 접근 성능
- `navigator.clipboard.writeText()`: 비동기 작업, 일반적으로 <10ms
- fallback `document.execCommand()`: 동기 작업, 무시할 수 있는 성능 영향
- 사용자 제스처 필요: 클릭 이벤트 내에서만 동작

### 메모리 사용량
- UUID 문자열 (36자): 무시할 수 있는 메모리 사용량
- 임시 textarea 생성 (fallback): 즉시 정리되므로 메모리 누수 없음

## Accessibility 확인사항

### 키보드 접근성
- 기존 버튼들과 동일한 `focus:outline-none focus:ring-2` 패턴 적용
- 탭 순서: 기존 액션 버튼들과 논리적 순서 유지

### 스크린 리더 지원
- `title` 속성으로 버튼 기능 설명 제공
- 성공/실패 토스트 메시지는 aria-live 영역에서 자동 안내

### Reduced Motion 지원
- 기존 `usePrefersReducedMotion` 훅 활용
- 모션 민감 사용자를 위한 애니메이션 축소 지원

---

## 결론

모든 기술적 요소가 기존 코드베이스에서 확인되었으며, 새로운 라이브러리나 복잡한 구현 없이 기존 패턴을 활용하여 안정적으로 구현 가능합니다.
