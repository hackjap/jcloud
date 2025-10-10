# MCP Server Test Structure

이 디렉터리는 MCP 서버의 테스트를 기능별로 체계화한 구조를 제공합니다.

## 폴더 구조

```
test/
├── fixtures/           # 테스트 데이터 및 공통 도구
│   ├── data.py        # 테스트용 Mock 데이터 클래스
│   └── helpers.py     # 테스트 헬퍼 함수들
├── unit/              # 단위 테스트
│   ├── test_utilities.py      # 유틸리티 함수 테스트
│   ├── test_context_ops.py    # 컨텍스트 관련 연산 테스트
│   ├── test_project_ops.py    # 프로젝트 관련 연산 테스트
│   ├── test_search_ops.py     # 검색 관련 연산 테스트
│   └── test_embedding_ops.py  # 임베딩 관련 연산 테스트
├── integration/       # 통합 테스트
│   └── test_mcp_tools.py      # MCP 도구 통합 테스트
├── mcp/               # MCP 프로토콜 테스트
│   └── test_message_handling.py # MCP 메시지 처리 테스트
├── conftest.py        # pytest 설정 및 공통 fixture
└── test_structure_validation.py # 구조 검증 테스트
```

## 테스트 카테고리

### 1. 단위 테스트 (unit/)
- **목적**: 개별 함수와 클래스의 기능 검증
- **범위**: 단일 함수 또는 메소드
- **마커**: `@pytest.mark.unit`

### 2. 통합 테스트 (integration/)
- **목적**: 여러 컴포넌트 간의 상호작용 검증
- **범위**: MCP 도구들의 end-to-end 동작
- **마커**: `@pytest.mark.integration`

### 3. MCP 프로토콜 테스트 (mcp/)
- **목적**: MCP 메시지 처리 및 프로토콜 준수 검증
- **범위**: MCP 표준 준수성
- **마커**: `@pytest.mark.mcp`

## 테스트 실행

### 전체 테스트 실행
```bash
uv run pytest test/
```

### 카테고리별 테스트 실행
```bash
# 단위 테스트만
uv run pytest test/unit/ -v

# 통합 테스트만
uv run pytest test/integration/ -v

# MCP 프로토콜 테스트만
uv run pytest test/mcp/ -v

# 구조 검증 테스트
uv run pytest test/test_structure_validation.py -v
```

### 마커를 이용한 실행
```bash
# 단위 테스트만
uv run pytest -m unit

# 통합 테스트만
uv run pytest -m integration

# MCP 테스트만
uv run pytest -m mcp
```

## Fixtures 및 테스트 데이터

### conftest.py가 fixtures/ 폴더에 없는 이유

`conftest.py` 파일은 `fixtures/` 폴더가 아닌 `test/` 루트에 위치합니다. 이는 pytest의 동작 방식 때문입니다:

#### pytest의 conftest.py 발견 규칙
- pytest는 테스트 실행 시 **자동으로** `conftest.py` 파일을 찾아 로드
- 테스트 디렉터리 계층구조에서 **상위부터 하위로** `conftest.py`를 검색
- 각 `conftest.py`의 fixtures는 **해당 디렉터리와 하위 디렉터리**에서만 사용 가능

#### 위치별 스코프 비교
```
test/
├── conftest.py           # ✅ 전역: unit/, integration/, mcp/ 모든 테스트에서 사용 가능
├── unit/
│   └── conftest.py       # unit/ 테스트에서만 사용 가능 (필요시 추가)
├── integration/
│   └── conftest.py       # integration/ 테스트에서만 사용 가능 (필요시 추가)
└── fixtures/
    └── conftest.py       # ❌ 의미 없음 (여기엔 테스트 파일이 없음)
```

#### fixtures/ 폴더의 실제 역할
- **pytest fixtures(`@pytest.fixture`)와는 다른 개념**
- 테스트에 사용되는 **Mock 데이터 클래스**와 **헬퍼 함수들** 저장
- "test fixtures"라는 일반적인 용어(테스트용 고정 데이터)의 의미

#### 만약 conftest.py를 fixtures/로 이동하면?
```python
# ❌ test/fixtures/conftest.py로 이동 시
pytest test/unit/test_utilities.py
# → FixtureLookupError: fixture 'sample_context' not found
```

현재 구조는 **pytest 컨벤션을 올바르게 따르면서** 코드를 논리적으로 정리한 최적의 구조입니다.

### 공통 Fixtures (conftest.py)
- `async_client_mocker`: HTTP 클라이언트 모킹
- `sample_context`, `sample_contexts`: 샘플 컨텍스트 데이터
- `default_headers`: 기본 요청 헤더
- `mock_successful_context_response`: 성공 응답 모킹
- `mock_error_responses`: 에러 응답 모킹

### 테스트 데이터 (fixtures/data.py)
- `MockContext`: 테스트용 컨텍스트 데이터 클래스 (※ `Test*` 접두사 사용 시 pytest가 테스트 클래스로 오인)
- `MockWorkspace`: 테스트용 워크스페이스 데이터 클래스
- `MockProject`: 테스트용 프로젝트 데이터 클래스
- `TEST_CONTEXTS`: 미리 정의된 테스트 컨텍스트들
- `RESPONSE_TEMPLATES`: 일반적인 응답 템플릿들

### 헬퍼 함수 (fixtures/helpers.py)
- `run_async()`: 비동기 함수를 동기적으로 실행
- `make_response()`: Mock HTTP 응답 생성
- `AsyncClientMocker`: HTTP 클라이언트 모킹 클래스

### ⚠️ 중요: fixtures/ vs conftest.py 구분
- **`fixtures/`**: 순수한 Python 모듈 (일반적인 import로 사용)
- **`conftest.py`**: pytest 전용 설정 파일 (자동 로드되는 fixtures)

## 네이밍 규칙

### 테스트 파일
- `test_*.py` 형식으로 명명
- 기능별로 그룹화 (`test_context_ops.py`, `test_search_ops.py` 등)

### 테스트 클래스
- `Test*` 접두사 사용
- 기능별로 그룹화 (`TestContextOperations`, `TestSearchOperations` 등)

### 테스트 함수
- `test_*` 접두사 사용
- 의도가 명확한 설명형 이름 (`test_get_context_success`, `test_search_empty_query` 등)

### Mock 데이터 클래스
- `Mock*` 접두사 사용 (pytest가 `Test*`를 테스트 클래스로 인식하는 것을 방지)
- **잘못된 예**: `TestContext` → pytest가 테스트 클래스로 오인하여 경고 발생
- **올바른 예**: `MockContext` → 명확한 데이터 클래스임을 표시

### 📁 폴더명 규칙
- `fixtures/`: 테스트 데이터 및 헬퍼 함수 (pytest fixture와 혼동 주의)
- `unit/`: 단위 테스트
- `integration/`: 통합 테스트
- `mcp/`: MCP 프로토콜 관련 테스트

## 베스트 프랙티스

1. **AAA 패턴 준수**: Arrange, Act, Assert
2. **설명형 docstring**: Given-When-Then 형식 사용
3. **독립성**: 각 테스트는 다른 테스트에 의존하지 않음
4. **반복성**: 동일한 결과를 보장
5. **격리**: Mock을 통한 외부 의존성 제거

## 추가할 수 있는 도구들

향후 다른 MCP 도구들이 추가될 때 다음과 같이 확장할 수 있습니다:

1. **새로운 단위 테스트**: `test/unit/test_new_tool_ops.py`
2. **통합 테스트 확장**: `test/integration/test_mcp_tools.py`에 새로운 테스트 클래스 추가
3. **특화 테스트**: 복잡한 도구의 경우 별도 디렉터리 생성 (예: `test/new_tool/`)

이 구조를 통해 테스트 코드의 가독성과 유지보수성이 크게 향상되었습니다.

## 자주 묻는 질문 (FAQ)

### Q: 왜 conftest.py가 fixtures/ 폴더에 없나요?
**A**: pytest는 `conftest.py`를 특별하게 처리합니다. `test/conftest.py`는 모든 하위 테스트에서 사용할 수 있지만, `test/fixtures/conftest.py`는 fixtures 폴더 내에서만 사용 가능합니다. 우리의 fixtures는 모든 테스트에서 사용되어야 하므로 루트에 위치해야 합니다.

### Q: fixtures/ 폴더와 pytest fixture의 차이점은?
**A**:
- **`fixtures/` 폴더**: 일반적인 Python 모듈들 (데이터 클래스, 헬퍼 함수)
- **pytest fixture**: `@pytest.fixture` 데코레이터를 사용한 테스트 설정 함수

### Q: 왜 TestContext를 MockContext로 변경했나요?
**A**: pytest는 `Test*`로 시작하는 모든 클래스를 테스트 클래스로 인식합니다. 데이터 클래스를 `TestContext`로 명명하면 pytest가 이를 테스트 클래스로 오인하여 경고가 발생합니다.

### Q: 새로운 MCP 도구를 추가할 때 어디에 테스트를 작성해야 하나요?
**A**:
1. **단위 테스트**: `test/unit/test_new_tool_ops.py`
2. **통합 테스트**: `test/integration/test_mcp_tools.py`에 새 클래스 추가
3. **복잡한 도구**: 별도 폴더 생성 (예: `test/new_tool/`)

### Q: 테스트를 특정 카테고리만 실행하려면?
**A**:
```bash
# 폴더별 실행
uv run pytest test/unit/ -v

# 마커별 실행
uv run pytest -m unit -v
```