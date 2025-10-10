#!/usr/bin/env python3
"""
AI 클라이언트 테스트 스크립트
"""

import os
import sys
import logging
from dotenv import load_dotenv

# .env 파일 명시적으로 로드
env_path = os.path.join(os.path.dirname(__file__), ".env")
print(f"환경 변수 파일 경로: {env_path}")
print(f"환경 변수 파일 존재: {os.path.exists(env_path)}")
load_dotenv(env_path)

# 백엔드 앱 경로 추가
sys.path.append(os.path.join(os.path.dirname(__file__), "app"))

from app.utils.ai_client import AIClient, AIProvider

# 로깅 설정
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_ai_client():
    """AI 클라이언트 초기화 테스트"""
    
    print("=== AI 클라이언트 테스트 시작 ===")
    
    # 환경 변수 확인
    print("\n1. 환경 변수 확인:")
    openai_key = os.getenv("OPENAI_API_KEY")
    anthropic_key = os.getenv("ANTHROPIC_API_KEY")
    ai_features_enabled = os.getenv("AI_FEATURES_ENABLED", "false")
    ai_provider = os.getenv("AI_PROVIDER", "openai")
    
    print(f"   OPENAI_API_KEY: {'설정됨' if openai_key else '설정되지 않음'}")
    print(f"   ANTHROPIC_API_KEY: {'설정됨' if anthropic_key else '설정되지 않음'}")
    print(f"   AI_FEATURES_ENABLED: {ai_features_enabled}")
    print(f"   AI_PROVIDER: {ai_provider}")
    
    if openai_key:
        print(f"   OpenAI Key preview: {openai_key[:10]}...{openai_key[-5:]}")
    
    # OpenAI 클라이언트 테스트
    if openai_key:
        print("\n2. OpenAI 클라이언트 초기화 테스트:")
        try:
            client = AIClient(AIProvider.OPENAI)
            print("   ✅ OpenAI 클라이언트 초기화 성공")
            
            # 간단한 API 호출 테스트
            print("\n3. OpenAI API 호출 테스트:")
            result = client.analyze_document_structure(
                "This is a test document.",
                "test.txt"
            )
            print("   ✅ OpenAI API 호출 성공")
            print(f"   결과: {result.get('document_type', 'N/A')}")
            
        except Exception as e:
            print(f"   ❌ 오류 발생: {str(e)}")
            return False
    else:
        print("\n2. OpenAI API 키가 설정되지 않아 테스트 생략")
    
    print("\n=== 테스트 완료 ===")
    return True

if __name__ == "__main__":
    success = test_ai_client()
    sys.exit(0 if success else 1)