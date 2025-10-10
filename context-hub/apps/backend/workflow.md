curl -X POST http://localhost:8000/api/v1/document-conversion/webhook/result \
    -H "Content-Type: application/json" \
    -d '{
      "processing_id": "10390813-7dbf-48d5-8f00-f495e93d4c7a",
      "status": "failed",
      "error": "AI 모델 응답 시간 초과로 처리에 실패했습니다.",
      "processing_time": 120.0,
      "timestamp": "2024-01-15T10:30:00Z"
    }'⏺ n8n에서 Context Hub로 처리 결과를 보낼 때 사용할 curl 명령어입니다:

  📡 n8n → Context Hub 웹훅 테스트

  성공 결과 전송

curl -X POST http://192.168.0.51:8000/api/v1/document-conversion/webhook/result \
  -H "Content-Type: application/json" \
  -d '{
    "processing_id": "72fee20e-cb4c-443f-8d38-ac1449b2ae74",
    "status": "completed",
    "result": {
      "summary": "문서 분석이 완료되었습니다.",
      "ai_insights": {
        "document_type": "technical_specification",
        "key_points": [
          "API 설계 문서",
          "RESTful 엔드포인트 정의",
          "인증 및 보안 요구사항"
        ],
        "recommendations": [
          "API 버전 관리 전략 추가 필요",
          "에러 코드 표준화 권장"
        ]
      },
      "processed_content": "# 처리된 마크다운 내용\n\n이 문서는 AI에 의해 분석되고 개선되었습니다...",
      "confidence_score": 0.95
    },
    "processing_time": 45.2,
    "timestamp": "2024-01-15T10:30:00Z"
  }'

curl -X POST http://192.168.0.51:8000/api/v1/document-conversion/webhook/result \
  -H "Content-Type: application/json" \
  -d '{
    "processing_id": "1b373c04-0bba-4e09-9ef3-48f6c740f4a8",
    "status": "completed",
    "result": {
      "summary": "문서 분석이 완료되었습니다.",
      "ai_insights": {
        "document_type": "technical_specification",
        "key_points": [
          "API 설계 문서",
          "RESTful 엔드포인트 정의",
          "인증 및 보안 요구사항"
        ],
        "recommendations": [
          "API 버전 관리 전략 추가 필요",
          "에러 코드 표준화 권장"
        ]
      },
      "processed_content": "# ai_review\n\n## 1. 개요\n- **거래 ID:** ai_review\n- **거래명:** 3차테스트 결과보고\n- **작성일:** 없음\n- **작성자:** 장성필\n- **버전:** 없음\n\n## 2. 목적\nCursor AI 서비스를 통해 DevOps 및 SRE 업무의 자동화 및 코드 리뷰를 지원하여 생산성을 향상시키고, YAML 파일 작성 및 배포 스크립트 작업 등에서 반복 작업을 줄이는 것을 목적으로 함.\n\n## 3. 처리 흐름\n1. 사용자는 질문 의도에 맞는 자동화 코드 생성을 요청한다.\n2. Cursor AI가 제안된 코드와 스크립트를 생성 및 자동 완성 기능으로 제공한다.\n3. 사용자는 제공된 코드와 스크립트를 검토 후 적용하여 작업 생산성과 효율성을 개선한다.\n\n## 4. 입력 데이터\n| 필드명 | 타입 | 길이 | 필수 여부 | 설명 |\n|--------|------|------|-----------|------|\n| 질문 의도 | String | 없음 | Y | 사용자가 의도하는 작업 및 자동화 요청 내용 |\n| YAML/스크립트 수정 요청 | String | 없음 | Y | 배포 스크립트 또는 설정 파일에 대한 수정 요청 |\n\n## 5. 출력 데이터\n| 필드명 | 타입 | 길이 | 설명 |\n|--------|------|------|------|\n| 제안 코드 | String | 없음 | 자동 생성 또는 제안된 코드 스니펫 |\n| 자동 완성 템플릿 | String | 없음 | YAML 및 스크립트 자동 완성용 템플릿 |\n| 오류 검사 결과 | String | 없음 | 문법 오류 및 휴먼 에러 자동 검사 결과 |\n| Agent 자동 실행 결과 | String | 없음 | Agent 모드에서 자동 실행 또는 리소스 생성 결과 |\n| 변경 내용 비교 | String | 없음 | 변경 전후 코드 차이 및 적용 확인 정보 |\n\n## 6. 연계 시스템/외부 인터페이스\n- **시스템명:** 없음\n- **연계 방식:** 해당 없음\n- **URL/경로:** 해당 없음\n\n## 7. 예외 및 오류 코드\n| 코드 | 메시지 | 설명 |\n|------|--------|------|\n| ERR001 | 문법 오류 발견 | YAML 파일 또는 스크립트 내 문법 오류 발생 |\n| ERR002 | 네트워크 지연 | Cursor 서버 응답 지연 또는 네트워크 연결 끊김 |\n| ERR003 | Agent 실행 실패 | 자동 실행 중 에이전트 실패 발생 |\n| ERR004 | 변경 내용 불일치 | 적용 전 변경 내용 확인 불일치 |\n| 기타 | 해당 없음 | 기타 알려지지 않은 에러 |\n\n## 8. 비고\n- Cursor AI는 DevOps 및 SRE 환경에서 반복 작업의 생산성을 30~40% 가량 개선하는 효과가 있음.\n- 기존 VS Code 인터페이스 기반으로, 별도 학습 없이 자연스럽게 활용 가능함.\n- 네트워크 문제 발생 시에도 로컬 에디터 사용이 가능하며, 다양한 LLM 모델을 지원하여 끊김 없이 사용 가능.\n- 팀 단위 협업 시 Rule 파일 공유로 프롬프트 품질의 일관성 확보 및 외부 도구 연동(Cross Tool Integration) 가능.\n- 비개발자 및 초심자에게는 설정 및 커스터마이징 과정이 다소 복잡할 수 있음.\n\n---\n\n(참고) 1차 서비스 대상자:  \n- DevOps개발본부, DevOps 플랫폼개발팀: 장성필, 김영재  \n- 솔루션개발본부, VIOLA팀: 김민기  \n- 솔루션개발본부, IaaS개발실 분산스토리지팀: 이재철",
      "confidence_score": 0.95
    },
    "processing_time": 45.2,
    "timestamp": "2024-01-15T10:30:00Z"
  }'

  실패 결과 전송

  curl -X POST http://localhost:8000/api/v1/document-conversion/webhook/result \
    -H "Content-Type: application/json" \
    -d '{
      "processing_id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "failed",
      "error": "AI 모델 응답 시간 초과로 처리에 실패했습니다.",
      "processing_time": 120.0,
      "timestamp": "2024-01-15T10:30:00Z"
    }'

  n8n HTTP Request 노드 설정

  n8n에서 HTTP Request 노드 설정:

  {
    "method": "POST",
    "url": "http://localhost:8000/api/v1/document-conversion/webhook/result",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": {
      "processing_id": "{{ $node['Webhook'].json.processing_id }}",
      "status": "completed",
      "result": {
        "summary": "{{ $json.summary }}",
        "ai_insights": "{{ $json.ai_insights }}",
        "processed_content": "{{ $json.processed_markdown }}"
      },
      "processing_time": "{{ $json.processing_time }}",
      "timestamp": "{{ new Date().toISOString() }}"
    }
  }

  실제 처리 ID로 테스트

  실제 처리 중인 ID로 테스트하려면:

  1. 문서 업로드 후 "에이전트에게 요청" 클릭
  2. 로그에서 processing_id 확인:
  # 백엔드 로그에서 찾기
  grep "처리 요청 생성" apps/backend/logs/app.log
  3. 해당 ID로 테스트:
  curl -X POST http://localhost:8000/api/v1/document-conversion/webhook/result \
    -H "Content-Type: application/json" \
    -d '{
      "processing_id": "실제-processing-id-여기에",
      "status": "completed",
      "result": {"test": "완료!"},
      "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"
    }'

  상태 확인

  # 처리 상태 조회
  curl http://localhost:8000/api/v1/document-conversion/processing-status/550e8400-e29b-41d4-a716-446655440000

  # 전체 처리 목록
  curl http://localhost:8000/api/v1/document-conversion/processing-list

  # 처리 통계
  curl http://localhost:8000/api/v1/document-conversion/processing-stats

  이제 n8n 워크플로우에서 이 형태로 Context Hub에 결과를 전송하면 프론트엔드에서 실시간으로 상태가 업데이트됩니다! 🎯