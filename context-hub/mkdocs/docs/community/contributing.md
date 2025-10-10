# 기여하기

MkDocs Material 프로젝트에 기여하는 방법을 안내합니다.

## 기여 전 준비사항

### 개발 환경 설정

```bash
# 1. 저장소 포크 및 클론
git clone https://github.com/YOUR_USERNAME/mkdocs-material.git
cd mkdocs-material

# 2. 가상 환경 생성
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate   # Windows

# 3. 개발 의존성 설치
pip install -e .
pip install -r requirements.txt

# 4. Node.js 환경 설정 (테마 개발 시)
npm install
```

### 코드 스타일

```bash
# 코드 포맷팅
black src/
isort src/

# 린팅
flake8 src/
mypy src/
```

## 기여 유형

### 문서 개선

가장 접근하기 쉬운 기여 방법입니다.

**기여 가능한 영역:**

- 오타 및 문법 오류 수정
- 명확하지 않은 설명 개선
- 예제 코드 추가
- 번역 작업

**작업 과정:**

```bash
# 1. 새 브랜치 생성
git checkout -b fix/documentation-typo

# 2. 문서 수정
# docs/ 폴더 내 마크다운 파일 편집

# 3. 변경사항 확인
mkdocs serve

# 4. 커밋 및 푸시
git add .
git commit -m "docs: fix typo in installation guide"
git push origin fix/documentation-typo
```

### 버그 수정

**버그 수정 과정:**

1. **이슈 확인**: GitHub Issues에서 버그 확인
2. **재현**: 로컬에서 버그 재현
3. **수정**: 코드 수정
4. **테스트**: 수정사항 테스트
5. **PR 생성**: Pull Request 생성

```bash
# 테스트 실행
python -m pytest tests/
```

### 새 기능 개발

**개발 전 확인사항:**

- GitHub Discussions에서 기능 논의
- 메인테이너와 사전 논의
- 설계 문서 작성

**개발 과정:**

```bash
# 1. 기능 브랜치 생성
git checkout -b feature/new-awesome-feature

# 2. 기능 구현
# src/ 폴더 내 코드 수정

# 3. 테스트 작성
# tests/ 폴더에 테스트 추가

# 4. 문서 업데이트
# docs/ 폴더에 관련 문서 추가/수정
```

## Pull Request 가이드라인

### PR 제목 규칙

```
<type>(<scope>): <description>

예시:
feat(search): add advanced search filters
fix(navigation): resolve mobile menu issue
docs(setup): improve installation instructions
```

**타입:**

- `feat`: 새 기능
- `fix`: 버그 수정
- `docs`: 문서 변경
- `style`: 코드 스타일 변경
- `refactor`: 리팩토링
- `test`: 테스트 추가/수정
- `chore`: 빌드 프로세스 또는 도구 변경

### PR 설명 템플릿

```markdown
## 변경 사항

간단한 변경 사항 요약

## 동기 및 맥락

왜 이 변경이 필요한가요?

## 변경 유형

- [ ] 버그 수정 (기존 기능을 깨뜨리지 않는 변경)
- [ ] 새 기능 (기존 기능을 깨뜨리지 않는 변경)
- [ ] 호환성 깨짐 (기존 기능에 영향을 주는 수정이나 기능)
- [ ] 문서 업데이트

## 테스트 방법

이 변경사항을 어떻게 테스트했나요?

## 체크리스트

- [ ] 내 코드가 프로젝트의 스타일 가이드를 따름
- [ ] 자가 검토 완료
- [ ] 이해하기 어려운 부분에 주석 추가
- [ ] 관련 문서 변경사항 반영
- [ ] 변경사항으로 인한 경고가 없음
- [ ] 새 기능에 대한 테스트 추가
- [ ] 새 기능이 기존 테스트를 통과함
```

## 코드 리뷰 과정

### 리뷰어 가이드라인

- **건설적 피드백**: 개선 제안과 함께 구체적인 의견 제공
- **빠른 응답**: 24-48시간 내 1차 피드백
- **코드 품질**: 가독성, 성능, 보안 측면 검토

### 기여자 가이드라인

- **피드백 수용**: 리뷰 의견을 적극적으로 수용
- **질문하기**: 이해되지 않는 부분은 질문
- **인내심**: 여러 번의 수정이 필요할 수 있음

## 테스트 작성

### 단위 테스트

```python
# tests/test_feature.py
import pytest
from mkdocs_material.feature import new_feature

def test_new_feature():
    """새 기능이 예상대로 작동하는지 테스트"""
    result = new_feature("input")
    assert result == "expected_output"

def test_new_feature_with_edge_case():
    """경계 조건에서의 동작 테스트"""
    with pytest.raises(ValueError):
        new_feature(None)
```

### 통합 테스트

```python
def test_full_build_process():
    """전체 빌드 과정이 정상 작동하는지 테스트"""
    # 테스트 사이트 생성
    # 빌드 실행
    # 결과 검증
```

## 문서 작성 가이드

### 마크다운 스타일

````markdown
# 제목은 명확하고 간결하게

## 섹션 제목은 동사로 시작

### 예제 코드는 언어 지정

```python
def example():
    return "Hello, World!"
```
````

!!! tip "유용한 팁"
사용자에게 도움이 되는 팁을 제공하세요.

!!! warning "주의사항"
잠재적인 문제나 제한사항을 명시하세요.

````

### API 문서
```python
def new_function(param1: str, param2: int = 0) -> str:
    """함수의 간단한 설명.

    Args:
        param1: 첫 번째 매개변수 설명
        param2: 두 번째 매개변수 설명 (기본값: 0)

    Returns:
        반환값에 대한 설명

    Raises:
        ValueError: 매개변수가 유효하지 않을 때

    Example:
        >>> new_function("hello", 5)
        "hello5"
    """
````

## 릴리즈 과정

### 버전 관리

- **Semantic Versioning** 사용
- `MAJOR.MINOR.PATCH` 형식
- 변경 사항에 따른 적절한 버전 증가

### 변경 로그

```markdown
## [1.2.0] - 2024-01-15

### Added

- 새로운 검색 필터 기능
- 다크 모드 개선

### Changed

- 네비게이션 메뉴 스타일 업데이트

### Fixed

- 모바일에서 메뉴 버그 수정
- IE 11 호환성 문제 해결

### Deprecated

- 구버전 API는 다음 릴리즈에서 제거 예정
```

## 커뮤니티 지원

### 새로운 기여자 멘토링

- 처음 기여하는 분들을 위한 가이드
- "good first issue" 라벨 활용
- Discord/Slack 채널에서 실시간 지원

### 코드 리뷰 문화

- 서로 배우는 기회로 활용
- 긍정적이고 건설적인 피드백
- 다양한 관점과 경험 존중

!!! success "성공적인 기여를 위한 팁" - 작게 시작하세요 (문서 개선, 작은 버그 수정) - 커뮤니티와 소통하세요 - 인내심을 가지고 지속적으로 참여하세요 - 다른 기여자들의 코드를 읽고 배우세요

!!! info "도움이 필요하면"
언제든지 GitHub Discussions나 Issues에서 질문해주세요. 커뮤니티가 도와드릴게요!
