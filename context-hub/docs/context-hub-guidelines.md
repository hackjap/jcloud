# Context Hub 가이드라인
> **목적**: Context Hub 시스템의 효과적 활용을 위한 종합 가이드

---

## 📖 개요

Context Hub는 **AI 협업 퍼포먼스를 보장하기 위한 지능형 지식 베이스 시스템**입니다. 내부 IT 제품 문서를 관리하고 AI 기반 자연어 Q&A를 제공하여 개발 생산성을 향상시킵니다. Cursor, Claude Code, Gemini CLI 등의 AI 클라이언트가 자연어 요청을 통해 기업 내부 IT 문서에 접근할 수 있도록 MCP (Model Context Protocol)를 통해 서비스를 제공합니다.

### **🏗️ 아키텍처 구조**
- **Monorepo**: Turborepo 기반 통합 저장소
- **Frontend**: React 18 + TypeScript + Vite + shadcn/ui + Tailwind CSS
- **Backend**: Python FastAPI + Supabase (PostgreSQL + Storage)
- **MCP Server**: 독립 실행형 MCP 서버 (Docker 지원)
- **Package Manager**: Yarn 4 (Berry) + uv (Python)

### **🎯 주요 클라이언트**
- **Cursor IDE**: AI 코드 에디터
- **Claude Code**: Anthropic의 CLI 도구
- **Gemini CLI**: Google의 AI 명령줄 도구
- **기타 MCP 지원 AI 도구들**

---

## 🔧 MCP Tool 구조

### **2단계 워크플로우**

Context Hub는 효율적인 2단계 워크플로우로 설계되었습니다:

```mermaid
graph LR
    A[사용자 요청] --> B[1단계: 키워드 검색]
    B --> C[2단계: 상세 조회]
    C --> D[결과 제공]
```

#### **Context Hub 워크플로우**
```
1. search-context: 키워드 → 벡터 검색으로 관련 컨텍스트 목록 + 선택맵 반환
2. get-context: 컨텍스트 ID → 상세 내용 조회
3. add-context: 새 컨텍스트 생성 (워크스페이스/프로젝트 매핑 자동화)
4. init: 워크스페이스 설정 초기화
```

---

## 🛠️ AI 클라이언트를 위한 MCP Tool 가이드

### **자연어 요청 처리 흐름**

AI 클라이언트(Cursor, Claude Code 등)는 사용자의 자연어 요청을 받아 자동으로 적절한 MCP Tool을 호출합니다.

#### **사용자 자연어 요청 예시**
```
👤 사용자: "트럼본 프론트엔드 개발 방법을 알려줘"
🤖 AI 에이전트: 
  1. search-context-id("트럼본 frontend") 호출
  2. 검색 결과 분석
  3. get-context(관련_컨텍스트_ID) 호출
  4. 답변 생성 및 제공
```

### **1. search-context (벡터 검색)**

**AI 에이전트 자동 호출**: 사용자 질문에서 키워드를 추출하여 LlamaIndex 기반 벡터 검색 수행

**자연어 트리거 예시**:
- "트럼본에서 React 컴포넌트 어떻게 만들어?"
- "API 개발 가이드 있어?"
- "배포 방법 알려줘"
- "인증 구현 방법은?"

**주요 특징**:
- 워크스페이스 기반 검색 (자동 워크스페이스 감지)
- 프로젝트별 필터링 지원
- 벡터 임베딩 기반 의미적 검색
- 선택맵 기반 문서 선택 인터페이스

**응답 형태**:
```json
{
  "success": true,
  "results": [
    {
      "context_uuid": "6ad86264-7fb9-480f-82cf-a474e8ed4606",
      "context_name": "Trombone V3.0.4 프론트엔드 개발",
      "formatted": "React 컴포넌트 개발 가이드 내용...",
      "score": 0.89
    }
  ],
  "related_documents": [
    {
      "index": 1,
      "title": "Trombone V3.0.4 프론트엔드 개발",
      "context_id": "6ad86264-7fb9-480f-82cf-a474e8ed4606",
      "url": "http://context-hub.dev.trb.com/context/6ad86264-7fb9-480f-82cf-a474e8ed4606"
    }
  ],
  "selection_map": {
    "1": "6ad86264-7fb9-480f-82cf-a474e8ed4606"
  },
  "answer": "React 컴포넌트 개발에 대한 정보를 찾았습니다.",
  "ui_message": "React 컴포넌트 개발에 대한 정보를 찾았습니다.\n\n관련 문서 (번호 입력으로 선택):\n문서 1) Trombone V3.0.4 프론트엔드 개발 · 6ad86264-7fb9-480f-82cf-a474e8ed4606\n\n선택 방법: 관련 문서의 번호만 입력하세요 (예: 1)."
}
```

### **2. get-context (상세 조회)**

**AI 에이전트 자동 호출**: 특정 컨텍스트 ID로 전체 문서 내용 조회 (1초 이내 응답 최적화)

**호출 시점**: search-context에서 받은 selection_map을 통해 선택된 문서 조회

**주요 특징**:
- UUID 기반 정확한 문서 조회
- 1초 이내 응답 보장 (타임아웃 설정)
- 감사 로깅 자동 수행
- 워크스페이스/프로젝트 컨텍스트 자동 주입

**응답 형태**:
```json
{
  "success": true,
  "contexts": [
    {
      "id": "6ad86264-7fb9-480f-82cf-a474e8ed4606",
      "name": "Trombone V3.0.4 프론트엔드 개발",
      "description": "TPS 프론트엔드 개발 종합 가이드",
      "context_type": "document",
      "content": {
        "content_type": "markdown",
        "raw_content": "# 트럼본 프론트엔드 개발 가이드\n\n## 페이지 생성\n...",
        "text": "# 트럼본 프론트엔드 개발 가이드\n\n## 페이지 생성\n..."
      },
      "version": "3.0.4",
      "metadata": {"tags": ["frontend", "react"]},
      "token_count": 1500,
      "embedding_status": "success",
      "created_at": "2025-01-10T12:00:00Z",
      "updated_at": "2025-01-10T12:00:00Z"
    }
  ],
  "total_count": 1,
  "response_time_ms": 246
}
```

---

## 📋 AI 클라이언트 사용 시나리오

### **🔄 자연어 요청 처리 워크플로우**

#### **일반적인 사용 패턴**
```
👤 사용자 자연어 요청
    ↓
🤖 AI 에이전트 키워드 추출
    ↓
🔍 search-context-id 자동 호출
    ↓
📄 관련 컨텍스트 목록 획득
    ↓
🎯 AI 에이전트가 최적 컨텍스트 선택
    ↓
📖 get-context 자동 호출
    ↓
✅ 사용자에게 종합 답변 제공
```

#### **실제 사용 시나리오**

**시나리오 1: 개발 가이드 문의**
```
👤 "트럼본에서 새 페이지 만드는 방법 알려줘"
🤖 → search-context("트럼본 페이지 생성")
   → 벡터 검색으로 관련 가이드 탐색
   → selection_map에서 관련 문서 선택
   → get-context(선택된_가이드_ID)
   → 페이지 생성 방법 상세 설명 제공
```

**시나리오 2: 기술 문제 해결**
```
👤 "API 호출할 때 CORS 에러가 나는데 어떻게 해결해?"
🤖 → search-context("API CORS 에러 해결")
   → 의미적 검색으로 해결책 탐색
   → 관련 문서 목록 및 선택맵 제공
   → get-context(해결책_문서_ID)
   → CORS 설정 방법 및 구체적 코드 예제 제공
```

**시나리오 3: 아키텍처 이해**
```
👤 "트럼본 전체 구조를 이해하고 싶어"
🤖 → search-context("트럼본 아키텍처 구조")
   → 벡터 기반 관련성 검색
   → 아키텍처 관련 문서들 우선순위 정렬
   → get-context(아키텍처_문서_ID)
   → 시스템 구조, 컴포넌트 구성, 데이터 플로우 상세 설명 제공
```

**시나리오 4: 새 지식 추가**
```
👤 "새로운 배포 가이드를 Context Hub에 등록하고 싶어"
🤖 → init("my-workspace") (워크스페이스 미설정 시)
   → add-context(
       name="배포 가이드 v2.0",
       content="# 새로운 배포 프로세스...",
       context_type="document",
       project="backend-api"
     )
   → 워크스페이스/프로젝트 자동 매핑
   → 임베딩 벡터 생성 트리거
   → "배포 가이드가 성공적으로 등록되었습니다" 확인
```

### **✅ AI 에이전트 최적화 요소**

- **벡터 기반 의미 검색**: LlamaIndex를 통한 고도화된 의미적 검색
- **워크스페이스 자동 감지**: 설정 파일 기반 컨텍스트 자동 주입
- **선택맵 인터페이스**: 번호 기반 직관적 문서 선택 시스템
- **실시간 임베딩**: 새 문서 추가 시 자동 벡터 생성
- **프로젝트별 필터링**: 특정 프로젝트 범위 내 정확한 검색
- **1초 응답 보장**: get-context 최적화로 빠른 문서 조회
- **자동 매핑**: 워크스페이스/프로젝트 관계 자동 관리

---

## 🚀 Context Hub 핵심 기능

### **✅ 주요 기술 스택**

1. **벡터 검색 엔진**: LlamaIndex + OpenAI 임베딩 모델
2. **데이터베이스**: Supabase PostgreSQL (관리형)
3. **파일 스토리지**: Supabase Storage (문서 및 미디어)
4. **프론트엔드**: React 18 + TypeScript + shadcn/ui
5. **백엔드**: FastAPI + Python 3.11+ + uv
6. **MCP 서버**: 독립 실행형 Docker 컨테이너

### **🎯 고유 기능**

1. **워크스페이스 기반 멀티테넌시**: 조직별 격리된 지식 관리
2. **프로젝트 중심 검색**: 프로젝트별 컨텍스트 필터링
3. **실시간 임베딩**: 문서 업로드 시 자동 벡터 생성
4. **문서 변환**: MarkItDown + OCR을 통한 다양한 포맷 지원
5. **감사 로깅**: 모든 문서 접근 및 변경 이력 추적
6. **AI 처리 파이프라인**: 문서 분석, 템플릿 추천, 마크다운 향상
7. **다국어 지원**: 한국어 자연어 검색 최적화
8. **버전 관리**: 낙관적 락을 통한 동시성 제어

---

## 🔧 API 최적화 방향

### **현재 구조 개선점**

**get-context 단순화**:
```python
# 현재: 복합 기능
if context_id:
    # 단일 컨텍스트 조회
else:
    # 다중 컨텍스트 검색
```

### **최적화 개선안**

#### **1. 명확한 기능 분리**
```python
# 개선 후
get_context_by_id(context_id: str)        # 단일 조회 전용
search_contexts(filters: dict)            # 검색 전용
```

#### **2. 고급 기능 추가**
```python
async def get_context_by_id(
    context_id: str,                    # 필수: 단일 컨텍스트 ID
    max_tokens: int = 10000,           # 토큰 제한
    section: str = "full",             # "metadata", "content", "full"
    include_metadata: bool = True       # 메타데이터 포함 여부
) -> dict:
```

#### **3. 성능 최적화**
- **캐싱 시스템**: 응답 시간 50% 단축 목표
- **인덱싱 개선**: 검색 속도 향상
- **부분 조회**: 필요한 섹션만 선택적 조회

---

## 🤖 AI 클라이언트별 사용법

### **Cursor IDE에서 사용**

Cursor에서 자연어로 Context Hub 활용:

```
👤 Cursor 채팅창에 입력:
"트럼본 프로젝트에서 React 컴포넌트 개발 방법을 알려줘"

🤖 Cursor AI가 자동으로:
1. Context Hub MCP 호출
2. 관련 개발 가이드 검색
3. 상세 내용 조회
4. 코드 예시와 함께 답변 제공
```

### **Claude Code에서 사용**

Claude Code CLI에서 Context Hub 활용:

```bash
# 터미널에서 Claude Code 실행
$ claude-code

👤 프롬프트 입력:
"트럼본 API 인증 구현 방법이 궁금해"

🤖 Claude Code가 자동으로:
1. search_context_id("트럼본 API 인증") 호출
2. 관련 문서 검색 결과 분석
3. get-context(인증_가이드_ID) 호출
4. 인증 구현 가이드 제공
```

### **Gemini CLI에서 사용**

Gemini CLI에서 Context Hub 활용:

```bash
👤 명령어 입력:
$ gemini "트럼본 배포 프로세스를 설명해줘"

🤖 Gemini가 자동으로:
1. Context Hub에서 배포 관련 문서 검색
2. 배포 프로세스 가이드 조회
3. 단계별 배포 방법 설명 제공
```

### **자동 트리거 키워드**

AI 클라이언트가 Context Hub를 자동 호출하는 키워드 패턴:

#### **프로젝트 특화 키워드**
- "트럼본", "trombone"
- "컨텍스트 허브", "context hub"

#### **기술 문의 키워드**
- "어떻게 해", "방법", "가이드"
- "구현", "개발", "설정"
- "문제", "해결", "에러"

#### **학습 요청 키워드**
- "알려줘", "설명해줘", "가르쳐줘"
- "이해하고 싶어", "배우고 싶어"
- "예제", "샘플", "튜토리얼"

---

## 📈 성능 메트릭

### **현재 성능 (2025-01 측정)**
- `search-context` (벡터 검색): ~500-2000ms (복잡도에 따라)
- `get-context`: ~200-500ms (1초 타임아웃 설정)
- `add-context`: ~1000-3000ms (임베딩 생성 포함)

### **목표 성능**
- `search-context`: <1000ms (집계 모드 포함)
- `get-context`: <500ms (캐싱 활용)
- `add-context`: <2000ms (비동기 임베딩)

---

## 🔍 Context Hub 활용 시나리오

| 시나리오 | 적합성 | 설명 |
|----------|--------|------|
| 📋 **내부 문서 검색** | ⭐⭐⭐⭐⭐ | 기업 내부 지식 검색에 최적화 |
| 💼 **지식 관리** | ⭐⭐⭐⭐ | 팀 지식 축적 및 공유 |
| 🔧 **개발 가이드 조회** | ⭐⭐⭐⭐ | 내부 개발 표준 및 가이드 |
| 🤖 **AI 어시스턴트 통합** | ⭐⭐⭐⭐ | 자연어 Q&A 지원 |

---

## 💡 효과적인 자연어 질문 가이드

### **✅ 효과적인 질문 패턴**

#### **구체적이고 명확한 질문**
```
👍 좋은 예시:
"트럼본에서 React 컴포넌트를 만들 때 네이밍 규칙은?"
"API 호출 시 인증 토큰을 어떻게 처리해?"
"배포할 때 환경변수 설정 방법을 알려줘"
```

#### **목적이 명확한 질문**
```
👍 좋은 예시:
"새 개발자가 트럼본 프로젝트에 참여할 때 필요한 설정은?"
"프로덕션 배포 전에 체크해야 할 항목들은?"
"성능 최적화를 위한 권장사항을 알려줘"
```

### **❌ 피해야 할 질문 패턴**

#### **너무 일반적인 질문**
```
👎 피해야 할 예시:
"개발 어떻게 해?"
"시스템이 뭐야?"
"코딩하는 방법은?"
```

#### **너무 세부적인 질문**
```
👎 피해야 할 예시:
"line 157의 함수명이 뭐야?"
"특정 변수의 값은?"
"이 에러 코드 12345는 뭐야?"
```

### **🎯 AI 에이전트 최적화 팁**

#### **컨텍스트 제공**
```
👍 효과적인 질문:
"트럼본 프론트엔드 개발 중인데, 새 페이지를 추가하려고 해. 
어떤 파일들을 만들어야 하고 라우터는 어떻게 등록해?"
```

#### **문제 상황 설명**
```
👍 효과적인 질문:
"트럼본 API를 호출하는데 CORS 에러가 발생해. 
개발 환경에서 이 문제를 해결하는 방법은?"
```

#### **학습 목적 명시**
```
👍 효과적인 질문:
"트럼본 아키텍처를 이해하고 싶어. 
전체적인 구조와 각 컴포넌트의 역할을 설명해줘"
```

### **📊 AI 응답 품질 향상 요소**

- **프로젝트명 언급**: "트럼본", "컨텍스트 허브" 등으로 범위 한정
- **구체적 기술 스택**: React, FastAPI, Supabase 등 명시
- **의도 표현**: "배우고 싶어", "해결하고 싶어", "구현하려고 해"
- **현재 상황**: "개발 중", "에러 발생", "설정 필요" 등 맥락 제공

---

## 🛡️ 보안 및 제한사항

### **보안 설정**
```yaml
[security]
require_approval = true     # 수동 승인 필수
audit_logging = true        # 모든 호출 로깅
sanitize_input = true       # 입력 데이터 검증
```

### **사용 제한**
- **타임아웃**: 30초
- **재시도**: 최대 3회
- **동시 호출**: 제한적 허용

---

## 🔮 AI 클라이언트 지원 로드맵

### **Phase 1: MCP 인터페이스 최적화**
- [ ] AI 에이전트 응답 속도 개선 (50ms 목표)
- [ ] 자연어 질의 처리 정확도 향상
- [ ] 토큰 효율성 최적화

### **Phase 2: AI 클라이언트 특화 기능**
- [ ] 클라이언트별 맞춤형 응답 포맷
- [ ] 컨텍스트 기반 대화 연속성 지원
- [ ] 코드 생성 시 Context Hub 참조 자동화

### **Phase 3: 지능형 검색 고도화**
- [ ] AI 학습 기반 검색 결과 개선
- [ ] 사용자 패턴 분석을 통한 추천 시스템
- [ ] 다중 클라이언트 동시 지원 최적화

---

## 📚 AI 클라이언트 설정 참고자료

### **개발 환경 설정**
- [Context Hub 프로젝트 README](../README.md) - 전체 설정 가이드
- [백엔드 설정](../apps/backend/README.md) - FastAPI 서버 구성
- [프론트엔드 설정](../apps/frontend/README.md) - React 애플리케이션 구성
- [MCP 서버 설정](../apps/mcp-server/README.md) - 독립 실행형 MCP 서버

### **AI 클라이언트별 MCP 설정**
- **Cursor IDE**: Settings → MCP → Context Hub 서버 추가
- **Claude Code**: `~/.claude/mcp_servers.json` 설정
- **기타 MCP 클라이언트**: fastMCP 표준 준수

### **Docker 배포**
```bash
# MCP 서버 Docker 실행
docker run -i --rm \
  -e FASTAPI_BASE_URL=http://localhost:8000 \
  hackjap/context-hub-mcp:latest

# 백엔드 서버 Docker 실행
docker run -p 8000:8000 \
  -e SUPABASE_URL=your_url \
  -e SUPABASE_KEY=your_key \
  harbor.dev.trb.com/library/context-hub-backend
```

### **기술 참조**
- [MCP (Model Context Protocol) 표준](https://spec.modelcontextprotocol.io/)
- [FastMCP 프레임워크](https://github.com/fastmcp/fastmcp)
- [LlamaIndex 문서](https://docs.llamaindex.ai/)
- [Supabase 문서](https://supabase.com/docs)

---

## 🤖 AI 에이전트 개발자를 위한 안내

이 문서는 **AI IDE와 AI 에이전트**가 Context Hub를 효과적으로 활용할 수 있도록 작성되었습니다. 

### **핵심 원칙**
- 벡터 기반 의미적 검색으로 정확한 문서 발견
- 워크스페이스/프로젝트 자동 컨텍스트 주입
- 선택맵 기반 직관적 문서 선택 인터페이스
- 실시간 임베딩으로 최신 지식 반영
- 1초 이내 문서 조회 응답 보장

### **최신 MCP 도구 목록**
1. **search-context**: 벡터 검색 + 선택맵 제공
2. **get-context**: UUID 기반 정확한 문서 조회
3. **add-context**: 새 문서 생성 + 자동 매핑
4. **init**: 워크스페이스 설정 초기화

**문서 버전**: v2.0 (Vector Search & Workspace-Aware)  
**최종 업데이트**: 2025-01-12  
**대상 사용자**: AI IDE, AI 에이전트, MCP 클라이언트, 개발자