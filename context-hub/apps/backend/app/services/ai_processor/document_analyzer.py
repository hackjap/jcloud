"""
문서 분석 모듈

AI를 활용하여 문서의 타입, 구조, 품질을 분석합니다.
"""

import logging
import time
from datetime import datetime
from typing import Any

from app.utils.ai_client import AIProvider, get_ai_client

logger = logging.getLogger(__name__)


class DocumentAnalyzer:
    """AI 기반 문서 분석기"""

    def __init__(self, ai_provider: AIProvider = AIProvider.OPENAI):
        """
        문서 분석기 초기화

        Args:
            ai_provider: 사용할 AI 프로바이더
        """
        self.ai_client = get_ai_client(ai_provider)
        self.supported_document_types = [
            "PRD",  # Product Requirements Document
            "TRD",  # Technical Requirements Document
            "ADR",  # Architecture Decision Record
            "SOP",  # Standard Operating Procedure
            "API_DOC",  # API 문서
            "USER_GUIDE",  # 사용자 가이드
            "RELEASE_NOTES",  # 릴리즈 노트
            "TROUBLESHOOTING",  # 트러블슈팅 가이드
            "TECHNICAL_SPEC",  # 기술 명세서
            "PROJECT_PLAN",  # 프로젝트 계획서
            "OTHER",  # 기타
        ]
        logger.info("DocumentAnalyzer 초기화 완료")

    def analyze_document(
        self,
        markdown_content: str,
        filename: str = "",
        analysis_options: dict[str, bool] | None = None,
    ) -> dict[str, Any]:
        """
        종합적인 문서 분석 수행

        Args:
            markdown_content: 분석할 마크다운 내용
            filename: 파일명
            analysis_options: 분석 옵션

        Returns:
            종합 분석 결과
        """
        start_time = time.time()

        if analysis_options is None:
            analysis_options = {
                "analyze_structure": True,
                "detect_type": True,
                "assess_quality": True,
                "extract_entities": True,
                "check_completeness": True,
            }

        try:
            logger.info(f"문서 분석 시작: {filename}")

            # 기본 메타데이터 수집
            basic_info = self._extract_basic_info(markdown_content, filename)

            # AI 기반 구조 분석
            ai_analysis = {}
            if analysis_options.get("analyze_structure", True):
                ai_analysis = self.ai_client.analyze_document_structure(
                    markdown_content, filename
                )

            # 문서 타입 감지
            document_type = "OTHER"
            confidence_score = 0.0
            if analysis_options.get("detect_type", True):
                document_type, confidence_score = self._detect_document_type(
                    markdown_content, filename, ai_analysis
                )

            # 품질 평가
            quality_assessment = {}
            if analysis_options.get("assess_quality", True):
                quality_assessment = self._assess_document_quality(
                    markdown_content, ai_analysis
                )

            # 주요 엔티티 추출
            entities = []
            if analysis_options.get("extract_entities", True):
                entities = self._extract_key_entities(ai_analysis)

            # 완성도 체크
            completeness_check = {}
            if analysis_options.get("check_completeness", True):
                completeness_check = self._check_document_completeness(
                    markdown_content, document_type
                )

            # 결과 통합
            processing_time = time.time() - start_time

            result = {
                "document_type": document_type,
                "confidence_score": confidence_score,
                "basic_info": basic_info,
                "structure_analysis": ai_analysis.get("structure_analysis", {}),
                "quality_assessment": quality_assessment,
                "key_entities": entities,
                "completeness_check": completeness_check,
                "quality_issues": ai_analysis.get("quality_issues", []),
                "recommended_improvements": self._generate_improvement_suggestions(
                    quality_assessment, completeness_check
                ),
                "processing_time": processing_time,
                "analyzed_at": datetime.now().isoformat(),
                "analysis_options": analysis_options,
            }

            logger.info(f"문서 분석 완료: {filename} ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"문서 분석 실패: {filename} - {str(e)}")
            # 최소한의 결과라도 반환
            return {
                "document_type": "OTHER",
                "confidence_score": 0.0,
                "error": str(e),
                "processing_time": time.time() - start_time,
                "analyzed_at": datetime.now().isoformat(),
            }

    def _extract_basic_info(self, content: str, filename: str) -> dict[str, Any]:
        """기본 정보 추출"""
        lines = content.split("\n")
        non_empty_lines = [line.strip() for line in lines if line.strip()]

        # 첫 번째 헤더 찾기
        title = filename
        for line in lines:
            if line.strip().startswith("# "):
                title = line.strip()[2:].strip()
                break

        # 기본 통계
        word_count = len(content.split())
        char_count = len(content)
        line_count = len(lines)

        # 구조 요소 카운트
        header_count = len([l for l in lines if l.strip().startswith("#")])
        table_count = content.count("|")
        code_block_count = content.count("```")
        list_item_count = len(
            [l for l in lines if l.strip().startswith(("- ", "* ", "+ "))]
        )

        return {
            "title": title,
            "filename": filename,
            "word_count": word_count,
            "character_count": char_count,
            "line_count": line_count,
            "non_empty_line_count": len(non_empty_lines),
            "header_count": header_count,
            "table_count": table_count,
            "code_block_count": code_block_count,
            "list_item_count": list_item_count,
            "estimated_reading_time_minutes": max(1, word_count // 200),
        }

    def _detect_document_type(
        self, content: str, filename: str, ai_analysis: dict[str, Any]
    ) -> tuple[str, float]:
        """문서 타입 감지"""
        # AI 분석 결과 우선 사용
        if ai_analysis and "document_type" in ai_analysis:
            ai_type = ai_analysis.get("document_type", "OTHER")
            ai_confidence = ai_analysis.get("confidence_score", 0.0)

            if ai_type in self.supported_document_types and ai_confidence > 0.5:
                return ai_type, ai_confidence

        # 휴리스틱 기반 타입 감지 (fallback)
        content_lower = content.lower()
        filename_lower = filename.lower()

        # 키워드 기반 매칭
        type_keywords = {
            "PRD": ["product requirements", "제품 요구사항", "prd", "product spec"],
            "TRD": ["technical requirements", "기술 요구사항", "trd", "technical spec"],
            "ADR": ["architecture decision", "아키텍처 결정", "adr", "design decision"],
            "SOP": ["standard operating", "표준 운영", "sop", "procedure", "절차"],
            "API_DOC": ["api documentation", "api 문서", "endpoint", "rest api"],
            "USER_GUIDE": ["user guide", "사용자 가이드", "manual", "매뉴얼"],
            "RELEASE_NOTES": ["release notes", "릴리즈 노트", "changelog", "변경사항"],
            "TROUBLESHOOTING": ["troubleshooting", "트러블슈팅", "문제 해결", "faq"],
        }

        best_match = "OTHER"
        best_score = 0.0

        for doc_type, keywords in type_keywords.items():
            score = 0.0
            for keyword in keywords:
                if keyword in content_lower:
                    score += 0.3
                if keyword in filename_lower:
                    score += 0.5

            if score > best_score:
                best_score = score
                best_match = doc_type

        # 최소 임계값 적용
        if best_score < 0.3:
            return "OTHER", best_score

        return best_match, min(best_score, 1.0)

    def _assess_document_quality(
        self, content: str, ai_analysis: dict[str, Any]
    ) -> dict[str, Any]:
        """문서 품질 평가"""
        quality_scores = {}

        # 구조 품질 (AI 분석 결과 활용)
        structure_analysis = ai_analysis.get("structure_analysis", {})

        structure_score = 0.0
        if structure_analysis.get("has_headers", False):
            structure_score += 0.3
        if structure_analysis.get("main_sections"):
            structure_score += 0.4 * min(
                1.0, len(structure_analysis["main_sections"]) / 5
            )
        if structure_analysis.get("has_lists", False):
            structure_score += 0.1
        if structure_analysis.get("has_tables", False):
            structure_score += 0.1
        if structure_analysis.get("has_code_blocks", False):
            structure_score += 0.1

        quality_scores["structure_quality"] = min(1.0, structure_score)

        # 내용 품질
        lines = content.split("\n")
        non_empty_lines = [line for line in lines if line.strip()]

        content_score = 0.0
        # 적절한 길이
        if 100 <= len(content.split()) <= 5000:
            content_score += 0.3
        # 빈 줄 비율이 적절한지
        empty_line_ratio = (
            (len(lines) - len(non_empty_lines)) / len(lines) if lines else 0
        )
        if 0.1 <= empty_line_ratio <= 0.3:
            content_score += 0.2
        # 문장 구조 (간단한 체크)
        sentences = content.split(".")
        avg_sentence_length = (
            sum(len(s.split()) for s in sentences) / len(sentences) if sentences else 0
        )
        if 5 <= avg_sentence_length <= 25:
            content_score += 0.2
        # 코드/표 등 구조화된 정보 포함
        if "```" in content or "|" in content:
            content_score += 0.3

        quality_scores["content_quality"] = min(1.0, content_score)

        # 가독성 점수
        readability_score = 0.0
        # 헤더 계층 구조
        header_levels = [
            len(line) - len(line.lstrip("#"))
            for line in lines
            if line.strip().startswith("#")
        ]
        if header_levels and max(header_levels) - min(header_levels) <= 3:
            readability_score += 0.4
        # 목록 사용
        if any(line.strip().startswith(("- ", "* ", "+ ")) for line in lines):
            readability_score += 0.3
        # 적절한 문단 분리
        paragraph_count = content.count("\n\n")
        if paragraph_count > 2:
            readability_score += 0.3

        quality_scores["readability_score"] = min(1.0, readability_score)

        # 종합 점수 계산
        overall_score = (
            quality_scores["structure_quality"] * 0.4
            + quality_scores["content_quality"] * 0.4
            + quality_scores["readability_score"] * 0.2
        )

        quality_scores["overall_quality"] = overall_score

        return quality_scores

    def _extract_key_entities(self, ai_analysis: dict[str, Any]) -> list[str]:
        """주요 엔티티 추출"""
        return ai_analysis.get("key_entities", [])

    def _check_document_completeness(
        self, content: str, document_type: str
    ) -> dict[str, Any]:
        """문서 완성도 체크"""
        # 문서 타입별 필수 섹션 정의
        required_sections = {
            "PRD": [
                "개요",
                "목표",
                "요구사항",
                "사용자",
                "overview",
                "goals",
                "requirements",
            ],
            "TRD": [
                "아키텍처",
                "기술스택",
                "구현",
                "architecture",
                "tech stack",
                "implementation",
            ],
            "ADR": ["상황", "결정", "결과", "context", "decision", "consequences"],
            "SOP": ["절차", "단계", "주의사항", "procedure", "steps", "precautions"],
            "API_DOC": [
                "엔드포인트",
                "파라미터",
                "응답",
                "endpoint",
                "parameters",
                "response",
            ],
            "USER_GUIDE": [
                "시작하기",
                "사용법",
                "예제",
                "getting started",
                "usage",
                "examples",
            ],
        }

        content_lower = content.lower()
        required = required_sections.get(document_type, [])

        found_sections = []
        missing_sections = []

        for section in required:
            if section in content_lower:
                found_sections.append(section)
            else:
                missing_sections.append(section)

        completeness_ratio = len(found_sections) / len(required) if required else 1.0

        return {
            "document_type": document_type,
            "required_sections": required,
            "found_sections": found_sections,
            "missing_sections": missing_sections,
            "completeness_ratio": completeness_ratio,
            "is_complete": completeness_ratio >= 0.7,
        }

    def _generate_improvement_suggestions(
        self, quality_assessment: dict[str, Any], completeness_check: dict[str, Any]
    ) -> list[str]:
        """개선 제안 생성"""
        suggestions = []

        # 품질 점수 기반 제안
        if quality_assessment.get("structure_quality", 0) < 0.7:
            suggestions.append("헤더 구조를 개선하고 명확한 섹션 분리를 권장합니다")

        if quality_assessment.get("content_quality", 0) < 0.7:
            suggestions.append("내용을 보완하고 적절한 길이로 조정하는 것을 권장합니다")

        if quality_assessment.get("readability_score", 0) < 0.7:
            suggestions.append("가독성 향상을 위해 목록과 문단을 적절히 활용하세요")

        # 완성도 기반 제안
        if completeness_check.get("completeness_ratio", 0) < 0.7:
            missing = completeness_check.get("missing_sections", [])
            if missing:
                suggestions.append(
                    f"누락된 섹션 추가를 권장합니다: {', '.join(missing[:3])}"
                )

        # 기본 제안
        if not suggestions:
            suggestions.append("문서가 전반적으로 양호한 상태입니다")

        return suggestions

    def get_supported_document_types(self) -> list[str]:
        """지원되는 문서 타입 목록 반환"""
        return self.supported_document_types.copy()

    def health_check(self) -> dict[str, Any]:
        """문서 분석기 상태 확인 (외부 모델 호출 금지)"""
        try:
            # AI 클라이언트 초기화/키 존재 여부만 확인
            ai_status = self.ai_client.health_check()
            status = (
                "healthy" if ai_status.get("client_initialized") else "unconfigured"
            )
            return {
                "status": status,
                "ai_client_status": ai_status,
                "supported_document_types": len(self.supported_document_types),
                "message": "Document analyzer health (no external calls)",
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "error": str(e),
                "message": "Document analyzer is not operational",
            }
