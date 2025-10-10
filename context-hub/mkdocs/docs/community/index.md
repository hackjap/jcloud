# 커뮤니티

MkDocs Material 커뮤니티에 참여하고 기여하는 방법을 안내합니다.

## 커뮤니티 참여

### 공식 채널

- **GitHub**: [squidfunk/mkdocs-material](https://github.com/squidfunk/mkdocs-material)
- **Discussions**: [GitHub Discussions](https://github.com/squidfunk/mkdocs-material/discussions)
- **Issues**: [버그 리포트 및 기능 요청](https://github.com/squidfunk/mkdocs-material/issues)

### 한국 커뮤니티

- **MkDocs 한국 사용자 그룹** (예시)
- **Stack Overflow**: `mkdocs-material` 태그
- **Reddit**: r/mkdocs

## 도움받기

### 질문하기 전에

1. [문서](../guides/troubleshooting.md) 먼저 확인
2. [FAQ](https://squidfunk.github.io/mkdocs-material/faq/) 검색
3. [기존 이슈](https://github.com/squidfunk/mkdocs-material/issues) 검색

### 좋은 질문 작성법

```markdown
## 환경 정보

- OS: macOS 12.6
- Python: 3.9.7
- MkDocs Material: 9.4.0

## 문제 설명

간단하고 명확한 문제 설명

## 재현 단계

1. mkdocs new test-site
2. cd test-site
3. [설정 변경 내용]
4. mkdocs serve

## 예상 결과

무엇을 기대했는지

## 실제 결과

실제로 어떤 일이 일어났는지

## 추가 정보

관련 설정 파일, 스크린샷 등
```

### 버그 리포트

```markdown
## 버그 설명

버그에 대한 명확하고 간결한 설명

## 재현 방법

1. '...' 으로 이동
2. '....' 클릭
3. '....' 까지 스크롤
4. 오류 확인

## 예상 동작

정상적으로 작동했어야 하는 동작

## 스크린샷

해당되는 경우 스크린샷 첨부

## 환경:

- OS: [예: iOS]
- 브라우저 [예: chrome, safari]
- 버전 [예: 22]
```

## 기여하기

### 기여 방법

1. **문서 개선**: 오타 수정, 번역, 예제 추가
2. **버그 수정**: 코드 수정, 테스트 추가
3. **기능 개발**: 새로운 기능 구현
4. **커뮤니티 지원**: 질문 답변, 가이드 작성

### 시작하기

```bash
# 1. 포크 생성
# GitHub에서 Fork 버튼 클릭

# 2. 로컬에 클론
git clone https://github.com/YOUR_USERNAME/mkdocs-material.git
cd mkdocs-material

# 3. 개발 환경 설정
pip install -e .
pip install -r requirements-dev.txt

# 4. 개발 서버 실행
mkdocs serve
```

### 기여 가이드라인

- [기여 가이드](contributing.md) 숙지
- 코드 스타일 준수
- 테스트 작성
- 문서 업데이트

## 생태계

### 관련 도구들

- **MkDocs**: 핵심 프레임워크
- **Python-Markdown**: Markdown 파싱
- **PyMdown Extensions**: 고급 Markdown 기능

### 유용한 플러그인

- **mkdocs-git-revision-date-localized-plugin**: Git 기반 날짜
- **mkdocs-minify-plugin**: HTML/CSS/JS 압축
- **mkdocs-redirects**: URL 리다이렉션
- **mkdocs-awesome-pages-plugin**: 고급 네비게이션

### 테마와 확장

- **Material Design Icons**: 아이콘 라이브러리
- **FontAwesome**: 추가 아이콘
- **Mermaid**: 다이어그램 생성

## 이벤트와 뉴스

### 업데이트 소식

- [GitHub Releases](https://github.com/squidfunk/mkdocs-material/releases)
- [변경 사항](changelog.md)
- [로드맵](https://github.com/squidfunk/mkdocs-material/discussions)

### 커뮤니티 이벤트

- 온라인 워크숍
- 컨퍼런스 발표
- 사용자 모임

## 성공 사례

### 사용 중인 프로젝트들

- **FastAPI**: https://fastapi.tiangolo.com/
- **Kubernetes**: https://kubernetes.io/
- **TensorFlow**: https://www.tensorflow.org/

### 사례 연구

성공적으로 MkDocs Material을 도입한 프로젝트들의 경험을 공유합니다.

!!! info "참여 환영"
모든 수준의 기여를 환영합니다. 작은 오타 수정부터 큰 기능 개발까지!

!!! tip "커뮤니티 가이드라인"
서로 존중하고 건설적인 피드백을 제공해주세요. 모두가 배울 수 있는 환경을 만들어갑시다.
