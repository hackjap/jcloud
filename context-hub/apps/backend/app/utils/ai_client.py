"""
AI API 클라이언트 유틸리티

OpenAI와 Anthropic API를 통한 문서 분석 및 처리 기능을 제공합니다.
"""

import json
import logging
import os
import time
from enum import Enum
from typing import Any

logger = logging.getLogger(__name__)


class AIProvider(Enum):
    """지원되는 AI 프로바이더"""

    OPENAI = "openai"
    ANTHROPIC = "anthropic"


class AIClient:
    """AI API 클라이언트"""

    def __init__(self, provider: AIProvider = AIProvider.OPENAI):
        """
        AI 클라이언트 초기화

        Args:
            provider: 사용할 AI 프로바이더
        """
        self.provider = provider
        self.client = None
        self._initialize_client()

    def _initialize_client(self):
        """AI 클라이언트 초기화"""
        try:
            if self.provider == AIProvider.OPENAI:
                self._initialize_openai()
            elif self.provider == AIProvider.ANTHROPIC:
                self._initialize_anthropic()
        except Exception as e:
            logger.error(f"AI 클라이언트 초기화 실패: {str(e)}")
            raise

    def _initialize_openai(self):
        """OpenAI 클라이언트 초기화"""
        try:
            import openai

            api_key = os.getenv("OPENAI_API_KEY")
            if not api_key:
                raise ValueError("OPENAI_API_KEY 환경 변수가 설정되지 않았습니다")

            self.client = openai.OpenAI(api_key=api_key)
            logger.info("OpenAI 클라이언트 초기화 완료")
        except ImportError:
            logger.error("OpenAI 라이브러리가 설치되지 않았습니다: pip install openai")
            raise

    def _initialize_anthropic(self):
        """Anthropic 클라이언트 초기화"""
        try:
            import anthropic

            api_key = os.getenv("ANTHROPIC_API_KEY")
            if not api_key:
                raise ValueError("ANTHROPIC_API_KEY 환경 변수가 설정되지 않았습니다")

            self.client = anthropic.Anthropic(api_key=api_key)
            logger.info("Anthropic 클라이언트 초기화 완료")
        except ImportError:
            logger.error(
                "Anthropic 라이브러리가 설치되지 않았습니다: pip install anthropic"
            )
            raise

    def analyze_document_structure(
        self, markdown_content: str, filename: str = ""
    ) -> dict[str, Any]:
        """
        문서 구조 분석

        Args:
            markdown_content: 분석할 마크다운 내용
            filename: 파일명 (선택사항)

        Returns:
            문서 분석 결과
        """
        start_time = time.time()

        try:
            prompt = self._build_structure_analysis_prompt(markdown_content, filename)

            if self.provider == AIProvider.OPENAI:
                result = self._call_openai(prompt, "structure_analysis")
            else:
                result = self._call_anthropic(prompt, "structure_analysis")

            processing_time = time.time() - start_time
            result["processing_time"] = processing_time

            logger.info(f"문서 구조 분석 완료: {filename} ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"문서 구조 분석 실패: {str(e)}")
            raise

    def enhance_markdown_quality(
        self, markdown_content: str, enhancement_options: dict[str, bool] = None
    ) -> dict[str, Any]:
        """
        마크다운 품질 향상

        Args:
            markdown_content: 향상시킬 마크다운 내용
            enhancement_options: 향상 옵션

        Returns:
            향상된 마크다운 결과
        """
        start_time = time.time()

        if enhancement_options is None:
            enhancement_options = {
                "normalize_headers": True,
                "clean_tables": True,
                "remove_noise": True,
                "improve_structure": True,
            }

        try:
            prompt = self._build_enhancement_prompt(
                markdown_content, enhancement_options
            )

            if self.provider == AIProvider.OPENAI:
                result = self._call_openai(prompt, "markdown_enhancement")
            else:
                result = self._call_anthropic(prompt, "markdown_enhancement")

            processing_time = time.time() - start_time
            result["processing_time"] = processing_time

            logger.info(f"마크다운 품질 향상 완료 ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"마크다운 품질 향상 실패: {str(e)}")
            raise

    def recommend_template(
        self, markdown_content: str, available_templates: list[str]
    ) -> dict[str, Any]:
        """
        템플릿 추천

        Args:
            markdown_content: 분석할 마크다운 내용
            available_templates: 사용 가능한 템플릿 목록

        Returns:
            템플릿 추천 결과
        """
        start_time = time.time()

        try:
            prompt = self._build_template_recommendation_prompt(
                markdown_content, available_templates
            )

            if self.provider == AIProvider.OPENAI:
                result = self._call_openai(prompt, "template_recommendation")
            else:
                result = self._call_anthropic(prompt, "template_recommendation")

            processing_time = time.time() - start_time
            result["processing_time"] = processing_time

            logger.info(f"템플릿 추천 완료 ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"템플릿 추천 실패: {str(e)}")
            raise

    def apply_transaction_spec_template(
        self, sanitized_markdown: str
    ) -> dict[str, Any]:
        """
        거래 처리 기술서 템플릿으로 내용을 재구성해 마크다운을 반환.
        외부 비용을 줄이기 위해 이미 전처리된(sanitized) 내용을 입력으로 받는다.
        """
        start_time = time.time()
        try:
            prompt = self._build_transaction_spec_prompt(sanitized_markdown)
            if self.provider == AIProvider.OPENAI:
                result = self._call_openai(prompt, "transaction_spec_apply")
            else:
                result = self._call_anthropic(prompt, "transaction_spec_apply")

            processing_time = time.time() - start_time
            return {
                "applied_markdown": result.get("text") or result.get("content") or "",
                "processing_time": processing_time,
            }
        except Exception as e:
            logger.error(f"거래 템플릿 적용 실패: {str(e)}")
            raise

    def _build_transaction_spec_prompt(self, content: str) -> str:
        """거래 처리 기술서 표준 형식으로 변환하도록 지시하는 프롬프트."""
        return f"""
다음 입력은 정제된 마크다운입니다. 누락된 값은 문서에서 추론하되, 확신이 없으면 공란으로 두세요.
아래의 정확한 마크다운 포맷으로만 출력하세요. 여분의 설명, 코드블록, 프리앰블 금지.

# [거래명/프로세스명]

## 1. 개요
- **거래 ID:** {{거래코드}}
- **거래명:** {{거래명}}
- **작성일:** {{작성일}}
- **작성자:** {{작성자}}
- **버전:** {{버전}}

## 2. 목적
{{거래 목적 설명}}

## 3. 처리 흐름
1. {{처리 단계1}}
2. {{처리 단계2}}
3. {{처리 단계3}}

## 4. 입력 데이터
| 필드명 | 타입 | 길이 | 필수 여부 | 설명 |
|--------|------|------|-----------|------|
{{입력 데이터 테이블 행들}}

## 5. 출력 데이터
| 필드명 | 타입 | 길이 | 설명 |
|--------|------|------|------|
{{출력 데이터 테이블 행들}}

## 6. 연계 시스템/외부 인터페이스
- **시스템명:** {{시스템명}}
- **연계 방식:** {{연계 방식}}
- **URL/경로:** {{URL 또는 경로}}

## 7. 예외 및 오류 코드
| 코드 | 메시지 | 설명 |
|------|--------|------|
{{에러 테이블 행들}}

## 8. 비고
{{추가 설명 또는 주의사항}}

입력:
{content[:6000]}
"""

    def _build_structure_analysis_prompt(self, content: str, filename: str) -> str:
        """문서 구조 분석용 프롬프트 생성"""
        return f"""
다음 마크다운 문서를 분석하여 구조와 타입을 파악해주세요.

파일명: {filename}

마크다운 내용:
{content[:3000]}...

다음 JSON 형식으로 응답해주세요:
{{
    "document_type": "문서 타입 (PRD/TRD/ADR/SOP/API_DOC/USER_GUIDE/OTHER)",
    "confidence_score": 0.0-1.0,
    "structure_analysis": {{
        "has_headers": true/false,
        "header_levels": [1, 2, 3],
        "has_tables": true/false,
        "has_code_blocks": true/false,
        "has_lists": true/false,
        "main_sections": ["섹션1", "섹션2"],
        "estimated_reading_time": "분"
    }},
    "quality_issues": ["이슈1", "이슈2"],
    "key_entities": ["엔티티1", "엔티티2"]
}}
"""

    def _build_enhancement_prompt(self, content: str, options: dict[str, bool]) -> str:
        """마크다운 품질 향상용 프롬프트 생성"""
        enhancement_instructions = []

        if options.get("normalize_headers", False):
            enhancement_instructions.append(
                "- 헤더 구조를 정규화하고 계층을 명확히 하세요"
            )
        if options.get("clean_tables", False):
            enhancement_instructions.append("- 표의 형식을 정리하고 정렬하세요")
        if options.get("remove_noise", False):
            enhancement_instructions.append(
                "- 불필요한 공백, 중복 내용, 노이즈를 제거하세요"
            )
        if options.get("improve_structure", False):
            enhancement_instructions.append("- 전체적인 문서 구조를 개선하세요")

        instructions = "\n".join(enhancement_instructions)

        return f"""
다음 마크다운 문서의 품질을 향상시켜주세요:

개선 지침:
{instructions}

마크다운 내용:
{content}

다음 JSON 형식으로 응답해주세요:
{{
    "enhanced_markdown": "향상된 마크다운 내용",
    "applied_enhancements": ["적용된 개선사항1", "적용된 개선사항2"],
    "quality_score": 0.0-1.0,
    "improvement_summary": "개선 사항 요약"
}}
"""

    def _build_template_recommendation_prompt(
        self, content: str, templates: list[str]
    ) -> str:
        """템플릿 추천용 프롬프트 생성"""
        templates_str = ", ".join(templates)

        return f"""
다음 마크다운 문서에 가장 적합한 템플릿을 추천해주세요.

사용 가능한 템플릿: {templates_str}

마크다운 내용:
{content[:2000]}...

다음 JSON 형식으로 응답해주세요:
{{
    "recommended_templates": [
        {{
            "template_id": "템플릿ID",
            "confidence_score": 0.0-1.0,
            "reason": "추천 이유"
        }}
    ],
    "document_characteristics": ["특성1", "특성2"],
    "template_mapping_suggestions": {{
        "섹션명": "템플릿섹션명"
    }}
}}
"""

    def _call_openai(self, prompt: str, task_type: str) -> dict[str, Any]:
        """OpenAI API 호출"""
        try:
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {
                        "role": "system",
                        "content": "당신은 문서 분석 전문가입니다. 항상 정확한 JSON 형식으로 응답하세요.",
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=2000,
            )

            content = response.choices[0].message.content

            # JSON 파싱 시도
            try:
                result = json.loads(content)
                return result
            except json.JSONDecodeError:
                # JSON 파싱 실패 시 fallback
                logger.warning(f"JSON 파싱 실패, 원본 응답 반환: {content[:100]}...")
                return {"raw_response": content, "parsed": False}

        except Exception as e:
            logger.error(f"OpenAI API 호출 실패: {str(e)}")
            raise

    def _call_anthropic(self, prompt: str, task_type: str) -> dict[str, Any]:
        """Anthropic API 호출"""
        try:
            response = self.client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=2000,
                temperature=0.3,
                system="당신은 문서 분석 전문가입니다. 항상 정확한 JSON 형식으로 응답하세요.",
                messages=[{"role": "user", "content": prompt}],
            )

            content = response.content[0].text

            # JSON 파싱 시도
            try:
                result = json.loads(content)
                return result
            except json.JSONDecodeError:
                # JSON 파싱 실패 시 fallback
                logger.warning(f"JSON 파싱 실패, 원본 응답 반환: {content[:100]}...")
                return {"raw_response": content, "parsed": False}

        except Exception as e:
            logger.error(f"Anthropic API 호출 실패: {str(e)}")
            raise

    def health_check(self) -> dict[str, Any]:
        """AI 클라이언트 상태 확인 (요금 발생 없는 안전 체크)

        외부 모델 호출을 수행하지 않고, 환경 구성/클라이언트 초기화 여부만 확인한다.
        절대 유료 API 호출을 하지 않는다.
        """
        try:
            status = "healthy" if self.client is not None else "unconfigured"
            details: dict[str, Any] = {
                "provider": self.provider.value,
                "client_initialized": self.client is not None,
            }

            # 키 존재 여부만 확인 (네트워크 호출 금지)
            if self.provider == AIProvider.OPENAI:
                details["api_key_present"] = bool(os.getenv("OPENAI_API_KEY"))
            elif self.provider == AIProvider.ANTHROPIC:
                details["api_key_present"] = bool(os.getenv("ANTHROPIC_API_KEY"))

            return {"status": status, **details}
        except Exception as e:
            return {
                "status": "unhealthy",
                "provider": self.provider.value,
                "error": str(e),
            }


# 싱글톤 인스턴스 생성
_ai_client_instance = None


def get_ai_client(provider: AIProvider = AIProvider.OPENAI) -> AIClient:
    """AI 클라이언트 싱글톤 인스턴스 반환"""
    global _ai_client_instance

    if _ai_client_instance is None:
        _ai_client_instance = AIClient(provider)

    return _ai_client_instance
