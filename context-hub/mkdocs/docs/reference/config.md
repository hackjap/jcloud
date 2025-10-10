# 구성 옵션

`mkdocs.yml` 파일의 모든 구성 옵션을 상세히 설명합니다.

## 사이트 메타데이터

### 필수 설정

```yaml
site_name: 사이트 이름 # 필수
site_url: https://example.com # 권장
```

### 선택적 메타데이터

```yaml
site_description: 사이트 설명
site_author: 작성자
copyright: Copyright &copy; 2024 Your Name
```

## 테마 설정

### 기본 테마 옵션

```yaml
theme:
  name: material
  language: ko
  direction: ltr
```

### Material 테마 기능

```yaml
theme:
  features:
    - navigation.tabs # 탭 네비게이션
    - navigation.sections # 섹션 구분
    - navigation.expand # 자동 확장
    - navigation.top # 맨 위로 버튼
    - navigation.indexes # 인덱스 페이지
    - navigation.footer # 푸터 네비게이션
    - search.highlight # 검색 하이라이트
    - search.share # 검색 공유
    - content.code.copy # 코드 복사 버튼
    - content.code.annotate # 코드 주석
```

## 마크다운 확장

### 기본 확장

```yaml
markdown_extensions:
  - admonition # 경고 상자
  - attr_list # 속성 목록
  - def_list # 정의 목록
  - footnotes # 각주
  - md_in_html # HTML 안의 Markdown
  - tables # 테이블
  - toc: # 목차
      permalink: true
```

### PyMdown Extensions

```yaml
markdown_extensions:
  - pymdownx.arithmatex # 수학 표현식
  - pymdownx.betterem # 강조 개선
  - pymdownx.caret # 윗첨자/삽입
  - pymdownx.details # 접을 수 있는 상세 정보
  - pymdownx.emoji # 이모지
  - pymdownx.highlight # 코드 하이라이팅
  - pymdownx.inlinehilite # 인라인 코드 하이라이팅
  - pymdownx.keys # 키보드 키
  - pymdownx.mark # 형광펜
  - pymdownx.smartsymbols # 스마트 기호
  - pymdownx.superfences # 향상된 코드 블록
  - pymdownx.tabbed # 탭
  - pymdownx.tasklist # 작업 목록
  - pymdownx.tilde # 취소선/아래첨자
```

!!! note "참고"
모든 확장을 한 번에 활성화할 필요는 없습니다. 필요한 기능만 선택적으로 활성화하세요.
