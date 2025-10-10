# 팁과 요령

MkDocs Material을 더 효율적으로 사용할 수 있는 팁과 숨겨진 기능들을 소개합니다.

## 개발 효율성

### 빠른 개발 서버

```bash
# 변경된 파일만 다시 빌드 (대용량 사이트에 유용)
mkdocs serve --dirtyreload

# 테마 파일 변경도 감지
mkdocs serve --watch-theme
```

### 자동 새로고침 비활성화

```yaml
# mkdocs.yml
dev_addr: 127.0.0.1:8000
use_directory_urls: false
```

### 빌드 시간 단축

```yaml
plugins:
  - search:
      lang: ko
  - minify:
      minify_html: true
      minify_css: true
      htmlmin_opts:
        remove_comments: true
```

## 콘텐츠 작성 팁

### 키보드 단축키 표시

```markdown
키보드 단축키: ++ctrl+c++ 를 눌러 복사하세요.
조합키: ++ctrl+shift+p++ 로 명령 팔레트를 여세요.
```

결과: ++ctrl+c++, ++ctrl+shift+p++

### 이모지 활용

```yaml
markdown_extensions:
  - pymdownx.emoji:
      emoji_index: !!python/name:material.extensions.emoji.twemoji
      emoji_generator: !!python/name:material.extensions.emoji.to_svg
```

```markdown
:octicons-heart-fill-24:{ .heart } MkDocs Material
:material-information-outline: 정보
:fontawesome-solid-rocket: 빠른 시작
```

### 수학 표현식

```yaml
markdown_extensions:
  - pymdownx.arithmatex:
      generic: true

extra_javascript:
  - javascripts/mathjax.js
  - https://polyfill.io/v3/polyfill.min.js?features=es6
  - https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js
```

```markdown
인라인 수식: $E = mc^2$

블록 수식:

$$
\frac{n!}{k!(n-k)!} = \binom{n}{k}
$$
```

## 고급 네비게이션

### 섹션 숨기기

```yaml
theme:
  features:
    - navigation.tabs.sticky # 탭을 상단에 고정
    - navigation.prune # 큰 사이트에서 성능 향상
```

### 커스텀 404 페이지

```html
<!-- docs/404.md -->
--- title: 페이지를 찾을 수 없습니다 --- # 페이지를 찾을 수 없습니다 요청하신
페이지가 존재하지 않습니다. [홈으로 돌아가기](../){ .md-button
.md-button--primary }
```

### 브레드크럼 네비게이션

```yaml
theme:
  features:
    - navigation.path
```

## 검색 최적화

### 검색 제외

```markdown
---
search:
  exclude: true
---

# 이 페이지는 검색에서 제외됩니다
```

### 검색 부스팅

```markdown
---
search:
  boost: 2
---

# 이 페이지는 검색 결과에서 우선순위가 높습니다
```

### 커스텀 검색 언어

```yaml
plugins:
  - search:
      lang:
        - ko
        - en
      separator: '[\s\-\.]+'
```

## 소셜 카드

### 자동 소셜 카드 생성

```yaml
plugins:
  - social:
      cards_layout_options:
        background_color: '#2094f3'
        color: '#ffffff'
```

### 커스텀 소셜 카드

```markdown
---
social:
  cards_layout: custom
---

# 커스텀 소셜 카드가 있는 페이지
```

## 배포 최적화

### GitHub Actions 캐싱

```yaml
# .github/workflows/ci.yml
- uses: actions/cache@v3
  with:
    key: mkdocs-material-${{ env.cache_id }}
    path: ~/.cache
    restore-keys: |
      mkdocs-material-
```

### 정적 파일 최적화

```yaml
plugins:
  - optimize:
      enabled: !ENV [CI, false]
      optimize_png: true
      optimize_jpg: true
      cache: true
```

## 디버깅 팁

### 상세 로그 출력

```bash
mkdocs serve --verbose
mkdocs build --verbose
```

### 설정 검증

```bash
mkdocs config  # 현재 설정 출력
```

### 플러그인 상태 확인

```yaml
plugins:
  - search:
      enabled: !ENV [DEBUG, true]
```

## 고급 커스터마이징

### 커스텀 CSS 변수

```css
/* docs/stylesheets/extra.css */
:root {
  --md-primary-fg-color: #ee0a24;
  --md-primary-fg-color--light: #7dc6ff;
  --md-primary-fg-color--dark: #023e8a;
}
```

### JavaScript 훅

```javascript
// docs/javascripts/extra.js
window.addEventListener('DOMContentLoaded', function () {
  // 페이지 로드 후 실행할 코드
  console.log('Documentation loaded!');
});
```

### 조건부 콘텐츠

```markdown
{% if config.site_url %}
프로덕션 환경에서만 보이는 내용
{% endif %}

{% if not config.dev %}
개발 환경에서는 숨겨지는 내용
{% endif %}
```

!!! tip "프로 팁"
이러한 팁들을 조합하여 나만의 최적화된 문서 사이트를 만들어보세요!

!!! warning "주의사항"
고급 기능을 사용할 때는 항상 백업을 유지하고 단계별로 테스트하세요.
