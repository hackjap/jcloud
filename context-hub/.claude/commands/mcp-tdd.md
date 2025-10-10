---
description: MCP 서버 TDD 워크플로우 - mcp_server_http.py 단일 모듈 아키텍처 기반 도구 개발
argument-hint: [tool_scope|tool_name] [tool_name|requirements] [requirements]
allowed-tools: Bash(uv:*), Bash(pytest:*), Read(@apps/mcp-server/mcp_server_http.py), Edit, Write, Bash(cd:apps/mcp-server), Bash(command:*), Bash(test:*), Bash(mkdir:*), Bash(echo:*)
file-references: "@apps/mcp-server/mcp_server_http.py", "@apps/mcp-server/pyproject.toml", "@apps/mcp-server/test/conftest.py"
---

### Goal
- MCP 서버의 단일 모듈 아키텍처(`mcp_server_http.py`)에 맞춰 TDD 원칙으로 MCP 도구를 개발합니다.
- 실패 테스트 작성 → 최소 구현 → 리팩터링 사이클을 통해 안정적인 MCP 도구를 구현합니다.

### Usage Examples
```bash
# MCP 도구 개발 예시 (완전한 인자)
/mcp-tdd get now_workspace "x-workspace-id 헤더를 통해 워크스페이스 정보 조회"
/mcp-tdd search user_contexts "사용자 ID로 관련 컨텍스트 검색"
/mcp-tdd add project_context "새 프로젝트 컨텍스트 생성 및 임베딩"

# scope 자동 감지 (개발 효율성 향상)
/mcp-tdd get_project_info "프로젝트 UUID 조회 도구"      # get scope 자동 감지
/mcp-tdd search_documents "문서 전문 검색 도구"        # search scope 자동 감지
/mcp-tdd update_embedding "임베딩 상태 업데이트 도구"   # update scope 자동 감지

# 최소 인자 (기본 CRUD 템플릿 사용)
/mcp-tdd add context_metadata    # 표준 add 패턴 적용
/mcp-tdd status embedding_jobs   # 표준 status 패턴 적용
```

### Prerequisites
```bash
cd apps/mcp-server
command -v uv || { echo "uv 설치 필요: curl -LsSf https://astral.sh/uv/install.sh | sh"; exit 1; }
uv sync  # 의존성 동기화
[ -d "test" ] || { echo "test 디렉토리 없음"; exit 1; }
[ -f "mcp_server_http.py" ] || { echo "mcp_server_http.py 없음"; exit 1; }
```

### Steps

1) **인자 수집 및 환경 확인**

   **인자 파싱 규칙**:
   - 첫 번째 인자가 scope이면: `[scope] [tool_name] [requirements]`
   - 첫 번째 인자가 tool_name이면: scope 자동 감지 → `[tool_name] [requirements]`
   - tool_name 패턴으로 scope 감지:
     - `get_*`, `fetch_*`, `retrieve_*` → get scope
     - `search_*`, `find_*`, `query_*` → search scope
     - `add_*`, `create_*`, `insert_*` → add scope
     - `update_*`, `modify_*`, `edit_*` → update scope
     - `delete_*`, `remove_*`, `drop_*` → delete scope
     - `*_status`, `check_*`, `verify_*` → status scope

   **파라미터 검증**:
   - tool_scope: [get|search|add|update|delete|status]
   - tool_name: MCP 도구명 (snake_case, 30자 이내)
   - requirements: 구현할 요구사항 (500자 이내, 생략시 기본 템플릿 사용)

   ```bash
   # 기존 테스트 상태 확인
   uv run --extra test pytest --tb=short -q || echo "기존 테스트 실패 - 계속하시겠습니까?"
   ```

2) **테스트 파일 경로 결정**
   ```bash
   case $tool_scope in
     "get"|"search") test_dir="test/unit"; test_file="test_context_ops.py" ;;
     "add"|"update"|"delete") test_dir="test/unit"; test_file="test_context_ops.py" ;;
     "status") test_dir="test/unit"; test_file="test_embedding_ops.py" ;;
     *) echo "오류: 잘못된 tool_scope '$tool_scope'. 허용된 값: [get|search|add|update|delete|status]." >&2; exit 1 ;;
   esac
   mkdir -p $test_dir
   ```

3) **🔴 RED: 실패 테스트 작성**
   - mcp_server_http.py의 기존 구조 분석
   - 새 MCP 도구 함수 정의 (stub)
   - AAA 패턴 적용: Given/When/Then
   - `uv run --extra test pytest $test_dir/$test_file::test_${tool_name}_* -v` (실패 확인)

4) **🟢 GREEN: 최소 구현**
   - MCP_TOOLS 배열에 도구 정의 추가
   - handle_mcp_message() 분기 추가
   - 핵심 비즈니스 로직 함수 구현
   - `uv run --extra test pytest $test_dir/$test_file::test_${tool_name}_* -v` (통과 확인)
   - `uv run --extra test pytest` (회귀 테스트)

5) **🔄 REFACTOR: 품질 개선**
   ```bash
   # 코드 품질 도구 확인 및 실행 (선택적)
   command -v ruff >/dev/null 2>&1 && {
     echo "Ruff 검사 실행 중..."
     uv run ruff check mcp_server_http.py --fix || echo "Ruff 미설치 - 수동 검토 필요"
     uv run ruff format mcp_server_http.py || echo "Ruff format 실패 - 수동 포맷팅 필요"
   } || echo "Ruff 미설치 - 린트 단계 건너뜀"

   command -v mypy >/dev/null 2>&1 && {
     echo "MyPy 타입 검사 실행 중..."
     uv run mypy mcp_server_http.py || echo "MyPy 검사 실패 - 타입 힌트 수동 검토 필요"
   } || echo "MyPy 미설치 - 타입 검사 건너뜀"

   # 테스트 재검증 (필수)
   uv run --extra test pytest $test_dir/$test_file::test_${tool_name}_* -v
   ```

6) **통합 테스트 및 MCP 프로토콜 검증**
   ```bash
   # 통합 테스트 실행
   uv run --extra test pytest test/integration/test_mcp_tools.py -v

   # MCP 프로토콜 메시지 핸들링 테스트
   uv run --extra test pytest test/mcp/test_message_handling.py -v

   # HTTP 엔드포인트 테스트 (레거시 호환)
   uv run --extra test pytest test/integration/ -k "http_${tool_name}" -v
   ```

7) **커버리지 확인 및 최종 검증**
   ```bash
   uv run --extra test pytest --cov=mcp_server_http --cov-report=term-missing test/unit/
   uv run --extra test pytest  # 전체 테스트 최종 확인
   ```

8) **완료 안내 및 검증**
   - TDD 사이클 완료 상태 확인
   - MCP 도구 정의와 메시지 핸들러 일관성 검증
   - 실제 API 호출 테스트 (curl 예시 제공)
   - 다음 단계 가이드: 커밋 → AI 클라이언트 테스트 → 프로덕션 배포 검토

   **완료 체크리스트**:
   ```bash
   # 1. 모든 테스트 통과 확인
   uv run --extra test pytest -v

   # 2. MCP 도구 목록에 포함 확인
   curl -s http://localhost:8000/tools | jq '.tools[] | select(.name=="TOOL_NAME")'

   # 3. HTTP 엔드포인트 테스트
   curl -X POST http://localhost:8000/tools/TOOL_NAME \
     -H "Content-Type: application/json" \
     -H "REQUIRED_HEADERS" \
     -d '{}' | jq '.'

   # 4. MCP 프로토콜 메시지 테스트 (JSON-RPC)
   curl -X POST http://localhost:8000/mcp \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","id":"1","method":"tools/call","params":{"name":"TOOL_NAME","arguments":{}}}' | jq '.'
   ```

### MCP 서버 아키텍처 준수사항

#### 코드 구조 (mcp_server_http.py)
1. **Imports** - 필요한 모듈 임포트
2. **전역 상수, 설정, 유틸리티** - 타임아웃, URL, 헬퍼 함수
3. **MCP 도구가 아닌 헬퍼 함수** - _perform_*, _create_*, _build_* 함수들
4. **MCP 도구 함수** - get_context, search_context, add_context 등
5. **MCP 도구 API 및 FastAPI 라우트** - MCP_TOOLS, handle_mcp_message, 엔드포인트
6. **main 함수와 엔트리포인트 가드**

#### 필수 구현 요소
- **입력 검증**: 필수 파라미터 체크 및 오류 처리
- **워크스페이스 처리**: `_load_workspace_from_headers()`, `_build_workspace_data()` 활용
- **오류 응답**: `create_error_response()` 표준 형식 사용
- **비동기 처리**: httpx.AsyncClient 사용
- **타임아웃 처리**: 적절한 타임아웃 상수 활용

#### 테스트 요구사항
- **Unit Tests**: 개별 함수 로직 검증 (test/unit/)
- **Integration Tests**: MCP 도구 전체 워크플로우 검증 (test/integration/)
- **Protocol Tests**: JSON-RPC 메시지 처리 검증 (test/mcp/)
- **Fixture 활용**: test/fixtures/의 모킹 데이터 및 헬퍼 사용

### Error Handling & Recovery

#### 일반적인 에러 대응
- **인자 파싱 실패**: scope 자동 감지 시도 → 기본 템플릿 제공 → 사용자 확인 요청
- **중단된 요청**: 현재 진행 단계 확인 → 재시작 지점 안내 → 부분 완료 상태 보존
- **uv environment issues**: 가상환경 재생성 가이드 + 의존성 재설치
- **Existing test failures**: 충돌 해결 전략 제시 + 테스트 격리 옵션

#### 개발 환경 에러
- **Import errors**: Python path 및 모듈 구조 확인 + PYTHONPATH 설정
- **Missing tools**: ruff/mypy 등 누락시 선택적 실행 + 수동 대안 제시
- **Test discovery issues**: pytest 경로 설정 + conftest.py 확인

#### API 연결 에러
- **HTTP connection failures**: Context Hub API 연결 확인 + 로컬 개발 서버 안내
- **MCP message parsing errors**: JSON-RPC 형식 검증 + 스키마 검증
- **Authentication issues**: 헤더 검증 + 권한 확인

#### 복구 전략
- **부분 완료시**: 현재 단계부터 재시작 옵션 제공
- **완전 실패시**: 전체 재시작 + 환경 초기화 옵션
- **테스트 실패시**: 개별 테스트 재실행 + 격리 실행 옵션

### MCP 도구 확장 체크리스트

#### 1. 비즈니스 로직 구현
- [ ] 새 MCP 도구 함수 작성 (async def tool_name)
- [ ] 입력 파라미터 검증 및 타입 힌트
- [ ] Context Hub API 호출 로직
- [ ] 오류 처리 및 응답 포맷팅

#### 2. MCP 프로토콜 통합
- [ ] MCP_TOOLS 배열에 도구 정의 추가
- [ ] inputSchema 정의 (필수/선택 파라미터)
- [ ] handle_mcp_message() 분기 추가
- [ ] JSON-RPC 응답 형식 준수

#### 3. HTTP 엔드포인트 (레거시 호환)
- [ ] `/tools/{tool_name}` FastAPI 라우트 추가
- [ ] ToolRequest/ToolResponse 모델 사용
- [ ] 요청 헤더 처리 및 전달

#### 4. 테스트 완성도
- [ ] 성공 시나리오 테스트
- [ ] 실패 시나리오 테스트 (404, 500, 타임아웃)
- [ ] 워크스페이스/프로젝트 매핑 테스트 (해당시)
- [ ] MCP 프로토콜 메시지 처리 테스트
- [ ] 에지 케이스 테스트 (빈 값, 특수 문자, 큰 데이터)
- [ ] 성능 테스트 (대용량 데이터, 동시 요청)

### 일반적인 MCP 도구 패턴

#### GET 패턴 (조회)
```python
# 예시: get_workspace, get_project, get_user_profile
- 단일 ID로 특정 리소스 조회
- 헤더를 통한 권한/컨텍스트 전달
- 404 처리 및 빈 결과 반환
```

#### SEARCH 패턴 (검색)
```python
# 예시: search_contexts, search_documents, search_logs
- 쿼리 문자열 또는 필터 조건
- 페이징 및 정렬 옵션
- 집계 및 아이템별 결과 지원
```

#### ADD 패턴 (생성)
```python
# 예시: add_context, add_project, add_user
- 필수/선택 필드 검증
- 중복 방지 및 고유성 검사
- 생성 후 임베딩/인덱싱 처리
```

#### UPDATE 패턴 (수정)
```python
# 예시: update_context, update_project, update_status
- 부분 업데이트 지원
- 버전 관리 및 충돌 감지
- 변경 이력 및 감사 로그
```

#### DELETE 패턴 (삭제)
```python
# 예시: delete_context, delete_project, remove_user
- 소프트 삭제 vs 하드 삭제
- 의존성 체크 및 cascade 처리
- 복구 가능성 고려
```

#### STATUS 패턴 (상태 확인)
```python
# 예시: embedding_status, sync_status, health_check
- 시스템 상태 및 진행률 조회
- 비동기 작업 추적
- 에러 상태 및 재시도 정보
```

### Development Quick Reference

#### 실제 개발된 MCP 도구 예시
```bash
# 기존 구현된 도구들 (참고용)
get-context      # 컨텍스트 ID로 단일 조회
search-context   # 자연어 쿼리로 벡터 검색
add-context      # 새 컨텍스트 생성 및 임베딩
now-workspace    # 워크스페이스 정보 조회 (최근 추가)

# 추가 개발 가능한 도구들
/mcp-tdd get project_metadata "프로젝트 메타데이터 조회"
/mcp-tdd search context_history "컨텍스트 변경 이력 검색"
/mcp-tdd update context_tags "컨텍스트 태그 업데이트"
/mcp-tdd delete old_contexts "오래된 컨텍스트 정리"
/mcp-tdd status import_progress "데이터 임포트 진행 상태"
```

#### 개발 환경 트러블슈팅
```bash
# 1. 기본 환경 확인
cd apps/mcp-server && pwd
command -v uv >/dev/null || echo "❌ uv 미설치"
[ -f "mcp_server_http.py" ] || echo "❌ 메인 파일 없음"
[ -d "test" ] || echo "❌ 테스트 디렉토리 없음"

# 2. 의존성 및 테스트 환경
uv sync 2>/dev/null || echo "❌ 의존성 동기화 실패"
uv run --extra test pytest --version >/dev/null 2>&1 || echo "❌ pytest 미설치"

# 3. 기존 테스트 상태 (중요!)
uv run --extra test pytest --tb=short -q
# 위 명령어 실패시 → 기존 코드 문제 → 수정 후 진행

# 4. 코드 품질 도구 확인 (선택적)
command -v ruff >/dev/null || echo "⚠️ ruff 미설치 (품질 검사 스킵)"
command -v mypy >/dev/null || echo "⚠️ mypy 미설치 (타입 검사 스킵)"
```

#### 일반적인 개발 에러 해결

**1. 인자 파싱 에러**
- 인자 중단 → scope 자동 감지 시도
- 잘못된 scope → 에러 메시지와 함께 올바른 옵션 제시

**2. 테스트 실패 에러**
- ImportError → 함수 stub 먼저 생성
- 기존 테스트 실패 → 회귀 테스트 문제 해결 필수

**3. 품질 도구 에러**
- ruff/mypy 미설치 → 선택적 실행으로 변경
- 린트 에러 → 자동 수정 시도 후 수동 검토 안내

**4. MCP 프로토콜 에러**
- JSON-RPC 형식 오류 → 스키마 검증 및 수정
- 도구 등록 누락 → MCP_TOOLS 배열 확인
