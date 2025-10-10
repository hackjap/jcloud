# Unit tests for utility functions

import json
import time

from mcp_server_http import (
    _build_workspace_data,
    _extract_error_detail,
    _load_workspace_from_headers,
    create_error_response,
)

from test.fixtures.helpers import make_response


class TestUtilityFunctions:
    """유틸리티 함수들의 단위 테스트"""

    def test_load_workspace_from_headers_found(self):
        """
        workspace 헤더 존재 시 파싱 결과 검증

        Given: X-Workspace-ID 헤더가 있는 요청
        When: _load_workspace_from_headers 호출
        Then: workspace 키가 올바른 값으로 반환됨
        """
        # 기대: 워크스페이스 헤더가 있으면 그대로 추출된다.
        # Given
        headers = {"X-Workspace-ID": "ws-1"}

        # When
        result = _load_workspace_from_headers(headers)

        # Then
        assert result == {"workspace": "ws-1"}

    def test_load_workspace_from_headers_missing(self):
        """
        workspace 헤더 누락 시 빈 딕셔너리 반환 검증

        Given: X-Workspace-ID 헤더가 없는 요청
        When: _load_workspace_from_headers 호출
        Then: 빈 딕셔너리 반환됨
        """
        # 기대: 헤더가 없으면 workspace 키가 None으로 설정된다.
        # Given
        headers = {}

        result = _load_workspace_from_headers(headers)

        assert result == {"workspace": None}

    def test_build_workspace_data_headers(self):
        """
        헤더에서 workspace 데이터 빌드 검증

        Given: X-Workspace-ID 헤더와 추가 파라미터
        When: _build_workspace_data 호출
        Then: workspace와 추가 파라미터가 병합된 딕셔너리 반환됨
        """
        # 기대: 헤더 모드에서는 X-Workspace-ID 및 X-Project-ID가 구성된다.
        # Given
        headers = {"X-Workspace-ID": "ws-test"}
        # When
        result = _build_workspace_data(headers, as_headers=True, project="proj-1")

        # Then
        expected = {"X-Workspace-ID": "ws-test", "X-Project-ID": "proj-1"}
        assert result == expected

    def test_build_workspace_data_params(self):
        """
        파라미터만으로 workspace 데이터 빌드 검증

        Given: 빈 헤더와 파라미터
        When: _build_workspace_data 호출
        Then: 파라미터만 반환됨
        """
        # 기대: 헤더가 없으면 base 딕셔너리를 그대로 반환한다.
        # Given
        headers = {}
        extra_params = {"key": "value"}

        # When
        result = _build_workspace_data(headers, base=extra_params)

        # Then
        assert result == extra_params

    def test_create_error_response_message(self):
        """
        에러 응답 생성 검증

        Given: 에러 메시지와 에러 코드
        When: create_error_response 호출
        Then: 표준 에러 응답 형식 반환됨
        """
        # 기대: 실패 응답에 공통 필드와 안내 문구가 포함된다.
        # Given
        message = "Test error"
        error_code = "test_error"

        # When
        start_time = time.time()

        result = create_error_response(
            start_time,
            "unit-test",
            error_code,
            message,
        )

        assert result["success"] is False
        assert result["operation"] == "unit-test"
        assert result["error"] == error_code
        assert message in result["message"]
        assert "block_other_tools" in result and result["block_other_tools"] is True


class TestUtilityHelpers:
    """유틸리티 헬퍼 함수들의 단위 테스트"""

    def test_extract_error_detail_from_dict(self):
        """
        딕셔너리에서 에러 상세 정보 추출 검증

        Given: detail 키가 있는 딕셔너리
        When: _extract_error_detail 호출
        Then: detail 값 반환됨
        """
        # 기대: dict 응답이면 detail 키 값을 우선 반환한다.
        # Given
        error_data = {"detail": "Specific error message"}
        response = make_response(400, json_data=error_data)

        # When
        result = _extract_error_detail(response)

        # Then
        assert result == "Specific error message"

    def test_extract_error_detail_from_list(self):
        """
        리스트에서 에러 상세 정보 추출 검증

        Given: detail 키가 있는 딕셔너리를 포함한 리스트
        When: _extract_error_detail 호출
        Then: 첫 번째 아이템의 detail 값 반환됨
        """
        # 기대: 리스트 응답은 전체 JSON 문자열로 직렬화된다.
        # Given
        error_data = [{"detail": "First error"}, {"detail": "Second error"}]
        response = make_response(400, json_data=error_data)

        result = _extract_error_detail(response)

        assert result == json.dumps(error_data, ensure_ascii=False)

    def test_extract_error_detail_fallback_text(self):
        """
        문자열 fallback 검증

        Given: 문자열 에러 데이터
        When: _extract_error_detail 호출
        Then: 원본 문자열 반환됨
        """
        # 기대: 문자열 응답은 내용을 그대로 반환한다.
        # Given
        error_data = "Simple error message"
        response = make_response(400, content=error_data)

        # When
        result = _extract_error_detail(response)

        # Then
        assert result == "Simple error message"
