# 예제 모음

실제 사용 사례와 설정 예제들을 모았습니다.

## 완전한 mkdocs.yml 예제

### 기본 문서 사이트

```yaml
site_name: My Documentation
site_url: https://mydocs.example.com
site_description: 프로젝트 문서
site_author: Your Name

theme:
  name: material
  language: ko
  palette:
    - scheme: default
      primary: blue
      accent: blue
      toggle:
        icon: material/brightness-7
        name: Switch to dark mode
    - scheme: slate
      primary: blue
      accent: blue
      toggle:
        icon: material/brightness-4
        name: Switch to light mode
  features:
    - navigation.tabs
    - navigation.sections
    - navigation.expand
    - navigation.top
    - search.highlight
    - content.code.copy

markdown_extensions:
  - admonition
  - pymdownx.details
  - pymdownx.superfences
  - pymdownx.highlight:
      anchor_linenums: true
  - pymdownx.inlinehilite
  - pymdownx.snippets
  - attr_list

nav:
  - 홈: index.md
  - 가이드:
      - 시작하기: guide/getting-started.md
      - 설치: guide/installation.md
  - API 참조: api/index.md
  - 정보: about.md
```

### API 문서 사이트

```yaml
site_name: API Documentation
theme:
  name: material
  features:
    - navigation.tabs
    - navigation.indexes
    - content.code.copy
    - content.code.annotate

plugins:
  - search
  - mkdocstrings:
      handlers:
        python:
          options:
            docstring_style: google
            show_source: false

markdown_extensions:
  - pymdownx.highlight:
      anchor_linenums: true
  - pymdownx.inlinehilite
  - pymdownx.snippets
  - pymdownx.superfences:
      custom_fences:
        - name: mermaid
          class: mermaid
          format: !!python/name:pymdownx.superfences.fence_code_format

nav:
  - 홈: index.md
  - API:
      - 개요: api/index.md
      - 인증: api/auth.md
      - 엔드포인트: api/endpoints.md
  - 예제: examples/index.md
```

## 코드 블록 예제

### 기본 코드 블록

````markdown
```python
def hello_world():
    print("Hello, World!")
```
````

### 라인 번호가 있는 코드 블록

````markdown
```python linenums="1"
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
```
````

### 하이라이트된 라인

````markdown
```python hl_lines="2 3"
def example():
    # 이 라인이 하이라이트됩니다
    # 이 라인도 하이라이트됩니다
    return True
```
````

## Admonition 예제

### 기본 사용법

```markdown
!!! note
이것은 노트입니다.

!!! warning
이것은 경고입니다.

!!! tip "커스텀 제목"
커스텀 제목을 가진 팁입니다.
```

### 접을 수 있는 Admonition

```markdown
??? info "접을 수 있는 정보"
기본적으로 접혀있는 정보입니다.

???+ example "펼쳐진 예제"
기본적으로 펼쳐진 예제입니다.
```

## 탭 예제

```markdown
=== "Python"
`python
    print("Hello from Python!")
    `

=== "JavaScript"
`javascript
    console.log("Hello from JavaScript!");
    `

=== "Bash"
`bash
    echo "Hello from Bash!"
    `
```

## 테이블 예제

### 기본 테이블

```markdown
| 기능     | 설명             | 상태 |
| -------- | ---------------- | ---- |
| 검색     | 전체 텍스트 검색 | ✅   |
| 다크모드 | 어두운 테마      | ✅   |
| 인쇄     | PDF 출력         | 🚧   |
```

### 정렬된 테이블

```markdown
| 왼쪽 정렬    | 가운데 정렬  |  오른쪽 정렬 |
| :----------- | :----------: | -----------: |
| 텍스트       |    텍스트    |       텍스트 |
| 더 긴 텍스트 | 더 긴 텍스트 | 더 긴 텍스트 |
```

!!! example "더 많은 예제"
[Material for MkDocs 공식 문서](https://squidfunk.github.io/mkdocs-material/)에서 더 많은 예제를 확인할 수 있습니다.
