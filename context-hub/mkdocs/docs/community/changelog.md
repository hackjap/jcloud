# 변경 사항

MkDocs Material의 주요 버전별 변경 사항을 정리했습니다.

!!! info "최신 정보"
전체 변경 사항은 [GitHub Releases](https://github.com/squidfunk/mkdocs-material/releases)에서 확인할 수 있습니다.

## 2024년 주요 업데이트

### v9.4.0 (2024년 1월)

**새로운 기능:**

- 🎨 **개선된 다크 모드**: 더 나은 색상 대비와 가독성
- 🔍 **고급 검색 기능**: 검색 결과 하이라이팅 개선
- 📱 **모바일 최적화**: 터치 인터페이스 개선
- 🚀 **성능 향상**: 빌드 시간 20% 단축

**주요 변경사항:**

```yaml
# 새로운 네비게이션 기능
theme:
  features:
    - navigation.instant.prefetch # 즉시 프리페치
    - navigation.path # 브레드크럼
    - navigation.footer # 푸터 네비게이션
```

**버그 수정:**

- Safari에서 검색 결과 표시 문제 해결
- 한글 폰트 렌더링 개선
- 모바일에서 사이드바 스크롤 문제 수정

### v9.3.0 (2023년 11월)

**새로운 기능:**

- 📊 **소셜 카드 자동 생성**: OpenGraph 메타 태그 지원
- 🎯 **태그 시스템**: 콘텐츠 분류 및 필터링
- 🔗 **즉시 미리보기**: 링크 호버 시 미리보기

**플러그인 개선:**

```yaml
plugins:
  - social: # 소셜 카드 생성
      cards_layout: default
  - tags: # 태그 시스템
      tags_file: tags.md
```

### v9.2.0 (2023년 8월)

**주요 개선사항:**

- 🎨 **커스텀 색상 팔레트**: 더 다양한 색상 옵션
- 📝 **블로그 기능**: 내장 블로그 지원
- 🌐 **다국어 지원**: 더 많은 언어 지원

## 2023년 주요 업데이트

### v9.1.0 (2023년 5월)

**새로운 기능:**

- 🔍 **스마트 검색**: AI 기반 검색 결과 개선
- 📱 **PWA 지원**: 오프라인 사용 가능
- 🎯 **접근성 개선**: WCAG 2.1 AA 준수

### v9.0.0 (2023년 1월) - 메이저 업데이트

**주요 변화:**

- 🏗️ **새로운 아키텍처**: 모듈화된 구조
- ⚡ **성능 대폭 개선**: 빌드 시간 50% 단축
- 🎨 **디자인 시스템 리뉴얼**: Material Design 3 적용

**호환성 주의사항:**

```yaml
# v8에서 v9로 업그레이드 시 필요한 변경사항
theme:
  features:
    # 변경됨
    - navigation.tabs.sticky # 이전: navigation.tabs.lock
    - navigation.sections # 설정 방법 변경
```

## 플러그인 생태계

### 2024년 추가된 플러그인

- **mkdocs-git-authors-plugin**: Git 기여자 정보 표시
- **mkdocs-pdf-export-plugin**: PDF 내보내기 개선
- **mkdocs-awesome-pages-plugin**: 고급 페이지 관리

### 인기 플러그인 업데이트

```yaml
plugins:
  - search:
      lang: ko
      prebuild_index: true # 새로운 옵션
  - minify:
      minify_html: true
      cache_safe: true # 캐시 안전성 개선
```

## 테마 변화

### 색상 시스템

```yaml
# v9.4.0 새로운 색상 옵션
theme:
  palette:
    - media: '(prefers-color-scheme: light)'
      scheme: default
      primary: custom # 커스텀 색상 지원
      accent: custom
    - media: '(prefers-color-scheme: dark)'
      scheme: slate
      primary: custom
      accent: custom
```

### 타이포그래피

```yaml
# 향상된 폰트 지원
theme:
  font:
    text: Noto Sans KR # 한글 폰트 개선
    code: JetBrains Mono # 더 많은 코드 폰트 옵션
```

## 성능 개선

### 빌드 최적화

- **증분 빌드**: 변경된 파일만 다시 빌드
- **병렬 처리**: 멀티코어 CPU 활용
- **메모리 사용량**: 50% 감소

### 런타임 최적화

- **코드 분할**: 필요한 JavaScript만 로드
- **이미지 최적화**: WebP 자동 변환
- **CSS 최소화**: 사용하지 않는 스타일 제거

## 접근성 개선

### WCAG 2.1 준수

- **키보드 네비게이션**: 모든 기능 키보드로 접근 가능
- **스크린 리더**: ARIA 레이블 개선
- **색상 대비**: 최소 4.5:1 비율 유지

### 다국어 지원

- **RTL 언어**: 아랍어, 히브리어 지원
- **CJK 폰트**: 중국어, 일본어, 한국어 최적화
- **번역**: 50개 이상 언어 지원

## 마이그레이션 가이드

### v8에서 v9로 업그레이드

```bash
# 1. 백업 생성
cp mkdocs.yml mkdocs.yml.backup

# 2. 최신 버전 설치
pip install --upgrade mkdocs-material

# 3. 설정 파일 업데이트
# mkdocs.yml 수정 필요
```

**주요 변경사항:**

```yaml
# 이전 (v8)
theme:
  features:
    - navigation.tabs.lock

# 신규 (v9)
theme:
  features:
    - navigation.tabs.sticky
```

### 테스트 방법

```bash
# 업그레이드 후 테스트
mkdocs build --strict
mkdocs serve
```

## 로드맵

### 2024년 하반기 계획

- 🤖 **AI 통합**: 자동 목차 생성, 콘텐츠 추천
- 🔧 **개발자 도구**: 플러그인 개발 SDK
- 📊 **분석 도구**: 사용자 행동 분석

### 장기 계획

- **웹 표준**: 최신 웹 기술 적용
- **성능**: 더 빠른 로딩과 렌더링
- **커뮤니티**: 플러그인 생태계 확장

!!! tip "업그레이드 팁"
새 버전으로 업그레이드하기 전에 항상 백업을 만들고, 테스트 환경에서 먼저 검증해보세요.

!!! info "피드백"
새로운 기능에 대한 의견이나 제안사항이 있다면 [GitHub Discussions](https://github.com/squidfunk/mkdocs-material/discussions)에서 공유해주세요.
