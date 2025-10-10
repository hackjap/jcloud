# MCP(Model Context Protocol) 개요

## MCP란?

Model Context Protocol(MCP)는 AI 모델과 다양한 데이터 소스 및 도구를 연결하는 개방형 표준 프로토콜입니다. Anthropic에서 개발한 이 프로토콜을 통해 Claude와 같은 AI 모델이 외부 시스템과 안전하고 효율적으로 상호작용할 수 있습니다.

## 주요 특징

### 🔌 표준화된 연결
- 일관된 인터페이스를 통한 다양한 도구 및 데이터 소스 연결
- 플러그인 방식으로 쉬운 확장성 제공

### 🛡️ 보안성
- 샌드박스 환경에서 안전한 실행
- 사용자가 직접 권한을 제어할 수 있는 구조

### 🚀 확장성
- 파일 시스템, 데이터베이스, API, 웹 브라우저 등 다양한 리소스 지원
- 커스텀 서버 개발을 통한 무제한 확장

## Context Hub에서의 MCP 활용

Context Hub 프로젝트에서는 MCP를 통해 다음과 같은 기능을 제공합니다:

### 📚 지식베이스 검색
- 프로젝트별 컨텍스트 정보 자동 검색
- AI와의 협업을 위한 관련 문서 자동 주입

### 🔍 컨텍스트 관리
- 새로운 컨텍스트 추가 및 수정
- 기존 정보 업데이트 및 관리

### 🤖 AI 협업 최적화
- 작업에 필요한 배경 지식 자동 제공
- 효율적인 AI 협업을 위한 컨텍스트 주입

## 시작하기

MCP를 사용하기 위해서는 다음 단계를 따라주세요:

1. **Context Hub 접속**: 웹 브라우저에서 Context Hub에 접속
2. **문서 업로드**: 필요한 문서들을 Context Hub에 업로드
3. **AI 도구 연결**: 사용 중인 AI 도구(Claude, ChatGPT 등)에서 MCP 기능 활성화

자세한 사용 방법은 [활용 사례 및 사용법](./usage-examples.md)을 참조하세요.

## 공식 문서

- **MCP 공식 문서**: [https://modelcontextprotocol.io](https://modelcontextprotocol.io)
- **MCP GitHub 저장소**: [https://github.com/modelcontextprotocol](https://github.com/modelcontextprotocol)
- **MCP Python SDK**: [https://github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)



## 다음 단계

Context Hub MCP를 효과적으로 활용하려면:

1. [활용 사례 및 사용법](./usage-examples.md)에서 실제 사용 방법을 학습하세요
2. [Context Hub MCP 도구](./context-hub-mcp.md)에서 세부 기능을 확인하세요
3. 실제 업무에 적용하며 경험을 쌓아보세요

!!! tip "팁"
    MCP는 지속적으로 발전하는 기술입니다. 최신 정보는 항상 공식 문서를 확인하시기 바랍니다.