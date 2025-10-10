# 기본 설정

MkDocs Material의 기본 설정 방법을 안내합니다.

## 사이트 기본 정보

```yaml
site_name: 사이트 이름
site_url: https://yourdomain.com
site_description: 사이트 설명
site_author: 작성자 이름
```

## 테마 기본 설정

```yaml
theme:
  name: material
  language: ko
```

## 기본 네비게이션

```yaml
nav:
  - 홈: index.md
  - 가이드: guide.md
  - API: api.md
```

!!! info "정보"
`mkdocs.yml` 파일은 YAML 형식으로 작성되며, 들여쓰기가 중요합니다.

## 권장 기본 구성

다음은 새 프로젝트를 위한 권장 기본 구성입니다:

```yaml
site_name: My Documentation
theme:
  name: material
  features:
    - navigation.sections
    - navigation.expand
    - search.highlight

markdown_extensions:
  - admonition
  - pymdownx.details
  - pymdownx.superfences
```
