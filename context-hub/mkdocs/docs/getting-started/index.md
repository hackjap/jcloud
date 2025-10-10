# 빠르게 시작하기

> 빠른 시작 가이드를 통해 단 몇 분 만에 AI 기반 작업시 Context-Hub의 지원을 받을 수 있습니다. 가이드를 마치면 Context-Hub를 일반적인 업무에 활용하는 방법을 이해하게 될 것입니다.

## 시작하기 전에

다음 사항들이 준비되어 있는지 확인하세요.

- 터미널 또는 명령 프롬프트가 열려 있습니다.
- 작업할 코드 프로젝트
- Cursor(권장), Cluade Code, Gemini CLI 등의 AI 도구

!!! info "지원되는 AI 도구"
    **주요 지원 도구**:
    
    - **Cursor IDE**: AI 기반 코드 에디터, MCP 서버 네이티브 지원
    - **Claude Code**: Anthropic의 Claude 공식 CLI 도구
    - **Codex CLI**: OpenAI의 터미널 기반 코딩 어시스턴트
    - **Gemini CLI**: Google의 오픈소스 AI 터미널 에이전트
    
    **ETC**: 모든 MCP(Model Context Protocol) 표준이 호환되는 AI 클라이언트에서 사용 가능합니다.


## MCP 연동 설정

### MCP 서버 설정

AI 도구에 따라 아래와 같이 MCP 서버 설정을 추가하세요:

=== "Cursor IDE"

    프로젝트별 설정은 `.cursor/mcp.json`, 전역 설정은 `~/.cursor/mcp.json`에 추가하세요:
    ```json title=".cursor/mcp.json"
    {
      "mcpServers": {
        "context-hub": {
          "url": "https://context-hub.dev.trb.com/mcp",         
          "headers": {
            "x-workspace-id": "7661a9da-3df7-4474-ae81-fe724ecbc470"
          }
        }
      }
    }
    ```

=== "Claude Code"

    터미널에서 다음 명령어로 바로 추가할 수 있습니다:
    ```bash
    claude mcp add --transport http context-hub http://context-hub.dev.trb.com/mcp --header "x-workspace-id: 7661a9da-3df7-4474-ae81-fe724ecbc470"
    ```

    프로젝트별 설정은 `-s local`, 전역 설정은 `-s user` 명령을 추가하세요.
    ```bash
    claude mcp add --transport http -s user context-hub http://context-hub.dev.trb.com/mcp --header "x-workspace-id: 7661a9da-3df7-4474-ae81-fe724ecbc470"
    ```
    
    MCP 활성화 여부 확인:
    ```bash
    claude mcp list
    ```
  

=== "Gemini CLI"

    === "커맨드 명령"

        터미널에서 다음 명령어로 바로 추가할 수 있습니다:
        ```bash
        gemini mcp add --transport http context-hub http://context-hub.dev.trb.com/mcp --header "x-workspace-id: 7661a9da-3df7-4474-ae81-fe724ecbc470"
        ```

        MCP 활성화 여부 확인:
        ```bash
        gemini mcp list
        ```

    === "설정 파일"

        프로젝트별 설정은 `.gemini/settings.json`, 전역 설정은 `~/.gemini/settings.json`에 추가하세요:
        ```json title=".gemini/settings.json"
        {
          "mcpServers": {
            "context-hub": {
              "httpUrl": "http://context-hub.dev.trb.com/mcp",
              "headers": {
                "x-workspace-id": "7661a9da-3df7-4474-ae81-fe724ecbc470"
              }
            }
          }
        }
        ```

=== "Codex CLI"

    === "커맨드 명령"
    
        터미널에서 다음 명령어로 바로 추가할 수 있습니다(채팅 세션에서만 유효):
        ```bash
        codex -c 'mcp_servers.context-hub.command=npx' -c 'mcp_servers.context-hub.args=["-y","supergateway","--streamableHttp","http://context-hub.dev.trb.com/mcp","--header","x-workspace-id: 4cb2f17d-d192-4859-98ca-08db745002da"]'
        ```
    
    === "설정 파일"
    
        전역 설정 파일 `~/.codex/config.toml`에 MCP 서버를 추가하세요:
        ```toml title="~/.codex/config.toml"
        [mcp_servers.context-hub]
        command = "npx"
        args = [
          "-y",
          "supergateway",
          "--streamableHttp",
          "http://context-hub.dev.trb.com/mcp",
          "--header",
          "x-workspace-id: 4cb2f17d-d192-4859-98ca-08db745002da",
        ]
        ```

!!! note "워크스페이스 설정"
    `x-workspace-id` 필드 값을 원하는 워크스페이스 ID로 변경하여 연동 설정을 완료할 수 있습니다. 입력으로 제공한 x-workspace-id 값은 기본 워크스페이스 ID입니다.

## AI 도구에서 채팅하기

AI 도구에 접속하여 대화를 통해 필요한 컨텍스트를 조회한 후 작업에 활용할 수 있습니다.

**Cursor IDE**
![Cursor IDE 실제 사용 화면](../assets/images/cursor-prompt-response.png)

**Codex CLI**
![Codex CLI 실제 사용 화면](../assets/images/codex-prompt-response.png)

**Gemini CLI**
![Gemini CLI 실제 사용 화면](../assets/images/gemini-prompt-response.png)

### 자연어 검색으로 컨텍스트 주입

!!! example "실제 사용 시나리오"
    **상황**: 새로운 React 컴포넌트를 개발해야 함
    
    **요청 프롬프트 예시**:
    ```
    frontend-library 프로젝트의 React 컴포넌트 설계 가이드 찾아서 Button 컴포넌트 만드는 방법 알려줘.
    ```
    
    **AI의 자동 동작**:

    1. Context Hub에서 관련 컨텍스트 자동 검색
    2. "React 컴포넌트 설계 가이드" 컨텍스트 발견
    3. 해당 컨텍스트의 상세 내용을 자동으로 주입받음
    4. 주입받은 가이드라인을 바탕으로 Button 컴포넌트 코드 생성

### 일반적인 워크플로우

**1. 컨텍스트 검색 단계**
```
사용자: "API 인증 방식에 대한 문서 찾아줘"
AI: Context Hub에서 인증 관련 컨텍스트를 검색하겠습니다.

→ search-context 도구 자동 호출
```

**2. 컨텍스트 주입 단계**  
```
AI: 관련성이 높은 "JWT 인증 구현 가이드" 문서를 발견했습니다. 상세 내용을 확인하겠습니다.

→ get-context 도구 자동 호출로 전체 내용 조회하여 주입
```

**3. AI 작업 수행 단계**
```
사용자: "위 가이드대로 로그인 API를 만들어줘"
AI: [주입받은 JWT 가이드를 바탕으로 일관된 인증 로직 구현]
```

### 고급 활용 팁

!!! tip "효과적인 컨텍스트 활용"
    **구체적 키워드 사용**:
    ```
    ❌ "뭔가 도움이 되는 문서 찾아줘"
    ✅ "React 훅 사용법 가이드 찾아줘"
    ✅ "backend-service 프로젝트의 데이터베이스 스키마 문서 찾아줘"
    ```
    
    **프로젝트별 범위 제한**:
    ```
    ✅ "frontend-library 프로젝트에서 컴포넌트 테스트 방법 알려줘"
    ✅ "mobile-app 프로젝트의 상태 관리 패턴 확인해줘"
    ```
    
    **연속된 대화에서 컨텍스트 활용**:
    ```
    1차: "API 설계 가이드 찾아서 REST API 베스트 프랙티스 알려줘"
    2차: "위 가이드에 따라 사용자 관리 API 설계해줘"
    3차: "설계한 API에 대한 테스트 코드도 작성해줘"
    ```

## 다음 단계
다음으로 [웹 서비스 시작하기](./web-service-guide.md) 가이드를 따라 실제 웹 환경에서 컨텍스트 허브를 사용해 보세요.
