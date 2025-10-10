# Data Model: 컨텍스트 ID 복사 버튼

## Core Entities

### Context Entity (기존)
컨텍스트 상세 페이지에서 사용되는 기존 Context 타입
```typescript
interface Context {
  id: string;           // 🎯 복사 대상 UUID
  name: string;
  description?: string;
  content: string | Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  metadata?: {
    tags?: string[];
    // ...
  };
}
```

**Validation Rules**:
- `id`: UUID v4 형식 필수 (예: "550e8400-e29b-41d4-a716-446655440000")
- 복사 버튼은 `id`가 존재할 때만 활성화

### ClipboardData Interface (새로 정의)
클립보드 복사 작업의 상태와 데이터를 관리
```typescript
interface ClipboardData {
  text: string;         // 복사할 텍스트 (context.id)
  success: boolean;     // 복사 성공 여부
  error?: string;       // 실패 시 오류 메시지
  timestamp: number;    // 복사 실행 시점
}
```

**Validation Rules**:
- `text`: 빈 문자열 불가, 최대 길이 1000자
- `timestamp`: Date.now() 값

### ButtonState Interface (새로 정의)
복사 버튼의 UI 상태 관리
```typescript
interface CopyButtonState {
  isLoading: boolean;   // 복사 진행 중
  isSuccess: boolean;   // 복사 성공 상태 (일시적)
  isError: boolean;     // 복사 실패 상태 (일시적)
  lastCopiedAt?: number; // 마지막 복사 시점
}
```

**State Transitions**:
1. **Initial**: `{isLoading: false, isSuccess: false, isError: false}`
2. **Loading**: `{isLoading: true, isSuccess: false, isError: false}`
3. **Success**: `{isLoading: false, isSuccess: true, isError: false}`
4. **Error**: `{isLoading: false, isSuccess: false, isError: true}`
5. **Reset**: 2초 후 Initial 상태로 복귀

## Data Flow

### 1. 컨텍스트 ID 복사 프로세스
```
사용자 클릭 
→ ButtonState.isLoading = true
→ copyToClipboard(context.id) 호출
→ 성공 시: ButtonState.isSuccess = true + toast.success()
→ 실패 시: ButtonState.isError = true + toast.error()
→ 2초 후: ButtonState 초기화
```

### 2. 클립보드 API 호출 흐름
```
copyToClipboard(context.id)
→ navigator.clipboard 지원 확인
→ HTTPS 보안 컨텍스트 확인
→ 성공: Promise<true> 반환
→ 실패: fallback (document.execCommand) 시도
→ 최종 실패: Promise<false> 반환 + 에러 로깅
```

## Relationships

### Component Hierarchy
```
ContextDetailPage
├── Header Section
│   ├── Left: Title + Description + Badges
│   └── Right: Action Buttons
│       ├── CopyButton (🆕 가장 좌측)
│       ├── RetryEmbedding (조건부)
│       ├── EditButton
│       ├── DeleteButton
│       └── RefreshButton
```

### Data Dependencies
- **Context**: Page level 상태 (기존)
- **CopyButtonState**: 컴포넌트 내부 상태 (새로 추가)
- **Toast notifications**: Global state (Sonner)

## Error Handling

### 클립보드 API 에러 시나리오
1. **보안 컨텍스트 부족**: HTTP 환경에서 clipboard API 비활성화
2. **사용자 권한 거부**: 브라우저에서 클립보드 접근 차단
3. **브라우저 미지원**: 구형 브라우저에서 fallback 실패
4. **네트워크 오류**: 일시적 시스템 오류

### Error Recovery Strategy
```typescript
try {
  const success = await copyToClipboard(context.id);
  if (success) {
    // 성공 처리
    toast.success('컨텍스트 ID 복사 완료');
  } else {
    // fallback 실패
    toast.error('복사에 실패했습니다. 브라우저를 확인해주세요.');
  }
} catch (error) {
  // 예외 발생
  console.error('Copy failed:', error);
  toast.error('예기치 못한 오류가 발생했습니다.');
}
```

## Performance Considerations

### Memory Management
- **ButtonState**: 가벼운 불린 플래그들로 구성, 메모리 영향 최소
- **ClipboardData**: 임시 객체, 즉시 가비지 컬렉션 대상
- **Context.id**: 기존 데이터 참조, 추가 메모리 사용 없음

### Rendering Optimization
- 버튼 상태 변경 시에만 리렌더링
- 애니메이션은 CSS transform 활용 (리플로우 방지)
- 토스트 메시지는 포털을 통해 격리된 렌더링

## Security Constraints

### 클립보드 접근 보안
- **HTTPS 필수**: 프로덕션 환경에서 secure context 요구
- **User gesture**: 사용자 클릭 이벤트 내에서만 실행
- **Cross-origin isolation**: 별도 도메인에서 접근 불가

### 데이터 보호
- **컨텍스트 ID**: 민감하지 않은 식별자 (UUID)
- **로깅**: 복사 실패 시에도 ID 값은 로그에 기록하지 않음
- **세션 지속성**: 클립보드 내용은 앱 세션과 무관하게 유지

---

## 구현 우선순위

1. **High**: CopyButtonState 타입 정의
2. **High**: copyToClipboard 유틸리티 연동
3. **Medium**: 에러 핸들링 및 토스트 메시지
4. **Low**: 버튼 상태 애니메이션 효과
