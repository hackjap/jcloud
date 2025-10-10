"""
마크다운 품질 향상 모듈

AI를 활용하여 마크다운 문서의 구조와 품질을 개선합니다.
"""

import logging
import re
import time
from datetime import datetime
from typing import Any

from app.utils.ai_client import AIProvider, get_ai_client

logger = logging.getLogger(__name__)


class MarkdownEnhancer:
    """AI 기반 마크다운 품질 향상기"""

    def __init__(self, ai_provider: AIProvider = AIProvider.OPENAI):
        """
        마크다운 향상기 초기화

        Args:
            ai_provider: 사용할 AI 프로바이더
        """
        self.ai_client = get_ai_client(ai_provider)
        logger.info("MarkdownEnhancer 초기화 완료")

    def enhance_markdown(
        self,
        markdown_content: str,
        enhancement_options: dict[str, bool] | None = None,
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
                "fix_formatting": True,
                "enhance_readability": True,
            }

        try:
            logger.info("마크다운 품질 향상 시작")

            # 1단계: 기본 정제 (규칙 기반)
            cleaned_markdown = self._apply_basic_cleanup(
                markdown_content, enhancement_options
            )

            # 2단계: AI 기반 향상
            ai_enhanced = {}
            if any(enhancement_options.values()):
                ai_enhanced = self.ai_client.enhance_markdown_quality(
                    cleaned_markdown, enhancement_options
                )

            # 3단계: 후처리 및 검증
            final_markdown = ai_enhanced.get("enhanced_markdown", cleaned_markdown)
            final_markdown = self._apply_post_processing(final_markdown)

            # 품질 점수 계산
            quality_score = self._calculate_quality_score(
                markdown_content, final_markdown
            )

            # 적용된 개선사항 취합
            applied_enhancements = self._get_applied_enhancements(
                markdown_content, final_markdown, enhancement_options
            )
            applied_enhancements.extend(ai_enhanced.get("applied_enhancements", []))

            processing_time = time.time() - start_time

            result = {
                "enhanced_markdown": final_markdown,
                "original_length": len(markdown_content),
                "enhanced_length": len(final_markdown),
                "applied_enhancements": applied_enhancements,
                "quality_score": quality_score,
                "ai_quality_score": ai_enhanced.get("quality_score", 0.0),
                "improvement_summary": self._generate_improvement_summary(
                    applied_enhancements, quality_score
                ),
                "enhancement_options": enhancement_options,
                "processing_time": processing_time,
                "enhanced_at": datetime.now().isoformat(),
            }

            logger.info(f"마크다운 품질 향상 완료 ({processing_time:.2f}초)")
            return result

        except Exception as e:
            logger.error(f"마크다운 품질 향상 실패: {str(e)}")
            return {
                "enhanced_markdown": markdown_content,  # 원본 반환
                "error": str(e),
                "applied_enhancements": [],
                "quality_score": 0.0,
                "processing_time": time.time() - start_time,
                "enhanced_at": datetime.now().isoformat(),
            }

    def _apply_basic_cleanup(self, content: str, options: dict[str, bool]) -> str:
        """기본 정제 작업 (규칙 기반)"""
        result = content

        if options.get("remove_noise", False):
            result = self._remove_noise(result)

        if options.get("normalize_headers", False):
            result = self._normalize_headers(result)

        if options.get("clean_tables", False):
            result = self._clean_tables(result)

        if options.get("fix_formatting", False):
            result = self._fix_basic_formatting(result)

        return result

    def _remove_noise(self, content: str) -> str:
        """노이즈 제거"""
        lines = content.split("\n")
        cleaned_lines = []

        for line in lines:
            # 과도한 공백 제거
            line = re.sub(r"\s+", " ", line)

            # 의미없는 구분선 제거 (단순 반복 문자)
            if re.match(r"^[-=_*]{5,}$", line.strip()):
                continue

            # HTML 태그 제거 (마크다운에서 불필요한 것들)
            line = re.sub(r"</?(?:span|div|p)[^>]*>", "", line)

            # 과도한 특수문자 정리
            line = re.sub(r"[!@#$%^&*()]{3,}", "", line)

            cleaned_lines.append(line)

        # 연속된 빈 줄을 2개까지로 제한
        result = "\n".join(cleaned_lines)
        result = re.sub(r"\n{3,}", "\n\n", result)

        return result

    def _normalize_headers(self, content: str) -> str:
        """헤더 구조 정규화"""
        lines = content.split("\n")
        normalized_lines = []
        header_levels = []

        # 1차: 헤더 레벨 수집
        for line in lines:
            match = re.match(r"^(#{1,6})\s+(.+)", line.strip())
            if match:
                level = len(match.group(1))
                header_levels.append(level)

        # 헤더 레벨 재조정 (1부터 시작하도록)
        if header_levels:
            min_level = min(header_levels)
            level_mapping = {}
            current_mapped_level = 1

            for level in sorted(set(header_levels)):
                level_mapping[level] = current_mapped_level
                current_mapped_level += 1

        # 2차: 헤더 정규화 적용
        for line in lines:
            match = re.match(r"^(#{1,6})\s+(.+)", line.strip())
            if match and header_levels:
                original_level = len(match.group(1))
                new_level = level_mapping.get(original_level, original_level)
                title = match.group(2).strip()

                # 헤더 전후에 빈 줄 추가
                if normalized_lines and normalized_lines[-1].strip():
                    normalized_lines.append("")

                normalized_lines.append("#" * new_level + " " + title)
                normalized_lines.append("")
            else:
                normalized_lines.append(line)

        return "\n".join(normalized_lines)

    def _clean_tables(self, content: str) -> str:
        """표 정리"""
        lines = content.split("\n")
        cleaned_lines = []
        in_table = False
        table_lines = []

        for line in lines:
            # 표 시작/끝 감지
            if "|" in line and line.strip():
                if not in_table:
                    in_table = True
                    table_lines = []
                table_lines.append(line)
            else:
                if in_table:
                    # 표 종료, 정리된 표 추가
                    cleaned_table = self._format_table(table_lines)
                    cleaned_lines.extend(cleaned_table)
                    cleaned_lines.append("")  # 표 후 빈 줄
                    in_table = False
                    table_lines = []

                cleaned_lines.append(line)

        # 마지막에 표가 있었다면 처리
        if in_table and table_lines:
            cleaned_table = self._format_table(table_lines)
            cleaned_lines.extend(cleaned_table)

        return "\n".join(cleaned_lines)

    def _format_table(self, table_lines: list[str]) -> list[str]:
        """표 형식 정리"""
        if not table_lines:
            return []

        # 각 줄을 파이프로 분리
        rows = []
        for line in table_lines:
            cells = [cell.strip() for cell in line.split("|")]
            # 빈 셀들 제거 (앞뒤)
            while cells and not cells[0]:
                cells.pop(0)
            while cells and not cells[-1]:
                cells.pop()
            if cells:
                rows.append(cells)

        if not rows:
            return []

        # 컬럼 수 통일 (최대 컬럼 수에 맞춤)
        max_cols = max(len(row) for row in rows)
        for row in rows:
            while len(row) < max_cols:
                row.append("")

        # 각 컬럼의 최대 너비 계산
        col_widths = [0] * max_cols
        for row in rows:
            for i, cell in enumerate(row):
                col_widths[i] = max(col_widths[i], len(cell))

        # 최소 너비 보장
        col_widths = [max(3, width) for width in col_widths]

        # 표 재구성
        formatted_lines = []
        for i, row in enumerate(rows):
            # 셀 정렬
            aligned_cells = []
            for j, cell in enumerate(row):
                aligned_cells.append(cell.ljust(col_widths[j]))

            formatted_line = "| " + " | ".join(aligned_cells) + " |"
            formatted_lines.append(formatted_line)

            # 헤더 분리선 추가 (첫 번째 줄 이후)
            if i == 0 and len(rows) > 1:
                separator_cells = ["-" * width for width in col_widths]
                separator_line = "| " + " | ".join(separator_cells) + " |"
                formatted_lines.append(separator_line)

        return formatted_lines

    def _fix_basic_formatting(self, content: str) -> str:
        """기본 포맷팅 수정"""
        # 목록 앞의 공백 정리
        content = re.sub(r"\n\s*([*+-])", r"\n\1", content)

        # 코드 블록 정리
        content = re.sub(r"```\s*\n", "```\n", content)
        content = re.sub(r"\n\s*```", "\n```", content)

        # 링크 형식 정리
        content = re.sub(
            r"\[\s*([^\]]+)\s*\]\s*\(\s*([^)]+)\s*\)", r"[\1](\2)", content
        )

        # 강조 표시 정리
        content = re.sub(r"\*\s+([^*]+)\s+\*", r"*\1*", content)
        content = re.sub(r"\*\*\s+([^*]+)\s+\*\*", r"**\1**", content)

        return content

    def _apply_post_processing(self, content: str) -> str:
        """후처리"""
        # 최종 공백 정리
        lines = content.split("\n")
        processed_lines = []

        for line in lines:
            # 줄 끝 공백 제거
            line = line.rstrip()
            processed_lines.append(line)

        # 파일 끝의 과도한 빈 줄 제거
        while processed_lines and not processed_lines[-1]:
            processed_lines.pop()

        # 파일 끝에 빈 줄 하나 추가
        if processed_lines:
            processed_lines.append("")

        return "\n".join(processed_lines)

    def _calculate_quality_score(self, original: str, enhanced: str) -> float:
        """품질 점수 계산"""
        score = 0.0

        # 구조 개선 평가
        original_headers = len(re.findall(r"^#+\s", original, re.MULTILINE))
        enhanced_headers = len(re.findall(r"^#+\s", enhanced, re.MULTILINE))

        if enhanced_headers >= original_headers:
            score += 0.2

        # 표 품질 평가
        original_tables = original.count("|")
        enhanced_tables = enhanced.count("|")

        if enhanced_tables >= original_tables:
            score += 0.2

        # 가독성 평가 (빈 줄 비율)
        original_lines = original.split("\n")
        enhanced_lines = enhanced.split("\n")

        enhanced_empty_ratio = (
            len([l for l in enhanced_lines if not l.strip()]) / len(enhanced_lines)
            if enhanced_lines
            else 0
        )
        if 0.1 <= enhanced_empty_ratio <= 0.3:
            score += 0.2

        # 길이 적절성 (너무 많이 줄어들지 않았는지)
        length_ratio = len(enhanced) / len(original) if original else 1
        if 0.8 <= length_ratio <= 1.2:
            score += 0.2

        # 코드 블록 보존
        original_code_blocks = original.count("```")
        enhanced_code_blocks = enhanced.count("```")

        if enhanced_code_blocks >= original_code_blocks * 0.8:
            score += 0.2

        return min(1.0, score)

    def _get_applied_enhancements(
        self, original: str, enhanced: str, options: dict[str, bool]
    ) -> list[str]:
        """적용된 개선사항 목록 생성"""
        enhancements = []

        if options.get("normalize_headers", False):
            original_headers = len(re.findall(r"^#+\s", original, re.MULTILINE))
            enhanced_headers = len(re.findall(r"^#+\s", enhanced, re.MULTILINE))
            if enhanced_headers != original_headers:
                enhancements.append("헤더 구조 정규화")

        if options.get("clean_tables", False):
            if "|" in original:
                enhancements.append("표 형식 정리")

        if options.get("remove_noise", False):
            if len(enhanced) < len(original):
                enhancements.append("불필요한 내용 제거")

        if options.get("fix_formatting", False):
            enhancements.append("기본 포맷팅 수정")

        return enhancements

    def _generate_improvement_summary(
        self, enhancements: list[str], quality_score: float
    ) -> str:
        """개선 요약 생성"""
        if not enhancements:
            return "개선이 적용되지 않았습니다."

        summary_parts = []

        summary_parts.append(f"{len(enhancements)}개의 개선사항이 적용되었습니다.")

        if enhancements:
            summary_parts.append(f"주요 개선: {', '.join(enhancements[:3])}")

        if quality_score >= 0.8:
            summary_parts.append("품질이 크게 향상되었습니다.")
        elif quality_score >= 0.6:
            summary_parts.append("품질이 향상되었습니다.")
        else:
            summary_parts.append("일부 개선이 이루어졌습니다.")

        return " ".join(summary_parts)

    def health_check(self) -> dict[str, Any]:
        """마크다운 향상기 상태 확인 (외부 모델 호출 금지)"""
        try:
            ai_status = self.ai_client.health_check()
            status = (
                "healthy" if ai_status.get("client_initialized") else "unconfigured"
            )
            return {
                "status": status,
                "ai_client_status": ai_status,
                "message": "Markdown enhancer health (no external calls)",
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "error": str(e),
                "message": "Markdown enhancer is not operational",
            }
