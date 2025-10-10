# 명령어 참조

MkDocs의 모든 CLI 명령어와 옵션을 정리했습니다.

## 기본 명령어

### new

새로운 MkDocs 프로젝트를 생성합니다.

```bash
mkdocs new [디렉토리명]
mkdocs new my-project
```

### serve

개발 서버를 시작합니다.

```bash
mkdocs serve
mkdocs serve --dev-addr=127.0.0.1:8000  # 포트 지정
mkdocs serve --dirtyreload               # 빠른 리로드
mkdocs serve --watch-theme               # 테마 변경 감지
```

**주요 옵션:**

- `--dev-addr`: 서버 주소 및 포트 지정
- `--strict`: 경고를 오류로 처리
- `--dirtyreload`: 변경된 파일만 다시 빌드
- `--watch-theme`: 테마 파일 변경 감지

### build

정적 사이트를 빌드합니다.

```bash
mkdocs build
mkdocs build --clean         # 기존 빌드 파일 정리 후 빌드
mkdocs build --strict        # 경고 시 빌드 중단
mkdocs build --site-dir dist # 출력 디렉토리 지정
```

**주요 옵션:**

- `--clean`: 빌드 전 출력 디렉토리 정리
- `--site-dir`: 출력 디렉토리 지정 (기본값: site)
- `--strict`: 경고를 오류로 처리
- `--quiet`: 출력 최소화

### gh-deploy

GitHub Pages에 배포합니다.

```bash
mkdocs gh-deploy
mkdocs gh-deploy --force     # 강제 푸시
mkdocs gh-deploy --clean     # 빌드 전 정리
```

**주요 옵션:**

- `--clean`: 배포 전 정리
- `--message`: 커밋 메시지 지정
- `--remote-branch`: 원격 브랜치 지정 (기본값: gh-pages)
- `--force`: 강제 푸시

## 고급 사용법

### 설정 파일 지정

```bash
mkdocs serve -f custom-config.yml
mkdocs build --config-file mkdocs-prod.yml
```

### 상세 로그 출력

```bash
mkdocs serve --verbose
mkdocs build -v
```

### 도움말 보기

```bash
mkdocs --help
mkdocs serve --help
mkdocs build --help
```

## 환경 변수

### 일반적인 환경 변수

```bash
export MKDOCS_CONFIG_FILE=mkdocs-prod.yml
export MKDOCS_SITE_DIR=dist
```

### 플러그인별 환경 변수

```bash
export ENABLE_PDF_EXPORT=1    # PDF 내보내기 활성화
export CI=true                # CI 환경에서 특정 플러그인 활성화
```

!!! tip "개발 팁"
개발 중에는 `mkdocs serve --dirtyreload`를 사용하면 빌드 시간을 크게 단축할 수 있습니다.
