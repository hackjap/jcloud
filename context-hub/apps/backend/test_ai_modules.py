"""
AI 모듈 기본 테스트 스크립트

AI 모듈들이 올바르게 import되고 기본 기능이 작동하는지 테스트합니다.
실제 AI API 키 없이도 구조적 테스트가 가능합니다.
"""

import sys
import os
from pathlib import Path

# 프로젝트 루트를 sys.path에 추가
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

# 환경 변수 설정 (테스트용)
os.environ["OPENAI_API_KEY"] = "test-key"
os.environ["ANTHROPIC_API_KEY"] = "test-key" 
os.environ["AI_FEATURES_ENABLED"] = "false"  # API 호출 비활성화

def test_imports():
    """모듈 import 테스트"""
    print("🔧 Testing module imports...")
    
    try:
        # AI 처리 모델 import
        from app.models.ai_processing import (
            DocumentAnalysisRequest,
            DocumentAnalysisResponse,
            MarkdownEnhancementRequest,
            MarkdownEnhancementResponse,
            TemplateRecommendationRequest,
            TemplateRecommendationResponse
        )
        print("✅ AI processing models imported successfully")
        
        # AI 클라이언트 import
        from app.utils.ai_client import AIClient, AIProvider, get_ai_client
        print("✅ AI client imported successfully")
        
        # AI 프로세서 모듈들 import
        from app.services.ai_processor import DocumentAnalyzer, MarkdownEnhancer, TemplateRecommender
        print("✅ AI processor modules imported successfully")
        
        return True
        
    except ImportError as e:
        print(f"❌ Import failed: {e}")
        return False


def test_model_creation():
    """Pydantic 모델 생성 테스트"""
    print("\n🔧 Testing model creation...")
    
    try:
        from app.models.ai_processing import DocumentAnalysisRequest, MarkdownEnhancementRequest
        
        # DocumentAnalysisRequest 생성 테스트
        analysis_request = DocumentAnalysisRequest(
            markdown_content="# Test Document\n\nThis is a test.",
            original_filename="test.md"
        )
        print("✅ DocumentAnalysisRequest created successfully")
        
        # MarkdownEnhancementRequest 생성 테스트
        enhancement_request = MarkdownEnhancementRequest(
            markdown_content="# Test\nThis is a test."
        )
        print("✅ MarkdownEnhancementRequest created successfully")
        
        return True
        
    except Exception as e:
        print(f"❌ Model creation failed: {e}")
        return False


def test_ai_client_structure():
    """AI 클라이언트 구조 테스트"""
    print("\n🔧 Testing AI client structure...")
    
    try:
        from app.utils.ai_client import AIClient, AIProvider
        
        # 클라이언트 생성 (API 호출 없이)
        client = AIClient(AIProvider.OPENAI)
        print("✅ AIClient created successfully")
        
        # 헬스체크 메서드 존재 확인
        assert hasattr(client, 'health_check'), "health_check method missing"
        assert hasattr(client, 'analyze_document_structure'), "analyze_document_structure method missing"
        print("✅ Required methods exist")
        
        return True
        
    except Exception as e:
        print(f"❌ AI client test failed: {e}")
        return False


def test_ai_processor_structure():
    """AI 프로세서 구조 테스트"""
    print("\n🔧 Testing AI processor structure...")
    
    try:
        from app.services.ai_processor import DocumentAnalyzer, MarkdownEnhancer, TemplateRecommender
        
        # DocumentAnalyzer 테스트
        analyzer = DocumentAnalyzer()
        assert hasattr(analyzer, 'analyze_document'), "analyze_document method missing"
        assert hasattr(analyzer, 'health_check'), "health_check method missing"
        print("✅ DocumentAnalyzer structure OK")
        
        # MarkdownEnhancer 테스트  
        enhancer = MarkdownEnhancer()
        assert hasattr(enhancer, 'enhance_markdown'), "enhance_markdown method missing"
        assert hasattr(enhancer, 'health_check'), "health_check method missing"
        print("✅ MarkdownEnhancer structure OK")
        
        # TemplateRecommender 테스트
        recommender = TemplateRecommender()
        assert hasattr(recommender, 'recommend_templates'), "recommend_templates method missing"
        assert hasattr(recommender, 'get_available_templates'), "get_available_templates method missing"
        print("✅ TemplateRecommender structure OK")
        
        return True
        
    except Exception as e:
        print(f"❌ AI processor test failed: {e}")
        return False


def test_template_functionality():
    """템플릿 기능 테스트"""
    print("\n🔧 Testing template functionality...")
    
    try:
        from app.services.ai_processor import TemplateRecommender
        
        recommender = TemplateRecommender()
        
        # 사용 가능한 템플릿 목록 조회
        templates = recommender.get_available_templates()
        assert isinstance(templates, list), "Templates should be a list"
        assert len(templates) > 0, "Should have at least one template"
        print(f"✅ Found {len(templates)} available templates")
        
        # 템플릿 정보 확인
        for template in templates[:3]:  # 첫 3개만 확인
            assert 'id' in template, "Template should have id"
            assert 'name' in template, "Template should have name"
            assert 'description' in template, "Template should have description"
            print(f"   - {template['name']}: {template['description']}")
        
        return True
        
    except Exception as e:
        print(f"❌ Template functionality test failed: {e}")
        return False


def test_basic_analysis_without_ai():
    """AI 없이 기본 분석 테스트"""
    print("\n🔧 Testing basic analysis (without AI calls)...")
    
    try:
        from app.services.ai_processor import DocumentAnalyzer
        
        analyzer = DocumentAnalyzer()
        
        # 기본 정보 추출 테스트 (AI 호출 없이)
        test_content = """# Test Document

## Introduction
This is a test document for validation.

### Features
- Feature 1
- Feature 2

## Conclusion
Testing completed.
"""
        
        # _extract_basic_info 메서드 테스트 (private이지만 테스트용)
        basic_info = analyzer._extract_basic_info(test_content, "test.md")
        
        assert basic_info['title'] == "Test Document", "Title extraction failed"
        assert basic_info['word_count'] > 0, "Word count should be positive"
        assert basic_info['header_count'] >= 3, "Should detect multiple headers"
        print("✅ Basic document analysis works correctly")
        print(f"   - Title: {basic_info['title']}")
        print(f"   - Word count: {basic_info['word_count']}")
        print(f"   - Headers: {basic_info['header_count']}")
        
        return True
        
    except Exception as e:
        print(f"❌ Basic analysis test failed: {e}")
        return False


def test_api_endpoint_structure():
    """API 엔드포인트 구조 테스트"""
    print("\n🔧 Testing API endpoint structure...")
    
    try:
        from app.api.v1.document_conversion.router import router
        
        # 라우터가 올바르게 로드되는지 확인
        assert router is not None, "Router should not be None"
        
        # 라우트 정보 확인
        routes = router.routes
        route_paths = [route.path for route in routes if hasattr(route, 'path')]
        
        # 필수 엔드포인트 확인
        expected_endpoints = [
            "/document-conversion/analyze",
            "/document-conversion/enhance", 
            "/document-conversion/recommend-template",
            "/document-conversion/ai-health"
        ]
        
        for endpoint in expected_endpoints:
            if any(endpoint in path for path in route_paths):
                print(f"✅ Endpoint found: {endpoint}")
            else:
                print(f"⚠️  Endpoint not found: {endpoint}")
        
        print(f"✅ Router loaded with {len(routes)} routes")
        return True
        
    except Exception as e:
        print(f"❌ API endpoint test failed: {e}")
        return False


def main():
    """메인 테스트 실행"""
    print("🚀 Starting AI Module Tests\n")
    
    tests = [
        ("Module Imports", test_imports),
        ("Model Creation", test_model_creation),
        ("AI Client Structure", test_ai_client_structure),
        ("AI Processor Structure", test_ai_processor_structure),
        ("Template Functionality", test_template_functionality),
        ("Basic Analysis", test_basic_analysis_without_ai),
        ("API Endpoints", test_api_endpoint_structure)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        try:
            if test_func():
                passed += 1
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {e}")
    
    print(f"\n📊 Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! AI modules are ready.")
    else:
        print("⚠️  Some tests failed. Please check the issues above.")
    
    return passed == total


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)