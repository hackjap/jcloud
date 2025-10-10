# 문제 해결

MkDocs Material 사용 중 자주 발생하는 문제들과 해결 방법을 정리했습니다.

## 설치 관련 문제

### Python 버전 호환성

**문제**: MkDocs Material이 설치되지 않습니다.

**해결방법**:

```bash
# Python 버전 확인
python --version

# Python 3.8 이상 필요
pip install --upgrade pip
pip install mkdocs-material
```

### 의존성 충돌

**문제**: 플러그인 설치 시 의존성 충돌이 발생합니다.

**해결방법**:

```bash
# 가상환경 사용
python -m venv mkdocs-env
source mkdocs-env/bin/activate  # Linux/Mac
# mkdocs-env\Scripts\activate  # Windows

pip install mkdocs-material
```

## 빌드 오류

### Markdown 파싱 오류

**문제**: `ERROR - Error reading page` 메시지가 나타납니다.

**해결방법**:

1. 파일 인코딩을 UTF-8로 확인
2. Markdown 문법 검증
3. 특수 문자 이스케이프

```markdown
<!-- 잘못된 예 -->

# Title with <angle brackets>

<!-- 올바른 예 -->

# Title with &lt;angle brackets&gt;
```

### 이미지 로드 실패

**문제**: 이미지가 표시되지 않습니다.

**해결방법**:

```markdown
<!-- 상대 경로 사용 -->

![이미지](../images/example.png)

<!-- 절대 경로 (docs 폴더 기준) -->

![이미지](/images/example.png)
```

### 링크 깨짐

**문제**: 내부 링크가 작동하지 않습니다.

**해결방법**:

```yaml
# mkdocs.yml
use_directory_urls: true # 기본값
```

```markdown
<!-- 올바른 내부 링크 -->

[설정 가이드](../setup/configuration.md)
[API 참조](../../reference/api.md)
```

## 테마 관련 문제

### 커스텀 CSS가 적용되지 않음

**문제**: 추가한 CSS 스타일이 반영되지 않습니다.

**해결방법**:

```yaml
# mkdocs.yml
extra_css:
  - stylesheets/extra.css
```

```css
/* docs/stylesheets/extra.css */
/* CSS 특명도를 높여서 적용 */
.md-content h1 {
  color: #ff0000 !important;
}
```

### 폰트가 로드되지 않음

**문제**: 커스텀 폰트가 표시되지 않습니다.

**해결방법**:

```yaml
theme:
  font:
    text: Roboto
    code: Roboto Mono
  # 또는 false로 설정하여 시스템 폰트 사용
  font: false
```

## 플러그인 오류

### 플러그인 충돌

**문제**: 여러 플러그인 사용 시 오류가 발생합니다.

**해결방법**:

```yaml
plugins:
  - search # 항상 첫 번째
  - minify:
      enabled: !ENV [CI, false]
  - git-revision-date-localized:
      type: date
```

### 검색이 작동하지 않음

**문제**: 사이트 검색 기능이 동작하지 않습니다.

**해결방법**:

```yaml
plugins:
  - search:
      lang: ko
      prebuild_index: true
```

## 성능 문제

### 빌드 시간이 너무 오래 걸림

**문제**: 대용량 사이트의 빌드가 느립니다.

**해결방법**:

```bash
# 개발 시 더티 리로드 사용
mkdocs serve --dirtyreload

# 불필요한 플러그인 비활성화
# mkdocs.yml
plugins:
  - search
  - git-revision-date-localized:
      enabled: !ENV CI
```

### 메모리 부족

**문제**: 빌드 중 메모리 부족 오류가 발생합니다.

**해결방법**:

```yaml
# 이미지 최적화 플러그인 조정
plugins:
  - optimize:
      optimize_png: false # PNG 최적화 비활성화
      cache: true # 캐시 활성화
```

## 배포 문제

### GitHub Pages 배포 실패

**문제**: `mkdocs gh-deploy` 명령이 실패합니다.

**해결방법**:

```bash
# 리포지토리 설정 확인
git remote -v

# 강제 배포
mkdocs gh-deploy --force

# 커스텀 도메인 설정
echo "docs.example.com" > docs/CNAME
```

### 상대 경로 문제

**문제**: 배포된 사이트에서 링크가 깨집니다.

**해결방법**:

```yaml
# mkdocs.yml
site_url: https://username.github.io/repository-name/
use_directory_urls: true
```

## 일반적인 워크플로우 문제

### 설정 파일 검증

```bash
# 설정 파일 문법 검사
mkdocs config

# 빌드 전 검증
mkdocs build --strict
```

### 로그 분석

```bash
# 상세 로그로 문제 파악
mkdocs serve --verbose
mkdocs build --verbose 2>&1 | tee build.log
```

### 캐시 문제

```bash
# 브라우저 캐시 무시
Ctrl+Shift+R (Chrome)
Cmd+Shift+R (Mac Chrome)

# MkDocs 캐시 정리
rm -rf site/
mkdocs build --clean
```

## 디버깅 체크리스트

### 기본 확인사항

- [ ] Python 3.8+ 설치됨
- [ ] MkDocs Material 최신 버전
- [ ] `mkdocs.yml` 문법 올바름
- [ ] 모든 Markdown 파일이 UTF-8 인코딩
- [ ] 이미지 파일 경로가 올바름

### 고급 확인사항

- [ ] 플러그인 호환성 확인
- [ ] 커스텀 CSS/JS 문법 검증
- [ ] 네트워크 연결 상태
- [ ] 권한 설정 (파일/디렉토리)

!!! tip "디버깅 팁"
문제가 발생했을 때는 최소한의 설정으로 시작해서 점진적으로 기능을 추가해보세요.

!!! example "도움 요청하기"
문제가 해결되지 않으면 다음 정보와 함께 도움을 요청하세요:

    - 운영체제 및 Python 버전
    - MkDocs Material 버전
    - 완전한 오류 메시지
    - 최소 재현 가능한 예제
