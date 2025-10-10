# Test to validate the new folder structure works

def test_can_import_from_fixtures_data():
    """새로운 구조에서 fixtures.data를 import할 수 있는지 확인"""
    # 기대: 데이터 모듈이 문제 없이 로드되고 기본 객체가 존재한다.
    from test.fixtures.data import TEST_CONTEXTS, MockContext
    assert len(TEST_CONTEXTS) > 0
    assert isinstance(TEST_CONTEXTS[0], MockContext)

def test_can_import_from_fixtures_helpers():
    """새로운 구조에서 fixtures.helpers를 import할 수 있는지 확인"""
    # 기대: 헬퍼 모듈이 import 되고 호출 가능한 객체를 제공한다.
    from test.fixtures.helpers import run_async, make_response
    assert callable(run_async)
    assert callable(make_response)

def test_can_import_mcp_server_functions():
    """mcp_server_http에서 기본 함수들을 import할 수 있는지 확인"""
    # 기대: 주요 서버 함수들이 모두 import 가능하다.
    from mcp_server_http import (
        _load_workspace_from_headers,
        create_error_response,
        get_context,
        search_context,
        add_context
    )
    assert callable(_load_workspace_from_headers)
    assert callable(create_error_response)
    assert callable(get_context)
    assert callable(search_context)
    assert callable(add_context)

def test_basic_folder_structure():
    """기본 폴더 구조가 올바른지 확인"""
    # 기대: 테스트 디렉터리에 필수 하위 폴더와 파일이 존재한다.
    import os

    test_root = os.path.dirname(__file__)

    # 필수 폴더들이 존재하는지 확인
    assert os.path.exists(os.path.join(test_root, "fixtures"))
    assert os.path.exists(os.path.join(test_root, "unit"))
    assert os.path.exists(os.path.join(test_root, "integration"))
    assert os.path.exists(os.path.join(test_root, "mcp"))

    # 필수 파일들이 존재하는지 확인
    assert os.path.exists(os.path.join(test_root, "fixtures", "data.py"))
    assert os.path.exists(os.path.join(test_root, "fixtures", "helpers.py"))
    assert os.path.exists(os.path.join(test_root, "conftest.py"))

def test_pytest_structure_works():
    """pytest가 새로운 구조를 인식하는지 확인"""
    # 기대: 이 테스트가 실행되면 구성 인식이 성공한 것이다.
    # 이 테스트가 실행되면 pytest가 구조를 제대로 인식했다는 의미
    assert True
