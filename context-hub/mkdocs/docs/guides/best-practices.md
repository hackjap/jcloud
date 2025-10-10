# 모범 사례

MkDocs Material을 사용할 때 따라야 할 모범 사례들을 정리했습니다.

## 문서 구조화

### 논리적 구조

```
docs/
├── index.md              # 홈페이지
├── getting-started/       # 시작 가이드
│   ├── index.md
│   ├── installation.md
│   └── quickstart.md
├── user-guide/           # 사용자 가이드
│   ├── index.md
│   ├── basic-usage.md
│   └── advanced-features.md
├── api/                  # API 문서
│   ├── index.md
│   └── endpoints.md
└── contributing.md       # 기여 가이드
```

### 네비게이션 설계

```yaml
nav:
  - 홈: index.md
  - 시작하기:
      - 개요: getting-started/index.md
      - 설치: getting-started/installation.md
      - 빠른 시작: getting-started/quickstart.md
  - 사용자 가이드:
      - 개요: user-guide/index.md
      - 기본 사용법: user-guide/basic-usage.md
      - 고급 기능: user-guide/advanced-features.md
  - API 참조: api/index.md
  - 기여하기: contributing.md
```

## 콘텐츠 작성

### 명확한 제목 사용

```markdown
# 좋은 예: 사용자 인증 설정하기

# 나쁜 예: 인증
```

### 일관된 스타일

- **굵은 글씨**: 중요한 키워드나 UI 요소
- _기울임_: 강조하고 싶은 내용
- `코드`: 파일명, 변수명, 명령어

### 효과적인 Admonition 사용

```markdown
!!! tip "프로 팁"
성능을 향상시키려면 이미지를 최적화하세요.

!!! warning "주의사항"
이 설정을 변경하면 기존 데이터가 손실될 수 있습니다.

!!! example "예제"
실제 코드 예제를 포함하여 설명을 보완하세요.
```

## 코드 문서화

### 명확한 코드 블록

````markdown
```python title="example.py" linenums="1"
def authenticate_user(username, password):
    """사용자 인증을 수행합니다.

    Args:
        username (str): 사용자 이름
        password (str): 비밀번호

    Returns:
        bool: 인증 성공 여부
    """
    return verify_credentials(username, password)
```
````

### 단계별 가이드

````markdown
## 설치 과정

1. **의존성 설치**
   ```bash
   pip install requirements
   ```
````

2. **설정 파일 생성**

   ```bash
   cp config.example.yml config.yml
   ```

3. **서비스 시작**
   ```bash
   python app.py
   ```

````

## 이미지와 미디어

### 이미지 최적화
- WebP 또는 최적화된 PNG/JPEG 사용
- 적절한 크기와 해상도 유지
- alt 텍스트 제공

```markdown
![API 대시보드 스크린샷](images/dashboard.webp "API 대시보드의 주요 기능들")
````

### 다이어그램 활용

```mermaid
graph LR
    A[사용자] --> B[API Gateway]
    B --> C[인증 서비스]
    B --> D[비즈니스 로직]
    D --> E[데이터베이스]
```

## 검색 최적화

### 메타데이터 활용

```yaml
# 페이지 상단에 추가
---
title: 사용자 가이드
description: 애플리케이션의 모든 기능을 활용하는 방법
keywords: [가이드, 사용법, 튜토리얼]
---
```

### 검색 친화적 제목

```markdown
# 데이터베이스 연결 설정하기

## PostgreSQL 연결 구성

### 환경 변수 설정
```

## 유지보수성

### 템플릿 활용

공통 내용은 템플릿으로 만들어 재사용:

```markdown
<!-- templates/installation.md -->

## 필수 요구사항

- Python 3.8+
- 2GB 이상의 RAM
- 10GB 이상의 디스크 공간

{% include "templates/installation.md" %}
```

### 링크 관리

```markdown
<!-- 내부 링크 -->

[설정 가이드](../setup/configuration.md)

<!-- 외부 링크 -->

[Python 공식 문서](https://docs.python.org/3/){ target="\_blank" }
```

### 버전 관리

```yaml
# mkdocs.yml
extra:
  version:
    provider: mike
    default: latest
```

!!! success "핵심 원칙"
사용자 중심으로 생각하고, 명확하고 간결하게 작성하며, 지속적으로 개선하세요.
