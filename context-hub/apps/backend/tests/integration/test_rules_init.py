"""
Tests for Rules init API.

Tests the rules file generation functionality including security validations.
"""

import tempfile
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


class TestRulesInitAPI:
    """Test class for cursor init API endpoints."""
    
    def test_create_cursor_rule_file_success(self):
        """성공적인 파일 생성 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                request_data = {
                    "file_name": "test_rule.mdc",
                    "content": "# Test Rule Content\ndescription = 'test'",
                    "path": ".cursor/rules",
                    "project_root": temp_dir,
                }
                
                response = client.post("/api/v1/rules/init", json=request_data)
                
                assert response.status_code == 200
                data = response.json()
                assert data["success"] is True
                assert "test_rule.mdc" in data["message"]
                assert data["file_path"] == ".cursor/rules/test_rule.mdc"
                
                # 실제 파일이 생성되었는지 확인
                created_file = Path(temp_dir) / ".cursor" / "rules" / "test_rule.mdc"
                assert created_file.exists()
                assert "Test Rule Content" in created_file.read_text()
    
    def test_create_cursor_rule_file_already_exists(self):
        """이미 존재하는 파일 생성 시 409 에러 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                # 먼저 파일 생성
                cursor_dir = Path(temp_dir) / ".cursor" / "rules"
                cursor_dir.mkdir(parents=True)
                existing_file = cursor_dir / "existing.mdc"
                existing_file.write_text("existing content")
                
                request_data = {
                    "file_name": "existing.mdc",
                    "content": "new content",
                    "path": ".cursor/rules",
                    "project_root": temp_dir,
                }
                
                response = client.post("/api/v1/rules/init", json=request_data)
                
                assert response.status_code == 409
                data = response.json()
                assert "이미 존재합니다" in data["detail"]
    
    def test_file_name_validation_forbidden_chars(self):
        """파일명 유효성 검증 - 금지된 문자 테스트"""
        forbidden_names = [
            "test/file.mdc",
            "test\\file.mdc", 
            "test..file.mdc",
            "test<file.mdc",
            "test>file.mdc",
            "test:file.mdc",
            'test"file.mdc',
            "test|file.mdc",
            "test?file.mdc",
            "test*file.mdc"
        ]
        
        for file_name in forbidden_names:
            request_data = {
                "file_name": file_name,
                "content": "test content",
                "path": ".cursor/rules"
            }
            
            response = client.post("/api/v1/rules/init", json=request_data)
            assert response.status_code == 422, f"파일명 '{file_name}'에 대한 검증이 실패했습니다"
    
    def test_path_validation_absolute_path(self):
        """경로 유효성 검증 - 절대 경로 금지 테스트"""
        request_data = {
            "file_name": "test.mdc",
            "content": "test content",
            "path": "/absolute/path"
        }
        
        response = client.post("/api/v1/rules/init", json=request_data)
        assert response.status_code == 422
        data = response.json()
        assert "절대 경로는 허용되지 않습니다" in str(data)
    
    def test_path_validation_parent_directory_access(self):
        """경로 유효성 검증 - 상위 디렉토리 접근 금지 테스트"""
        request_data = {
            "file_name": "test.mdc",
            "content": "test content",
            "path": ".cursor/rules/../../../etc"
        }
        
        response = client.post("/api/v1/rules/init", json=request_data)
        assert response.status_code == 422
        data = response.json()
        assert "상위 디렉토리 접근은 허용되지 않습니다" in str(data)
    
    def test_path_validation_non_cursor_rules_path(self):
        """경로 유효성 검증 - .cursor/rules 외부 경로 금지 테스트"""
        request_data = {
            "file_name": "test.mdc",
            "content": "test content",
            "path": "some/other/path"
        }
        
        response = client.post("/api/v1/rules/init", json=request_data)
        assert response.status_code == 422
        data = response.json()
        assert ".cursor/rules 디렉토리에서만 허용됩니다" in str(data)
    
    def test_path_traversal_security_check(self):
        """Path traversal 보안 검증 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                # 프로젝트 범위를 벗어나는 경로 시도
                request_data = {
                    "file_name": "malicious.mdc",
                    "content": "malicious content",
                    "path": ".cursor/rules",
                    "project_root": temp_dir,
                }
                
                # Path.resolve()를 조작하여 프로젝트 범위 밖의 경로를 반환하도록 시뮬레이션
                with patch('pathlib.Path.resolve') as mock_resolve:
                    # 첫 번째 resolve() 호출 (target_file.resolve())은 범위 밖 경로 반환
                    # 두 번째 resolve() 호출 (project_root.resolve())은 정상 경로 반환
                    mock_resolve.side_effect = [
                        Path("/outside/project/malicious.mdc"),  # target file
                        Path(temp_dir)  # project root
                    ]
                    
                    response = client.post("/api/v1/rules/init", json=request_data)
                    
                    assert response.status_code == 400
                    data = response.json()
                    assert "경로 검증 실패" in data["detail"]
    
    def test_required_fields_validation(self):
        """필수 필드 유효성 검증 테스트"""
        # file_name 누락
        response = client.post("/api/v1/rules/init", json={
            "content": "test content",
            "path": ".cursor/rules"
        })
        assert response.status_code == 422
        
        # content 누락
        response = client.post("/api/v1/rules/init", json={
            "file_name": "test.mdc",
            "path": ".cursor/rules"
        })
        assert response.status_code == 422
        
        # 빈 file_name
        response = client.post("/api/v1/rules/init", json={
            "file_name": "",
            "content": "test content",
            "path": ".cursor/rules"
        })
        assert response.status_code == 422
        
        # 빈 content
        response = client.post("/api/v1/rules/init", json={
            "file_name": "test.mdc",
            "content": "",
            "path": ".cursor/rules"
        })
        assert response.status_code == 422
    
    def test_get_cursor_rule_template_contexthub_mcp(self):
        """Context Hub MCP 템플릿 조회 테스트"""
        response = client.get("/api/v1/rules/template/contexthub_mcp")
        
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Context Hub MCP Auto-Invocation Rules"
        assert data["file_name"] == "contexthub__mcp_rule.mdc"
        assert "Context Hub 시스템 규칙" in data["content"]
        assert "context-hub:get-context" in data["content"]
    
    def test_get_cursor_rule_template_default(self):
        """기본 템플릿 조회 테스트"""
        response = client.get("/api/v1/rules/template/default")
        
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Default Rule Template"
        assert data["file_name"] == "default_rule.mdc"
        assert "# Default Rule Template" in data["content"]
    
    def test_get_cursor_rule_template_not_found(self):
        """존재하지 않는 템플릿 조회 시 404 테스트"""
        response = client.get("/api/v1/rules/template/nonexistent")
        
        assert response.status_code == 404
        data = response.json()
        assert "템플릿을 찾을 수 없습니다" in data["detail"]
    
    def test_create_cursor_rule_with_default_path(self):
        """기본 경로(.cursor/rules)로 파일 생성 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                request_data = {
                    "file_name": "default_path.mdc",
                    "content": "# Default Path Test",
                    "project_root": temp_dir,
                    # path 필드 생략 (기본값 사용)
                }
                
                response = client.post("/api/v1/rules/init", json=request_data)
                
                assert response.status_code == 200
                data = response.json()
                assert data["success"] is True
                assert data["file_path"] == ".cursor/rules/default_path.mdc"
    
    def test_create_cursor_rule_with_subdirectory(self):
        """하위 디렉토리 경로로 파일 생성 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                request_data = {
                    "file_name": "subdir_test.mdc",
                    "content": "# Subdirectory Test",
                    "path": ".cursor/rules/custom",
                    "project_root": temp_dir,
                }
                
                response = client.post("/api/v1/rules/init", json=request_data)
                
                assert response.status_code == 200
                data = response.json()
                assert data["success"] is True
                assert data["file_path"] == ".cursor/rules/custom/subdir_test.mdc"
                
                # 실제 파일이 생성되었는지 확인
                created_file = Path(temp_dir) / ".cursor" / "rules" / "custom" / "subdir_test.mdc"
                assert created_file.exists()
    
    def test_file_metadata_in_response(self):
        """응답에 파일 메타데이터 포함 확인 테스트"""
        with tempfile.TemporaryDirectory() as temp_dir:
            # 상대 경로 기반 구조에 맞게 __file__ 경로를 패치
            with patch('app.api.v1.rules.router.__file__', str(Path(temp_dir) / "apps" / "backend" / "app" / "api" / "v1" / "cursor" / "router.py")):
                request_data = {
                    "file_name": "metadata_test.mdc",
                    "content": "# Metadata Test Content",
                    "path": ".cursor/rules",
                    "project_root": temp_dir,
                }
                
                response = client.post("/api/v1/rules/init", json=request_data)
                
                assert response.status_code == 200
                data = response.json()
                assert data["success"] is True
                
                # 메타데이터 확인
                metadata = data["metadata"]
                assert "file_size" in metadata
                assert "created_at" in metadata
                assert "absolute_path" in metadata
                assert "project_root" in metadata
                assert metadata["file_size"] > 0
                assert Path(metadata["project_root"]).resolve() == Path(temp_dir).resolve()
