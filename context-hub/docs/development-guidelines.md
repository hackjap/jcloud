# Development Guidelines

## 🚀 새 페이지 생성 가이드

### 1. 페이지 생성 체크리스트

#### 기본 구조
- [ ] `PageLayout` 컴포넌트 사용
- [ ] 적절한 제목과 아이콘 설정
- [ ] Back Button 포함 (필요시)
- [ ] 액션 버튼 추가 (필요시)

#### 디자인 시스템 준수
- [ ] 색상 시스템 준수 (emerald-600, gray-50 등)
- [ ] 반응형 디자인 적용
- [ ] 일관된 간격 및 패딩 사용
- [ ] 애니메이션 및 전환 효과 적용

#### 접근성
- [ ] aria-label 추가
- [ ] 키보드 네비게이션 지원
- [ ] 적절한 시맨틱 HTML 사용
- [ ] 색상 대비 확인

### 2. 페이지 생성 템플릿

```typescript
import { useState, useEffect } from 'react';
import { FileText, Plus } from 'lucide-react';
import { Button } from '../components/ui/button';
import { PageLayout } from '../components/layout/PageLayout';
import { ContentSection } from '../components/layout/ContentSection';

export function NewPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 데이터 로딩 로직
  }, []);

  const actionButton = (
    <Button 
      className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2 min-h-[44px]"
    >
      <Plus className="w-4 h-4" />
      새 항목 추가
    </Button>
  );

  return (
    <PageLayout
      title="페이지 제목"
      subtitle="페이지 설명"
      icon={<FileText className="w-5 h-5 text-emerald-600" />}
      actionButton={actionButton}
    >
      <ContentSection title="콘텐츠 섹션" icon={FileText}>
        {/* 페이지 콘텐츠 */}
      </ContentSection>
    </PageLayout>
  );
}
```

## 🧩 컴포넌트 생성 가이드

### 1. 컴포넌트 생성 체크리스트

#### 기본 구조
- [ ] TypeScript 인터페이스 정의
- [ ] Props 타입 정의
- [ ] 기본값 설정 (필요시)
- [ ] children prop 지원 (필요시)

#### 스타일링
- [ ] 디자인 시스템 색상 사용
- [ ] 반응형 클래스 적용
- [ ] 호버 및 포커스 상태 스타일
- [ ] 전환 애니메이션 적용

#### 접근성
- [ ] aria-label 또는 aria-labelledby 추가
- [ ] 키보드 이벤트 처리
- [ ] 포커스 관리
- [ ] 스크린 리더 지원

### 2. 컴포넌트 템플릿

```typescript
import { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface ComponentProps {
  children?: ReactNode;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Component({
  children,
  className,
  variant = 'default',
  size = 'md'
}: ComponentProps) {
  const baseClasses = 'transition-all duration-200';
  const variantClasses = {
    default: 'bg-emerald-600 text-white hover:bg-emerald-700',
    outline: 'border border-gray-200 bg-white hover:bg-gray-50',
    ghost: 'hover:bg-gray-100'
  };
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <div
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </div>
  );
}
```

## 🎨 스타일링 가이드

### 1. 색상 사용 규칙

#### Primary Colors
```typescript
// 메인 액션, 활성 상태
'bg-emerald-600'
'text-emerald-600'
'border-emerald-600'

// 배경, 하이라이트
'bg-emerald-50'
'bg-emerald-100'

// 강조, 액센트
'bg-emerald-800'
'text-emerald-800'
```

#### Neutral Colors
```typescript
// 페이지 배경
'bg-gray-50'

// 컴포넌트 배경
'bg-gray-100'

// 테두리
'border-gray-200'

// 텍스트
'text-gray-600'
'text-gray-900'
```

### 2. 간격 및 패딩

#### 표준 간격
```typescript
// 작은 간격
'gap-1' 'p-1' 'm-1'

// 기본 간격
'gap-2' 'p-2' 'm-2'

// 중간 간격
'gap-4' 'p-4' 'm-4'

// 큰 간격
'gap-6' 'p-6' 'm-6'

// 매우 큰 간격
'gap-8' 'p-8' 'm-8'
```

### 3. 반응형 디자인

#### Breakpoint 사용
```typescript
// 모바일 우선
'text-sm md:text-base lg:text-lg'

// 그리드 시스템
'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

// 간격 조정
'px-4 md:px-6 lg:px-8'
```

## 🔧 코드 품질 가이드

### 1. TypeScript 사용

#### 타입 정의
```typescript
// 인터페이스 정의
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

// Props 타입
interface ComponentProps {
  user: User;
  onUpdate?: (user: User) => void;
  className?: string;
}

// 상태 타입
type LoadingState = 'idle' | 'loading' | 'success' | 'error';
```

#### 제네릭 사용
```typescript
interface ApiResponse<T> {
  data: T;
  total: number;
  page: number;
}

function useApi<T>(url: string): ApiResponse<T> | null {
  // API 호출 로직
}
```

### 2. 에러 처리

#### 에러 바운더리
```typescript
import { ErrorBoundary } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className="text-center py-12">
      <h2 className="text-lg font-semibold text-gray-900 mb-2">오류가 발생했습니다</h2>
      <p className="text-gray-600 mb-4">{error.message}</p>
      <Button onClick={resetErrorBoundary}>다시 시도</Button>
    </div>
  );
}

<ErrorBoundary FallbackComponent={ErrorFallback}>
  <Component />
</ErrorBoundary>
```

#### API 에러 처리
```typescript
try {
  const data = await api.getData();
  setData(data);
} catch (error) {
  console.error('API 호출 실패:', error);
  setError(error instanceof Error ? error.message : '알 수 없는 오류');
} finally {
  setLoading(false);
}
```

### 3. 성능 최적화

#### 메모이제이션
```typescript
import { useMemo, useCallback } from 'react';

// 계산된 값 메모이제이션
const filteredData = useMemo(() => {
  return data.filter(item => item.status === 'active');
}, [data]);

// 함수 메모이제이션
const handleClick = useCallback((id: string) => {
  // 클릭 핸들러 로직
}, []);
```

#### 지연 로딩
```typescript
import { lazy, Suspense } from 'react';

const LazyComponent = lazy(() => import('./LazyComponent'));

<Suspense fallback={<div>로딩 중...</div>}>
  <LazyComponent />
</Suspense>
```

## 📝 문서화 가이드

### 1. 컴포넌트 문서화

#### JSDoc 주석
```typescript
/**
 * 사용자 카드 컴포넌트
 * 
 * @param user - 표시할 사용자 정보
 * @param onEdit - 편집 버튼 클릭 핸들러
 * @param onDelete - 삭제 버튼 클릭 핸들러
 * @param className - 추가 CSS 클래스
 * 
 * @example
 * ```tsx
 * <UserCard
 *   user={user}
 *   onEdit={() => handleEdit(user.id)}
 *   onDelete={() => handleDelete(user.id)}
 * />
 * ```
 */
export function UserCard({ user, onEdit, onDelete, className }: UserCardProps) {
  // 컴포넌트 로직
}
```

### 2. README 업데이트

#### 컴포넌트 사용법
```markdown
## UserCard

사용자 정보를 카드 형태로 표시하는 컴포넌트입니다.

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| user | User | - | 표시할 사용자 정보 |
| onEdit | (id: string) => void | - | 편집 버튼 클릭 핸들러 |
| onDelete | (id: string) => void | - | 삭제 버튼 클릭 핸들러 |
| className | string | - | 추가 CSS 클래스 |

### 사용 예시

```tsx
import { UserCard } from './components/UserCard';

<UserCard
  user={user}
  onEdit={() => handleEdit(user.id)}
  onDelete={() => handleDelete(user.id)}
/>
```
```

## 🧪 테스트 가이드

### 1. 단위 테스트

#### 컴포넌트 테스트
```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { UserCard } from './UserCard';

describe('UserCard', () => {
  const mockUser = {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com'
  };

  it('사용자 정보를 올바르게 표시한다', () => {
    render(<UserCard user={mockUser} />);
    
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
  });

  it('편집 버튼 클릭 시 핸들러가 호출된다', () => {
    const onEdit = jest.fn();
    render(<UserCard user={mockUser} onEdit={onEdit} />);
    
    fireEvent.click(screen.getByLabelText('편집'));
    expect(onEdit).toHaveBeenCalledWith('1');
  });
});
```

### 2. 통합 테스트

#### 페이지 테스트
```typescript
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { UserListPage } from './UserListPage';

describe('UserListPage', () => {
  it('사용자 목록을 로드하고 표시한다', async () => {
    render(
      <BrowserRouter>
        <UserListPage />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('사용자 목록')).toBeInTheDocument();
    });
  });
});
```

## 🔄 리뷰 프로세스

### 1. 코드 리뷰 체크리스트

#### 기능적 요구사항
- [ ] 요구사항이 올바르게 구현되었는가?
- [ ] 에러 케이스가 적절히 처리되었는가?
- [ ] 성능 이슈가 없는가?

#### 코드 품질
- [ ] TypeScript 타입이 올바르게 정의되었는가?
- [ ] 함수와 변수명이 명확한가?
- [ ] 중복 코드가 없는가?
- [ ] 적절한 주석이 있는가?

#### 디자인 시스템
- [ ] 디자인 시스템을 준수하는가?
- [ ] 반응형 디자인이 적용되었는가?
- [ ] 접근성이 고려되었는가?
- [ ] 애니메이션이 부드러운가?

### 2. 리뷰 코멘트 예시

```markdown
## 👍 좋은 점
- 디자인 시스템을 잘 따르고 있습니다
- TypeScript 타입 정의가 명확합니다
- 에러 처리가 적절합니다

## 🔧 개선 제안
- 이 부분을 재사용 가능한 컴포넌트로 분리하면 좋겠습니다
- aria-label을 추가해주세요
- 로딩 상태 처리를 추가해주세요

## 🐛 버그
- 모바일에서 레이아웃이 깨집니다
- 키보드 네비게이션이 작동하지 않습니다
```

이 가이드라인을 따라 개발하면 일관된 디자인과 높은 품질의 코드를 유지할 수 있습니다.
