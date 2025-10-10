# 고급 기능

MkDocs Material의 고급 기능들을 활용하여 더욱 강력한 문서 사이트를 만드는 방법을 설명합니다.

## 고급 네비게이션

### 즉시 로딩 (Instant Loading)

```yaml
theme:
  features:
    - navigation.instant
    - navigation.instant.prefetch
```

페이지 간 이동이 SPA처럼 빠르게 동작합니다.

### 네비게이션 탭

```yaml
theme:
  features:
    - navigation.tabs
    - navigation.tabs.sticky
```

최상위 섹션이 상단 탭으로 표시됩니다.

### 섹션 인덱스

```yaml
theme:
  features:
    - navigation.indexes
```

섹션 폴더의 `index.md`가 섹션 대표 페이지로 사용됩니다.

## 고급 검색

### 검색 하이라이팅

```yaml
theme:
  features:
    - search.highlight
    - search.share
```

### 검색 언어 설정

```yaml
plugins:
  - search:
      lang:
        - ko
        - en
      separator: '[\s\-\.]+'
```

### 검색 제외

```markdown
---
search:
  exclude: true
---

# 이 페이지는 검색에서 제외됩니다
```

## 콘텐츠 고급 기능

### 코드 주석

````markdown
```python
def hello_world():
    print("Hello, World!")  # (1)!
```

1. 이것은 코드 주석입니다.
````

### 코드 복사 버튼

```yaml
theme:
  features:
    - content.code.copy
    - content.code.annotate
```

### 탭 그룹

```markdown
=== "Python"
`python
    print("Hello from Python!")
    `

=== "JavaScript"
`javascript
    console.log("Hello from JavaScript!");
    `
```

## 소셜 카드

### 자동 생성

```yaml
plugins:
  - social:
      cards_layout_options:
        background_color: '#0891b2'
        color: '#ffffff'
```

### 커스텀 레이아웃

```yaml
plugins:
  - social:
      cards_layout: custom
      cards_layout_dir: layouts
```

## 태그 시스템

### 기본 설정

```yaml
plugins:
  - tags:
      tags_file: tags.md
```

### 태그 사용

```markdown
---
tags:
  - Python
  - Tutorial
  - Beginner
---

# Python 튜토리얼
```

### 태그 페이지

```markdown
# Tags

다음은 관련 태그 목록입니다:

<!-- material/tags -->
```

## 블로그 기능

### 블로그 설정

```yaml
plugins:
  - blog:
      blog_dir: blog
      blog_toc: true
      post_date_format: full
      post_url_format: '{date}/{slug}'
```

### 블로그 포스트

```markdown
---
draft: false
date: 2024-01-15
categories:
  - Tutorial
  - MkDocs
authors:
  - your-name
---

# 블로그 포스트 제목

블로그 포스트 내용...

<!-- more -->

자세한 내용이 여기에...
```

## 국제화 (i18n)

### 다국어 설정

```yaml
plugins:
  - i18n:
      default_language: ko
      languages:
        ko: 한국어
        en: English
      nav_translations:
        ko:
          Home: 홈
          Guide: 가이드
```

### 언어별 콘텐츠

```
docs/
├── index.md
├── index.en.md
├── guide/
│   ├── index.md
│   └── index.en.md
```

## 고급 마크다운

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

### 다이어그램

```yaml
markdown_extensions:
  - pymdownx.superfences:
      custom_fences:
        - name: mermaid
          class: mermaid
          format: !!python/name:pymdownx.superfences.fence_code_format
```

````markdown
```mermaid
graph LR
    A[Start] --> B{Decision}
    B -->|Yes| C[Action 1]
    B -->|No| D[Action 2]
```
````

### 키보드 키

```yaml
markdown_extensions:
  - pymdownx.keys
```

```markdown
키 조합: ++ctrl+alt+del++
단일 키: ++enter++
```

## 성능 최적화

### 이미지 최적화

```yaml
plugins:
  - optimize:
      enabled: !ENV [CI, false]
      optimize_png: true
      optimize_jpg: true
      cache: true
```

### 빌드 최적화

```yaml
plugins:
  - minify:
      minify_html: true
      minify_css: true
      minify_js: true
      htmlmin_opts:
        remove_comments: true
        remove_empty_space: true
```

### 캐싱

```yaml
plugins:
  - search:
      prebuild_index: true
  - git-revision-date-localized:
      enable_creation_date: true
      type: timeago
```

## API 문서 자동 생성

### MkDocStrings

```yaml
plugins:
  - mkdocstrings:
      handlers:
        python:
          options:
            docstring_style: google
            show_source: false
            heading_level: 2
```

```markdown
::: my_module.my_function
options:
show_root_heading: true
show_source: true
```

## 커스텀 플러그인

### 간단한 플러그인

```python
from mkdocs.plugins import BasePlugin
from mkdocs.config import config_options

class MyPlugin(BasePlugin):
    config_scheme = (
        ('option1', config_options.Type(str, default='default')),
    )

    def on_page_content(self, html, page, config, files):
        # 페이지 콘텐츠 수정
        return html.replace('old', 'new')
```

### 플러그인 등록

```python
# setup.py
from setuptools import setup

setup(
    name='mkdocs-my-plugin',
    entry_points={
        'mkdocs.plugins': [
            'my_plugin = my_plugin:MyPlugin',
        ]
    }
)
```

!!! tip "고급 기능 활용 팁" - 필요한 기능만 선별적으로 활성화하세요 - 성능에 미치는 영향을 고려하세요 - 정기적으로 플러그인을 업데이트하세요

!!! warning "주의사항" - 너무 많은 플러그인은 빌드 성능을 저하시킬 수 있습니다 - 일부 기능은 특정 브라우저에서만 동작할 수 있습니다
