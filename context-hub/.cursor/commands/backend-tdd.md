---
description: 백엔드 TDD 워크플로우 - Red/Green/Refactor 사이클 자동화
argument-hint: [feature_scope] [feature_name] [requirements]
allowed-tools: Bash(uv:*), Bash(pytest:*), Read(@apps/backend/CLAUDE.md), Edit, Write, Bash(cd:apps/backend), Bash(command:*), Bash(test:*), Bash(mkdir:*), Bash(case:*), Bash(echo:*)
file-references: "@apps/backend/CLAUDE.md", "@apps/backend/pyproject.toml", "@apps/backend/tests/conftest.py"
---

### Goal
- TDD 원칙에 따라 실패 테스트 작성 → 최소 구현 → 리팩터링 사이클을 통해 백엔드 기능을 구현합니다.

### Prerequisites
```bash
cd apps/backend
command -v uv || { echo "uv 설치 필요: curl -LsSf https://astral.sh/uv/install.sh | sh"; exit 1; }
uv sync  # 의존성 동기화
[ -d "tests" ] || { echo "tests 디렉토리 없음"; exit 1; }
```

### Steps

1) **인자 수집 및 환경 확인**
   - feature_scope: [api|service|crud|model|util]
   - feature_name: 기능명 (snake_case, 50자 이내)
   - requirements: 구현할 요구사항 (500자 이내)
   
   ```bash
   # 기존 테스트 상태 확인 (옵션)
   uv run pytest --tb=short -q || echo "기존 테스트 실패 - 계속하시겠습니까?"
   ```

2) **테스트 파일 경로 결정**
   ```bash
   case $feature_scope in
     "api") test_dir="tests/integration"; prod_path="app/api/v1/${feature_name}/" ;;
     "service") test_dir="tests/unit"; prod_path="app/services/${feature_name}_service.py" ;;
     "crud") test_dir="tests/unit"; prod_path="app/crud/${feature_name}.py" ;;
     "model") test_dir="tests/unit"; prod_path="app/models/${feature_name}.py" ;;
     "util") test_dir="tests/unit"; prod_path="app/utils/${feature_name}.py" ;;
     *) echo "오류: 잘못된 feature_scope '$feature_scope'. 허용된 값: [api|service|crud|model|util]." >&2; exit 1 ;;
   esac
   mkdir -p $test_dir
   ```

3) **🔴 RED: 실패 테스트 작성**
   - 테스트 템플릿 생성 (Edit/Write 도구 사용)
   - AAA 패턴 적용: Given/When/Then
   - `uv run pytest $test_dir/test_${feature_name}_*.py -v` (실패 확인)

4) **🟢 GREEN: 최소 구현**
   - 테스트를 통과하는 최소한의 코드 작성
   - `uv run pytest $test_dir/test_${feature_name}_*.py -v` (통과 확인)
   - `uv run pytest --tb=short` (회귀 테스트)

5) **🔄 REFACTOR: 품질 개선**
   ```bash
   uv run ruff check app/ --fix  # 스타일 검사
   uv run mypy app/              # 타입 검사  
   uv run black app/             # 포맷팅
   uv run pytest $test_dir/test_${feature_name}_*.py -v  # 재검증
   ```

6) **커버리지 확인 및 최종 검증**
   ```bash
   uv run pytest --cov=app --cov-report=term-missing $test_dir/test_${feature_name}_*.py
   uv run pytest  # 전체 테스트 최종 확인
   ```

7) **완료 안내**
   - TDD 사이클 완료 상태 확인
   - 다음 단계 가이드: 커밋 → git-push 커맨드

### Error Handling
- **uv environment issues**: 가상환경 재생성 가이드
- **Existing test failures**: 충돌 해결 전략 제시
- **Import errors**: Python path 및 모듈 구조 확인
- **Database connection failures**: 테스트 DB 설정 가이드
