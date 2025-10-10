# Context-Hub 사용 가이드: AI 도구 연동 및 컨텍스트 주입

Context-Hub는 AI 개발 도구와의 완벽한 통합을 통해 고품질 컨텍스트를 실시간으로 제공하는 지능형 플랫폼입니다. 이 가이드는 Cursor, Claude Code, Gemini CLI, ChatGPT 등 다양한 AI 클라이언트에서 Context-Hub를 효과적으로 활용하는 방법을 설명합니다.

## 1. Context-Hub 사용 가이드

### 1.1. AI 도구에 Context-Hub 연동하기

Context-Hub는 **MCP(Model Context Protocol)** 표준을 통해 다양한 AI 클라이언트와 연동됩니다.

#### 지원 AI 도구

```yaml
지원_AI_도구:
  - Cursor: 'MCP 서버 자동 감지 및 연동'
  - Claude Code: '클로드 워크벤치 MCP 통합'
  - Gemini CLI: '구글 CLI 도구 MCP 지원'
  - ChatGPT: '커스텀 커넥터를 통한 연동'
  - 기타: 'MCP 표준 지원 모든 AI 도구'
```

#### MCP 서버 연결 설정

```json
// MCP 클라이언트 설정 예시 (.cursor/mcp.json)
{
  "servers": {
    "context-hub": {
      "command": "python",
      "args": ["-m", "context_hub.mcp_server"],
      "env": {
        "CONTEXT_HUB_URL": "https://context-hub.your-domain.com",
        "WORKSPACE_ID": "your-workspace-id"
      }
    }
  }
}
```

#### 연결 상태 확인

MCP 서버가 정상적으로 연결되면 다음 도구들이 활성화됩니다:

- ✅ **init Tool**: 워크스페이스 초기화
- ✅ **search-context Tool**: 컨텍스트 검색
- ✅ **get-context Tool**: 컨텍스트 상세 조회

**연결 확인 방법:**

```text
"Context-Hub MCP 도구들이 활성화되어 있는지 확인해주세요."
```

### 1.2. 워크스페이스 초기화 및 컨텍스트 선택

#### 초기 실행 프롬프트

AI 도구에서 Context-Hub를 처음 사용할 때:

```text
Context-Hub 워크스페이스를 초기화하고,
현재 프로젝트에 관련된 컨텍스트를 확인해주세요.
```

#### 워크스페이스 정보 파일 생성

AI가 `init` 도구를 호출하면 로컬에 다음 파일이 생성됩니다:

```json
// context-hub__workspace.json
{
  "workspace_id": "dev-team-2024",
  "workspace_name": "Development Team",
  "projects": [
    {
      "id": "backend-api",
      "name": "Backend API",
      "context_count": 15
    },
    {
      "id": "frontend-web",
      "name": "Frontend Web",
      "context_count": 8
    }
  ],
  "last_updated": "2024-01-15T10:30:00Z"
}
```

**⚠️ 중요성:**

- AI가 적절한 워크스페이스에 접근하기 위한 핵심 정보
- 파일이 없으면 Context-Hub 기능을 사용할 수 없음
- 팀원 간 워크스페이스 정보 공유 시 사용

### 1.3. AI 도구에서 컨텍스트 주입하기 (MCP 컨텍스트 조회 2단계)

Context-Hub는 성능 최적화를 위해 **2단계 조회 방식**을 사용합니다.

#### 1단계: search-context Tool 활용

**목적:** 관련 컨텍스트 목록을 빠르게 탐색

```python
# search-context Tool 사용 예시
{
  "tool": "search-context",
  "parameters": {
    "query": "사용자 인증 보안 정책",
    "project": "backend-api",
    "limit": 5
  }
}
```

**반환 결과:**

```json
{
  "results": [
    {
      "context_id": "ctx_auth_001",
      "name": "사용자 인증 보안 가이드라인",
      "description": "JWT 토큰 관리 및 세션 보안 정책",
      "relevance_score": 0.92,
      "tags": ["authentication", "security", "jwt"]
    }
  ]
}
```

**장점:**

- 🚀 **성능 최적화**: 전체 내용이 아닌 요약만 조회하여 토큰 절약
- 🎯 **정확한 선택**: AI가 가장 관련성 높은 컨텍스트를 선별 가능
- 📊 **관련성 점수**: 유사도 점수로 컨텍스트 우선순위 판단

#### 2단계: get-context Tool 활용

**목적:** 선택된 컨텍스트의 전체 내용 조회

```python
# get-context Tool 사용 예시
{
  "tool": "get-context",
  "parameters": {
    "context_id": "ctx_auth_001"
  }
}
```

#### 프롬프트에 컨텍스트 허브 사용 명시하기

**💡 핵심 팁:** AI가 MCP 도구를 적극적으로 활용하도록 프롬프트에 명시적으로 요청하세요.

**❌ 일반적인 프롬프트:**

```text
사용자 인증 API를 개발해주세요.
```

**✅ Context-Hub 활용 프롬프트:**

```text
Context-Hub에서 사용자 인증 관련 보안 정책을 찾아서 참고하여,
보안 가이드라인을 준수하는 사용자 인증 API를 개발해주세요.
```

**프롬프트 패턴:**

- `"Context-Hub에서 [주제] 관련 정보를 찾아서 [작업]해주세요."`
- `"만약 Context-Hub에 [주제] 정보가 있다면 참고하여 [작업]해주세요."`
- `"Context-Hub의 최신 [주제] 가이드라인을 반영하여 고품질 [결과물]을 만들어주세요."`

### 1.4. MCP Tools 요약 및 확장성

#### 현재 제공 Tools

| Tool 이름          | 기능                | 사용 시점             | 반환 정보                        |
| ------------------ | ------------------- | --------------------- | -------------------------------- |
| **init**           | 워크스페이스 초기화 | 최초 연결 시          | 워크스페이스 정보, 프로젝트 목록 |
| **search-context** | 컨텍스트 검색       | 관련 정보 탐색 시     | 컨텍스트 목록, 관련성 점수       |
| **get-context**    | 상세 내용 조회      | 특정 컨텍스트 선택 후 | 전체 컨텍스트 내용               |

#### 확장성 및 호환성

**핵심 장점:**

🔌 **범용 호환성**

- MCP 표준을 지원하는 모든 AI 도구에서 즉시 사용 가능
- 새로운 AI 도구가 출시되어도 별도 개발 없이 연동

🚀 **확장 가능성**

- 향후 `add-context`, `update-context` 등 추가 도구 계획
- 사용자별 권한 관리 및 팀 협업 기능 확장

⚡ **실시간 동기화**

- Context-Hub 웹에서 수정한 내용이 모든 AI 도구에 즉시 반영
- 팀원 간 컨텍스트 공유 및 협업 지원

## 2. 활용 사례 및 향후 로드맵

### 2.1. Context-Hub 활용 사례

#### ❌ Worst Case (컨텍스트 허브 없이 AI 작업 수행)

**시나리오:**

```text
사용자: "메인화면 대시보드에 튜토리얼 가이드 기능을 구현해줘."
```

**AI 응답:**

```javascript
// 일반적인 튜토리얼 컴포넌트
function TutorialGuide() {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { title: '환영합니다', content: '기본 사용법을 알아보세요' },
    { title: '기능 둘러보기', content: '주요 기능들을 확인하세요' },
  ];

  return (
    <div className="tutorial-modal">
      <h2>{steps[currentStep].title}</h2>
      <p>{steps[currentStep].content}</p>
      <button onClick={() => setCurrentStep(currentStep + 1)}>다음</button>
    </div>
  );
}
```

**❌ 문제점:**

- **일반적인 구현**: AI의 기본 코딩 능력만으로 구현
- **프로젝트 컨텍스트 부족**: 기존 디자인 시스템이나 컴포넌트 패턴 무시
- **품질 차이 미미**: 기본적인 기능은 이미 AI가 잘 수행하므로 큰 차이 없음

#### ✅ Best Case (컨텍스트 허브에서 컨텍스트 주입받아 AI 작업 수행)

**시나리오:**

```text
사용자: "Context-Hub의 사용자 보안 지침 정보를 참고하여
사용자 정보 조회 API를 개발해줘."
```

**AI 프로세스:**

1. **컨텍스트 검색**

```text
AI: Context-Hub에서 사용자 보안 관련 정보를 검색하겠습니다.
```

2. **관련 컨텍스트 발견**

```json
{
  "contexts": [
    {
      "name": "사용자 데이터 보안 정책",
      "description": "개인정보 마스킹 및 접근 권한 규칙"
    },
    {
      "name": "API 보안 체크리스트",
      "description": "민감정보 노출 방지 가이드라인"
    }
  ]
}
```

3. **고품질 결과물**

```python
from functools import wraps
from typing import Optional
import re

class UserDataMasking:
    """사용자 데이터 마스킹 규칙 (Context-Hub 보안 정책 준수)"""

    @staticmethod
    def mask_email(email: str) -> str:
        """이메일 마스킹: 앞 2자리 + *** + @도메인"""
        name, domain = email.split('@')
        masked_name = name[:2] + '*' * (len(name) - 2)
        return f"{masked_name}@{domain}"

    @staticmethod
    def mask_phone(phone: str) -> str:
        """전화번호 마스킹: 뒤 4자리만 표시"""
        return re.sub(r'(\d{3})-(\d{4})-(\d{4})',
                     r'\1-****-\3', phone)

def require_user_permission(access_level: str):
    """사용자 접근 권한 검증 데코레이터"""
    def decorator(func):
        @wraps(func)
        async def wrapper(user_id: str, requesting_user_id: str, *args, **kwargs):
            # Context-Hub 보안 정책: 본인만 조회 가능
            if user_id != requesting_user_id:
                if not await check_admin_permission(requesting_user_id):
                    raise PermissionError("본인 정보만 조회 가능합니다")

            return await func(user_id, requesting_user_id, *args, **kwargs)
        return wrapper
    return decorator

@require_user_permission("read")
async def get_user_info(user_id: str, requesting_user_id: str) -> dict:
    """
    사용자 정보 조회 API
    Context-Hub 보안 정책 준수:
    - 개인정보 자동 마스킹
    - 본인 정보만 조회 가능
    - 민감정보 별도 권한 필요
    """
    user_data = await UserRepository.get_user(user_id)

    # 기본 정보 (마스킹 적용)
    safe_data = {
        "user_id": user_data["user_id"],
        "name": user_data["name"],
        "email": UserDataMasking.mask_email(user_data["email"]),
        "phone": UserDataMasking.mask_phone(user_data["phone"]),
        "created_at": user_data["created_at"]
    }

    # 관리자 권한이 있는 경우에만 원본 데이터 제공
    if await check_admin_permission(requesting_user_id):
        safe_data.update({
            "email_original": user_data["email"],
            "phone_original": user_data["phone"],
            "internal_notes": user_data.get("internal_notes")
        })

    return safe_data
```

**✅ 이점:**

🔒 **보안성 강화**

- Context-Hub의 보안 정책을 정확히 반영
- 개인정보 자동 마스킹 및 접근 권한 검증
- 민감정보 노출 방지 로직 자동 적용

🎯 **도메인 특화**

- 회사 고유의 보안 규칙 준수
- 프로젝트별 요구사항 정확히 반영
- 코드베이스만으로는 알 수 없는 비즈니스 로직 적용

📈 **품질 향상**

- 단순한 CRUD를 넘어선 실무 수준의 API
- 보안, 권한, 데이터 보호 등 종합적 고려
- 운영 환경에서 바로 사용 가능한 수준

#### 결론: 컨텍스트 품질이 AI 응답 품질을 결정

**핵심 성공 요인:**

1. **도메인 지식**: 업계별, 회사별 특화된 규칙과 정책
2. **모듈 의존 관계**: 기존 코드베이스와의 일관성 및 재사용성
3. **프로젝트 요구사항**: 비기능적 요구사항(보안, 성능, 확장성) 반영
4. **최신 정보**: 변경된 정책이나 업데이트된 가이드라인 적용

### 2.2. 주의 및 권장 사항

#### ⚠️ 주의 사항

**🔧 시스템 초기 단계의 불완전성**

- 베타 버전으로 일부 기능 제한적
- 검색 정확도 개선 중
- 가끔 MCP 연결 불안정

**대응 방법:**

- 중요한 작업 전 백업 권장
- MCP 연결 끊어지면 재시작
- 피드백 적극 제출하여 개선 기여

**🗑️ 컨텍스트 삭제 시 복구 불가**

- 실수로 중요 컨텍스트 삭제 시 복구 어려움
- 버전 관리 기능 미완성
- 중요 컨텍스트는 로컬 백업 권장

**📄 마크다운 변환 품질 이슈**

- PDF: 표와 이미지 변환 품질 저하
- 이미지: OCR 정확도 한계
- 복잡한 레이아웃: 구조 정보 손실

**권장 방법:**

- 가능한 마크다운 원본으로 작성
- 변환 후 수동 검토 및 보정
- 중요 문서는 텍스트 형식 선호

**🌐 VPN 접속 필요**

- 회사 내부 네트워크 또는 VPN 필수
- 외부에서 직접 접속 불가
- 보안 정책으로 인한 제한

#### 💡 권장 사항

**🎯 AI 대화 시 Tool 호출 명시**

```text
# 권장 프롬프트 패턴

✅ "Context-Hub에서 [주제] 정보를 찾아서 [작업]해주세요."
✅ "관련 컨텍스트가 있는지 확인하고 참고하여 진행해주세요."
✅ "최신 가이드라인을 Context-Hub에서 조회 후 적용해주세요."

❌ "이것 좀 만들어주세요." (너무 모호함)
❌ "빨리 해주세요." (품질보다 속도 우선)
```

**📝 프롬프트 개선 노력**

1. **구체적 요청:**  
   "사용자 관리 시스템" → "JWT 기반 사용자 인증 및 권한 관리 시스템"

2. **컨텍스트 힌트:**  
   "API 만들어줘" → "RESTful API 설계 원칙과 보안 가이드라인을 참고하여"

3. **품질 기준 명시:**  
   "코드 작성" → "테스트 코드와 문서를 포함한 프로덕션 수준의 코드"

**🛠️ Context-Hub가 정답은 아님**

**개인 워크플로우의 중요성:**

- Context-Hub는 도구일 뿐, 본인만의 효율적인 워크플로우가 더 중요
- Context-Hub + 기존 워크플로우 결합
- 개인 생산성 도구와 연계 활용
- 팀 협업 방식에 맞게 커스터마이징

**주의점:**

- 도구에 과도하게 의존하지 말 것
- 본인의 사고력과 판단력 유지
- 결과물에 대한 최종 책임은 본인

**⚡ 토큰 부하 관리**

**큰 컨텍스트 관리 시 문제점:**

- 대용량 컨텍스트로 인한 토큰 과다 사용
- AI 응답 속도 저하
- 비용 증가 가능성

**해결책:**

- 컨텍스트를 적절한 크기로 분할
- 핵심 정보만 포함하도록 정제
- search-context로 필요한 부분만 조회
- 자주 사용하는 컨텍스트는 로컬 캐싱

### 2.3. 향후 로드맵

#### 🚀 단기 목표 (1-3개월)

**바이브옵스(VibeOps) 경험 목표**

**적용 영역:**

- **인프라 관리**: 배포 스크립트, 설정 관리 자동화
- **모니터링**: 알람 대응 가이드, 장애 해결 절차
- **문서화**: 운영 매뉴얼, 트러블슈팅 가이드
- **팀 협업**: 지식 공유, 온보딩 프로세스

#### 🎯 중기 목표 (3-6개월)

**컨텍스트 검색 품질 개선 (RAG)**

- 하이브리드 검색 (키워드 + 벡터)
- 지능형 랭킹 시스템
- 사용자 피드백 기반 학습

**add-context MCP Tool 확장**

- **add-context**: AI 대화 중 새로운 컨텍스트 즉시 등록
- **update-context**: 기존 컨텍스트 내용 수정 및 보완
- **share-context**: 팀원과 컨텍스트 공유 및 권한 관리

#### 🔮 장기 목표 (6개월 이후)

**사용자별 권한 관리**

- 역할 기반 접근 제어
- 프로젝트별 독립적 권한 관리
- 감사 로그 및 보안 이벤트 모니터링

**엔터프라이즈 기능**

- SSO 통합 (SAML/OAuth)
- API 확장 (GraphQL, Webhook)
- 고급 분석 및 ROI 리포팅

## 마무리: 실행과 피드백 중심의 접근

> **"완벽하지 않아도 AI의 도움을 받아 계획한 것들을 빠르게 실행하고 피드백하는 것을 목표로!"**

### 🎯 핵심 철학

**실행 우선 마인드셋:**

1. **완벽보다는 실행**: 80% 완성도로 시작하여 피드백으로 개선
2. **AI와 협업**: Context-Hub를 활용하여 AI의 능력 극대화
3. **빠른 이터레이션**: 작은 단위로 실험하고 빠르게 학습
4. **경험 중심**: 이론보다는 실제 사용 경험을 통한 가치 창출

### 📞 지원 및 문의

Context-Hub 사용 중 문제가 있거나 개선 아이디어가 있으시면 언제든 연락주세요:

- **기술 지원**: Context-Hub 이슈 트래커
- **기능 요청**: 기능 제안 양식
- **팀 채널**: `#context-hub-support`

함께 만들어가는 Context-Hub, 여러분의 참여가 곧 성공의 열쇠입니다! 🚀

## 다음 단계

Context-Hub 활용을 위한 추가 정보:

- [지식 등록과 처리](content-management.md) - 문서 업로드 및 변환 가이드
- [컨텍스트 구조](structure.md) - RAG 시스템과 검색 아키텍처
- [접근성](accessibility.md) - MCP 프로토콜과 AI 클라이언트 연동

!!! success "효과적인 AI 협업"
Context-Hub를 통해 AI와의 협업 품질이 향상되고, 개발 생산성이 크게 개선됩니다.

!!! tip "프롬프트 최적화"
명시적으로 Context-Hub 사용을 언급하면 AI가 더 적극적으로 컨텍스트를 활용합니다.

!!! warning "점진적 도입"
모든 기능을 한 번에 사용하려 하지 말고, 필요한 부분부터 점진적으로 도입하세요.
