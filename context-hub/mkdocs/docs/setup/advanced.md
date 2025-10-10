# 고급 설정

MkDocs Material의 고급 설정 및 커스터마이징 방법을 설명합니다.

## 플러그인 설정

### 검색 플러그인

```yaml
plugins:
  - search:
      lang: ko
```

### 기타 유용한 플러그인

```yaml
plugins:
  - search
  - minify:
      minify_html: true
  - git-revision-date-localized:
      type: date
```

## 확장 기능

### 코드 하이라이팅

```yaml
markdown_extensions:
  - pymdownx.highlight:
      anchor_linenums: true
  - pymdownx.inlinehilite
  - pymdownx.snippets
  - pymdownx.superfences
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

## 커스텀 CSS/JS

### 커스텀 스타일시트

```yaml
extra_css:
  - stylesheets/extra.css
```

### 커스텀 JavaScript

```yaml
extra_javascript:
  - javascripts/extra.js
```

!!! warning "주의사항"
고급 설정을 변경할 때는 백업을 유지하고 단계별로 테스트하세요.
