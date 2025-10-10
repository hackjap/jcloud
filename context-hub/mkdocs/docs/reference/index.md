# API 참조

MkDocs Material의 모든 설정 옵션과 기능들에 대한 완전한 참조 가이드입니다.

## 참조 가이드

이 섹션에서는 다음과 같은 내용을 다룹니다:

### [구성 옵션](config.md)

- `mkdocs.yml` 설정 파일의 모든 옵션
- 테마별 설정
- 플러그인 구성

### [명령어](commands.md)

- MkDocs CLI 명령어
- 빌드 및 배포 옵션
- 개발 서버 옵션

### [예제](examples.md)

- 실제 사용 사례
- 설정 예제
- 코드 스니펫

## 빠른 참조

### 기본 명령어

```bash
mkdocs new [dir-name]    # 새 프로젝트 생성
mkdocs serve             # 개발 서버 시작
mkdocs build             # 사이트 빌드
mkdocs gh-deploy         # GitHub Pages 배포
```

### 주요 설정

```yaml
site_name: 사이트 이름
theme:
  name: material
nav:
  - 홈: index.md
```

!!! tip "팁"
특정 설정이나 기능을 찾을 때는 페이지 내 검색을 활용하세요.
