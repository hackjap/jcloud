"""
템플릿 추천 모듈

AI를 활용하여 문서에 가장 적합한 템플릿을 추천합니다.
"""

import logging
import time
from datetime import datetime
from typing import Any

from app.utils.ai_client import AIProvider, get_ai_client

logger = logging.getLogger(__name__)


class TemplateRecommender:
    """AI 기반 템플릿 추천기"""

    def __init__(self, ai_provider: AIProvider = AIProvider.OPENAI):
        """
        템플릿 추천기 초기화

        Args:
            ai_provider: 사용할 AI 프로바이더
        """
        self.ai_client = get_ai_client(ai_provider)

        # 사용 가능한 템플릿 정의
        self.available_templates = {
            "prd": {
                "id": "prd",
                "name": "Product Requirements Document",
                "description": "제품 요구사항 문서 템플릿",
                "sections": ["개요", "목표", "사용자 스토리", "요구사항", "제약사항"],
                "keywords": [
                    "product",
                    "requirements",
                    "prd",
                    "제품",
                    "요구사항",
                    "사용자",
                ],
            },
            "trd": {
                "id": "trd",
                "name": "Technical Requirements Document",
                "description": "기술 요구사항 문서 템플릿",
                "sections": ["아키텍처", "기술스택", "구현방안", "성능요구사항"],
                "keywords": [
                    "technical",
                    "architecture",
                    "trd",
                    "기술",
                    "아키텍처",
                    "구현",
                ],
            },
            "adr": {
                "id": "adr",
                "name": "Architecture Decision Record",
                "description": "아키텍처 결정 기록 템플릿",
                "sections": ["상황", "결정", "결과", "고려사항"],
                "keywords": ["decision", "architecture", "adr", "결정", "선택", "판단"],
            },
            "sop": {
                "id": "sop",
                "name": "Standard Operating Procedure",
                "description": "표준 운영 절차 템플릿",
                "sections": ["목적", "절차", "주의사항", "체크리스트"],
                "keywords": ["procedure", "sop", "절차", "운영", "가이드", "매뉴얼"],
            },
            "api-doc": {
                "id": "api-doc",
                "name": "API Documentation",
                "description": "API 문서 템플릿",
                "sections": ["개요", "엔드포인트", "파라미터", "응답", "예제"],
                "keywords": ["api", "endpoint", "rest", "graphql", "인터페이스"],
            },
            "user-guide": {
                "id": "user-guide",
                "name": "User Guide",
                "description": "사용자 가이드 템플릿",
                "sections": ["시작하기", "기본 사용법", "고급 기능", "FAQ"],
                "keywords": ["guide", "manual", "사용법", "가이드", "매뉴얼", "도움말"],
            },
            "release-notes": {
                "id": "release-notes",
                "name": "Release Notes",
                "description": "릴리즈 노트 템플릿",
                "sections": ["새로운 기능", "개선사항", "버그 수정", "알려진 이슈"],
                "keywords": ["release", "changelog", "릴리즈", "변경사항", "업데이트"],
            },
            "troubleshooting": {
                "id": "troubleshooting",
                "name": "Troubleshooting Guide",
                "description": "문제 해결 가이드 템플릿",
                "sections": ["일반적인 문제", "해결 방법", "진단 도구", "연락처"],
                "keywords": [
                    "troubleshooting",
                    "problem",
                    "issue",
                    "문제",
                    "해결",
                    "오류",
                ],
            },
            "service-description": {
                "id": "service-description",
                "name": "Service Description",
                "description": "서비스 설명 템플릿",
                "sections": ["개요", "담당자", "버전", "의존성"],
                "keywords": ["service", "description", "서비스", "설명", "소개"],
            },
            "api-changelog": {
                "id": "api-changelog",
                "name": "API ChangeLog",
                "description": "API 변경 이력 템플릿",
                "sections": ["서비스", "버전", "변경사항"],
                "keywords": ["api", "changelog", "변경", "이력", "히스토리"],
            },
            "test-report": {
                "id": "test-report",
                "name": "Test Report",
                "description": "테스트 보고서 템플릿",
                "sections": ["요약", "성공률", "실패사례"],
                "keywords": ["test", "report", "qa", "테스트", "보고서", "검증"],
            },
        }

        logger.info("TemplateRecommender 초기화 완료")

    def recommend_templates(
        self,
        markdown_content: str,
        document_analysis: dict[str, Any] | None = None,
        max_recommendations: int = 3,
    ) -> dict[str, Any]:
        """
        템플릿 추천

        Args:
            markdown_content: 분석할 마크다운 내용
            document_analysis: 문서 분석 결과 (선택사항)
            max_recommendations: 최대 추천 개수

        Returns:
            템플릿 추천 결과
        """
        start_time = time.time()

        try:
            logger.info("템플릿 추천 시작")

            # 1단계: 키워드 기반 초기 필터링
            keyword_scores = self._calculate_keyword_scores(markdown_content)

            # 2단계: 문서 분석 결과 활용 (있는 경우)
            analysis_scores = {}
            if document_analysis:
                analysis_scores = self._calculate_analysis_scores(document_analysis)

            # 3단계: AI 기반 추천 (상위 후보들에 대해서만)
            top_candidates = self._get_top_candidates(
                keyword_scores, analysis_scores, max_recommendations * 2
            )

            ai_recommendations = {}
            if top_candidates:
                template_ids = [t["id"] for t in top_candidates]
                ai_recommendations = self.ai_client.recommend_template(
                    markdown_content, template_ids
                )

            # 4단계: 최종 점수 계산 및 순위 결정
            final_recommendations = self._calculate_final_scores(
                keyword_scores, analysis_scores, ai_recommendations, max_recommendations
            )

            # 5단계: 매핑 제안 생성
            mapping_suggestions = self._generate_mapping_suggestions(
                markdown_content, final_recommendations
            )

            processing_time = time.time() - start_time

            result = {
                "recommended_templates": final_recommendations,
                "template_mapping_suggestions": mapping_suggestions,
                "document_characteristics": self._extract_document_characteristics(
                    markdown_content, document_analysis
                ),
                "confidence_summary": self._generate_confidence_summary(
                    final_recommendations
                ),
                "recommendation_reasoning": self._generate_reasoning(
                    final_recommendations, keyword_scores, analysis_scores
                ),
                "processing_time": processing_time,
                "recommended_at": datetime.now().isoformat(),
            }

            logger.info(f"템플릿 추천 완료 ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"템플릿 추천 실패: {str(e)}")
            return {
                "recommended_templates": [],
                "error": str(e),
                "processing_time": time.time() - start_time,
                "recommended_at": datetime.now().isoformat(),
            }

    def _calculate_keyword_scores(self, content: str) -> dict[str, float]:
        """키워드 기반 점수 계산"""
        content_lower = content.lower()
        scores = {}

        for template_id, template_info in self.available_templates.items():
            score = 0.0
            keywords = template_info["keywords"]

            for keyword in keywords:
                # 키워드 출현 빈도 계산
                count = content_lower.count(keyword.lower())
                if count > 0:
                    # 로그 스케일 적용하여 과도한 가중치 방지
                    score += min(0.2, count * 0.05)

            scores[template_id] = min(1.0, score)

        return scores

    def _calculate_analysis_scores(self, analysis: dict[str, Any]) -> dict[str, float]:
        """문서 분석 결과 기반 점수 계산"""
        scores = {}

        # 문서 타입 직접 매칭
        detected_type = analysis.get("document_type", "").upper()
        confidence = analysis.get("confidence_score", 0.0)

        # 직접 매칭되는 템플릿에 높은 점수
        type_mapping = {
            "PRD": "prd",
            "TRD": "trd",
            "ADR": "adr",
            "SOP": "sop",
            "API_DOC": "api-doc",
            "USER_GUIDE": "user-guide",
            "RELEASE_NOTES": "release-notes",
            "TROUBLESHOOTING": "troubleshooting",
        }

        for template_id in self.available_templates.keys():
            scores[template_id] = 0.0

        if detected_type in type_mapping:
            matched_template = type_mapping[detected_type]
            if matched_template in scores:
                scores[matched_template] = confidence

        # 구조 분석 결과 활용
        structure = analysis.get("structure_analysis", {})

        # API 문서 특성 감지
        if structure.get("has_code_blocks", False) and any(
            keyword in analysis.get("key_entities", [])
            for keyword in ["endpoint", "api", "request", "response"]
        ):
            scores["api-doc"] = max(scores.get("api-doc", 0), 0.6)

        # 사용자 가이드 특성 감지
        if (
            "시작하기" in str(structure.get("main_sections", []))
            or "getting started" in str(structure.get("main_sections", [])).lower()
        ):
            scores["user-guide"] = max(scores.get("user-guide", 0), 0.6)

        return scores

    def _get_top_candidates(
        self,
        keyword_scores: dict[str, float],
        analysis_scores: dict[str, float],
        count: int,
    ) -> list[dict[str, Any]]:
        """상위 후보 템플릿 선별"""
        combined_scores = {}

        for template_id in self.available_templates.keys():
            keyword_score = keyword_scores.get(template_id, 0.0)
            analysis_score = analysis_scores.get(template_id, 0.0)

            # 가중 평균 (분석 결과에 더 높은 가중치)
            combined_score = keyword_score * 0.4 + analysis_score * 0.6
            combined_scores[template_id] = combined_score

        # 점수 순으로 정렬하여 상위 후보 반환
        sorted_templates = sorted(
            combined_scores.items(), key=lambda x: x[1], reverse=True
        )

        top_candidates = []
        for template_id, score in sorted_templates[:count]:
            if score > 0.1:  # 최소 임계값
                template_info = self.available_templates[template_id].copy()
                template_info["preliminary_score"] = score
                top_candidates.append(template_info)

        return top_candidates

    def _calculate_final_scores(
        self,
        keyword_scores: dict[str, float],
        analysis_scores: dict[str, float],
        ai_recommendations: dict[str, Any],
        max_count: int,
    ) -> list[dict[str, Any]]:
        """최종 점수 계산 및 추천 목록 생성"""
        final_scores = {}

        # AI 추천 점수 추출
        ai_scores = {}
        ai_recommended = ai_recommendations.get("recommended_templates", [])
        for rec in ai_recommended:
            template_id = rec.get("template_id", "")
            if template_id in self.available_templates:
                ai_scores[template_id] = rec.get("confidence_score", 0.0)

        # 최종 점수 계산 (가중 평균)
        for template_id in self.available_templates.keys():
            keyword_score = keyword_scores.get(template_id, 0.0)
            analysis_score = analysis_scores.get(template_id, 0.0)
            ai_score = ai_scores.get(template_id, 0.0)

            # 가중치: 키워드 20%, 분석 40%, AI 40%
            final_score = keyword_score * 0.2 + analysis_score * 0.4 + ai_score * 0.4

            final_scores[template_id] = final_score

        # 상위 템플릿 선별
        sorted_final = sorted(final_scores.items(), key=lambda x: x[1], reverse=True)

        recommendations = []
        for template_id, final_score in sorted_final[:max_count]:
            if final_score > 0.2:  # 최종 임계값
                template_info = self.available_templates[template_id].copy()

                # AI 추천 이유 추가
                ai_reason = ""
                for rec in ai_recommended:
                    if rec.get("template_id") == template_id:
                        ai_reason = rec.get("reason", "")
                        break

                recommendation = {
                    "template_id": template_id,
                    "name": template_info["name"],
                    "description": template_info["description"],
                    "confidence_score": final_score,
                    "reason": ai_reason
                    or self._generate_default_reason(
                        template_id, keyword_scores, analysis_scores
                    ),
                    "sections": template_info["sections"],
                }

                recommendations.append(recommendation)

        return recommendations

    def _generate_mapping_suggestions(
        self, content: str, recommendations: list[dict[str, Any]]
    ) -> dict[str, dict[str, str]]:
        """템플릿 매핑 제안 생성"""
        mapping_suggestions = {}

        # 문서의 주요 섹션 추출
        content_sections = self._extract_content_sections(content)

        for rec in recommendations:
            template_id = rec["template_id"]
            template_sections = rec["sections"]

            # 섹션 매핑 제안
            section_mapping = {}
            for template_section in template_sections:
                best_match = self._find_best_section_match(
                    template_section, content_sections
                )
                if best_match:
                    section_mapping[template_section] = best_match

            mapping_suggestions[template_id] = section_mapping

        return mapping_suggestions

    def _extract_content_sections(self, content: str) -> list[str]:
        """내용에서 섹션 제목 추출"""
        import re

        sections = []
        lines = content.split("\n")

        for line in lines:
            # 헤더 라인 감지
            match = re.match(r"^#+\s+(.+)", line.strip())
            if match:
                section_title = match.group(1).strip()
                sections.append(section_title)

        return sections

    def _find_best_section_match(
        self, template_section: str, content_sections: list[str]
    ) -> str | None:
        """가장 유사한 섹션 찾기"""
        if not content_sections:
            return None

        template_lower = template_section.lower()
        best_match = None
        best_score = 0.0

        for content_section in content_sections:
            content_lower = content_section.lower()

            # 정확한 매칭
            if template_lower == content_lower:
                return content_section

            # 부분 매칭
            if template_lower in content_lower or content_lower in template_lower:
                score = 0.8
            else:
                # 키워드 매칭
                template_words = set(template_lower.split())
                content_words = set(content_lower.split())

                if template_words and content_words:
                    intersection = template_words.intersection(content_words)
                    score = len(intersection) / len(template_words.union(content_words))
                else:
                    score = 0.0

            if score > best_score and score > 0.3:
                best_score = score
                best_match = content_section

        return best_match

    def _extract_document_characteristics(
        self, content: str, analysis: dict[str, Any] | None
    ) -> list[str]:
        """문서 특성 추출"""
        characteristics = []

        # 분석 결과에서 추출
        if analysis:
            structure = analysis.get("structure_analysis", {})

            if structure.get("has_headers"):
                characteristics.append("구조화된 문서")
            if structure.get("has_tables"):
                characteristics.append("표 포함")
            if structure.get("has_code_blocks"):
                characteristics.append("코드 블록 포함")
            if structure.get("has_lists"):
                characteristics.append("목록 구조")

        # 내용 분석
        if "api" in content.lower() or "endpoint" in content.lower():
            characteristics.append("API 관련")

        if any(
            word in content.lower() for word in ["사용자", "user", "guide", "manual"]
        ):
            characteristics.append("사용자 대상")

        if any(word in content.lower() for word in ["요구사항", "requirement", "spec"]):
            characteristics.append("요구사항 문서")

        return list(set(characteristics))  # 중복 제거

    def _generate_confidence_summary(
        self, recommendations: list[dict[str, Any]]
    ) -> str:
        """신뢰도 요약 생성"""
        if not recommendations:
            return "적합한 템플릿을 찾을 수 없습니다."

        top_recommendation = recommendations[0]
        confidence = top_recommendation["confidence_score"]

        if confidence >= 0.8:
            return f"{top_recommendation['name']} 템플릿을 강력히 추천합니다."
        elif confidence >= 0.6:
            return f"{top_recommendation['name']} 템플릿을 추천합니다."
        elif confidence >= 0.4:
            return f"{top_recommendation['name']} 템플릿을 고려해보세요."
        else:
            return "여러 템플릿을 검토해보시기 바랍니다."

    def _generate_reasoning(
        self,
        recommendations: list[dict[str, Any]],
        keyword_scores: dict[str, float],
        analysis_scores: dict[str, float],
    ) -> str:
        """추천 근거 생성"""
        if not recommendations:
            return "추천할 수 있는 템플릿이 없습니다."

        top_rec = recommendations[0]
        template_id = top_rec["template_id"]

        reasoning_parts = []

        keyword_score = keyword_scores.get(template_id, 0.0)
        analysis_score = analysis_scores.get(template_id, 0.0)

        if keyword_score > 0.3:
            reasoning_parts.append("키워드 분석 결과와 일치")

        if analysis_score > 0.3:
            reasoning_parts.append("문서 구조 분석 결과와 일치")

        if not reasoning_parts:
            reasoning_parts.append("종합적인 분석 결과")

        return f"{top_rec['name']} 템플릿 추천 근거: {', '.join(reasoning_parts)}"

    def _generate_default_reason(
        self,
        template_id: str,
        keyword_scores: dict[str, float],
        analysis_scores: dict[str, float],
    ) -> str:
        """기본 추천 이유 생성"""
        reasons = []

        if keyword_scores.get(template_id, 0) > 0.3:
            reasons.append("관련 키워드가 포함되어 있음")

        if analysis_scores.get(template_id, 0) > 0.3:
            reasons.append("문서 구조가 템플릿과 유사함")

        if not reasons:
            reasons.append("문서 내용과 전반적으로 일치")

        return "; ".join(reasons)

    def get_available_templates(self) -> list[dict[str, Any]]:
        """사용 가능한 템플릿 목록 반환"""
        return [
            {
                "id": template_id,
                "name": info["name"],
                "description": info["description"],
                "sections": info["sections"],
            }
            for template_id, info in self.available_templates.items()
        ]

    def health_check(self) -> dict[str, Any]:
        """템플릿 추천기 상태 확인 (외부 모델 호출 금지)"""
        try:
            ai_status = self.ai_client.health_check()
            status = (
                "healthy" if ai_status.get("client_initialized") else "unconfigured"
            )
            return {
                "status": status,
                "ai_client_status": ai_status,
                "available_templates": len(self.available_templates),
                "message": "Template recommender health (no external calls)",
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "error": str(e),
                "message": "Template recommender is not operational",
            }
