"""
OCR 텍스트 후처리 및 마크다운 구조화 유틸리티
"""

import logging
import re
from typing import Any

logger = logging.getLogger(__name__)


class OCRTextProcessor:
    """OCR 추출 텍스트를 구조화된 마크다운으로 변환하는 프로세서"""

    def __init__(self) -> None:
        # 헤더로 인식할 수 있는 패턴들
        self.header_patterns = [
            # 번호가 있는 헤더 (1. 제목, 1) 제목, 가. 제목, 등)
            r"^(\d+\.\s+.+)$",
            r"^(\d+\)\s+.+)$",
            r"^([가-힣]\.\s+.+)$",
            r"^([A-Za-z]\.\s+.+)$",
            # 로마 숫자 헤더
            r"^([IVX]+\.\s+.+)$",
            r"^([ivx]+\.\s+.+)$",
            # 특수 문자로 구분된 헤더
            r"^([■□▶▷●○◎◉◆◇▲△▼▽]\s*.+)$",
            r"^([-*+]\s*.+)$",
            # 대문자로만 이루어진 줄 (제목일 가능성)
            r"^([A-Z\s]{3,})$",
            # 한글 대제목 패턴 (예: "시작하는 이야기")
            r"^([가-힣\s]{2,20})$",
            # 번호와 한글이 결합된 패턴
            r"^(\d+\s*[가-힣]{2,})$",
            # 괄호로 둘러싸인 제목
            r"^(\([^)]+\))$",
            r"^(\[[^\]]+\])$",
        ]

        # 본문에서 제외할 패턴
        self.exclude_patterns = [
            r"^\s*$",  # 빈 줄
            r"^\s*\d+\s*$",  # 페이지 번호만 있는 줄
            r"^\s*[-=_]{3,}\s*$",  # 구분선
            r"^\s*[.,;:!?]\s*$",  # 구두점만 있는 줄
        ]

    def process_ocr_text(self, raw_text: str, filename: str = "") -> str:
        """
        OCR로 추출된 원시 텍스트를 구조화된 마크다운으로 변환

        Args:
            raw_text: OCR로 추출된 원시 텍스트
            filename: 원본 파일명 (제목 생성용)

        Returns:
            구조화된 마크다운 텍스트
        """
        if not raw_text or not raw_text.strip():
            return f"# {self._get_title_from_filename(filename)}\n\n텍스트를 추출하지 못했습니다."

        # 1. 텍스트 전처리
        cleaned_text = self._preprocess_text(raw_text)

        # 2. 줄 단위로 분석
        lines = cleaned_text.split("\n")
        structured_lines = self._analyze_lines(lines)

        # 3. 헤더 구조 생성
        markdown_lines = self._build_markdown_structure(structured_lines, filename)

        # 4. 후처리
        result = self._postprocess_markdown("\n".join(markdown_lines))

        logger.info(
            f"OCR 텍스트 구조화 완료: {len(lines)} 줄 → {len(markdown_lines)} 줄"
        )
        return result

    def _preprocess_text(self, text: str) -> str:
        """텍스트 전처리"""
        # 연속된 공백 정리
        text = re.sub(r"[ \t]+", " ", text)

        # 연속된 줄바꿈 정리 (3개 이상을 2개로)
        text = re.sub(r"\n{3,}", "\n\n", text)

        # 앞뒤 공백 제거
        text = text.strip()

        return text

    def _analyze_lines(self, lines: list[str]) -> list[dict[str, Any]]:
        """각 줄을 분석하여 유형을 결정"""
        structured_lines = []

        for i, line in enumerate(lines):
            line = line.strip()

            # 빈 줄이나 제외 패턴 확인
            if self._should_exclude_line(line):
                continue

            line_info = {
                "text": line,
                "type": "content",
                "level": 0,
                "is_header": False,
                "confidence": 0.0,
            }

            # 헤더 패턴 확인
            header_info = self._detect_header(line, i, lines)
            if header_info:
                line_info.update(header_info)

            structured_lines.append(line_info)

        return structured_lines

    def _detect_header(
        self, line: str, line_index: int, all_lines: list[str]
    ) -> dict[str, Any] | None:
        """헤더 감지 및 레벨 결정"""
        confidence = 0.0
        level = 0

        # 1. 패턴 매칭으로 헤더 감지
        for pattern in self.header_patterns:
            if re.match(pattern, line, re.IGNORECASE):
                confidence += 0.3

                # 번호 패턴에 따른 레벨 결정
                if re.match(r"^\d+\.\s+", line):
                    level = 2  # ## 레벨
                elif re.match(r"^\d+\)\s+", line):
                    level = 3  # ### 레벨
                elif re.match(r"^[가-힣]\.\s+", line):
                    level = 3  # ### 레벨
                elif re.match(r"^[■□▶▷●○]\s*", line):
                    level = 3  # ### 레벨
                else:
                    level = 2  # ## 레벨
                break

        # 2. 텍스트 특성으로 헤더 감지
        # 짧은 줄 (제목일 가능성)
        if 3 <= len(line) <= 50:
            confidence += 0.2
            if level == 0:
                level = 2

        # 한글만으로 이루어진 짧은 줄 (한글 제목)
        if re.match(r"^[가-힣\s]{2,30}$", line):
            confidence += 0.3
            if level == 0:
                level = 2

        # 너무 긴 줄은 헤더가 아닐 가능성이 높음
        if len(line) > 100:
            confidence -= 0.3

        # 대문자 비율이 높은 경우
        if len(line) > 0:
            upper_ratio = sum(1 for c in line if c.isupper()) / len(line)
            if upper_ratio > 0.5:
                confidence += 0.2
                if level == 0:
                    level = 2

        # 3. 컨텍스트 분석
        # 앞뒤로 빈 줄이 있는 경우
        prev_empty = line_index == 0 or (
            line_index > 0 and not all_lines[line_index - 1].strip()
        )
        next_empty = line_index == len(all_lines) - 1 or (
            line_index < len(all_lines) - 1 and not all_lines[line_index + 1].strip()
        )

        if prev_empty and next_empty:
            confidence += 0.3
        elif prev_empty or next_empty:
            confidence += 0.1

        # 4. 첫 번째 의미있는 줄은 대제목으로
        if line_index <= 2 and len(line) > 5:
            confidence += 0.4
            level = 1  # # 레벨

        # 헤더로 판단하는 임계값
        if confidence >= 0.4:
            return {
                "type": "header",
                "level": level,
                "is_header": True,
                "confidence": confidence,
            }

        return None

    def _should_exclude_line(self, line: str) -> bool:
        """줄을 제외해야 하는지 확인"""
        for pattern in self.exclude_patterns:
            if re.match(pattern, line):
                return True
        return False

    def _build_markdown_structure(
        self, structured_lines: list[dict[str, Any]], filename: str
    ) -> list[str]:
        """구조화된 줄 정보를 바탕으로 마크다운 생성"""
        markdown_lines = []

        # 첫 번째 헤더가 있는지 확인
        first_header_idx = None
        for i, line_info in enumerate(structured_lines):
            if line_info["is_header"]:
                first_header_idx = i
                break

        # 첫 번째 헤더가 첫 번째 줄이 아니거나 없으면 파일명으로 대제목 추가
        if first_header_idx != 0:
            title = self._get_title_from_filename(filename)
            markdown_lines.extend(["# " + title, ""])

        prev_was_header = False

        for i, line_info in enumerate(structured_lines):
            text = line_info["text"]

            if line_info["is_header"]:
                level = line_info["level"]

                # 첫 번째 헤더가 첫 번째 줄이면 레벨 1로 설정
                if i == 0 and first_header_idx == 0:
                    level = 1

                # 헤더 전에 빈 줄 추가 (첫 번째 헤더가 아닌 경우)
                if markdown_lines and not prev_was_header:
                    markdown_lines.append("")

                # 헤더 추가
                prefix = "#" * level + " "
                # 기존 마크다운 기호 제거
                clean_text = re.sub(r"^[#\s]*", "", text)
                clean_text = re.sub(r"^[■□▶▷●○◎◉◆◇▲△▼▽\-\*\+]\s*", "", clean_text)
                clean_text = re.sub(r"^\d+\.\s*", "", clean_text)
                clean_text = re.sub(r"^\d+\)\s*", "", clean_text)
                clean_text = re.sub(r"^[가-힣]\.\s*", "", clean_text)
                clean_text = clean_text.strip()

                if clean_text:
                    markdown_lines.append(prefix + clean_text)
                    markdown_lines.append("")  # 헤더 후 빈 줄

                prev_was_header = True
            else:
                # 일반 내용
                if text.strip():
                    markdown_lines.append(text)
                prev_was_header = False

        return markdown_lines

    def _get_title_from_filename(self, filename: str) -> str:
        """파일명에서 제목 추출"""
        if not filename:
            return "문서"

        # 확장자 제거
        import os

        name_without_ext = os.path.splitext(filename)[0]

        # 밑줄을 공백으로 변경하되, 원본 유지를 위해 조건부 처리
        if "_" in name_without_ext:
            title = re.sub(r"_+", " ", name_without_ext)
        else:
            title = name_without_ext

        # 하이픈과 점은 공백으로 변경
        title = re.sub(r"[\-\.]+", " ", title)
        title = title.strip()

        return title if title else "문서"

    def _postprocess_markdown(self, markdown: str) -> str:
        """마크다운 후처리"""
        # 연속된 빈 줄 정리
        markdown = re.sub(r"\n{3,}", "\n\n", markdown)

        # 헤더 레벨 정규화 (기존 MarkdownEnhancer 로직 활용)
        markdown = self._normalize_header_levels(markdown)

        # 앞뒤 공백 정리
        markdown = markdown.strip()

        return markdown

    def _normalize_header_levels(self, content: str) -> str:
        """헤더 레벨 정규화 (1부터 연속되도록)"""
        lines = content.split("\n")
        header_levels = []

        # 1차: 현재 헤더 레벨 수집
        for line in lines:
            match = re.match(r"^(#{1,6})\s+(.+)", line.strip())
            if match:
                level = len(match.group(1))
                header_levels.append(level)

        if not header_levels:
            return content

        # 레벨 매핑 생성 (1부터 연속되도록)
        unique_levels = sorted(set(header_levels))
        level_mapping = {level: i + 1 for i, level in enumerate(unique_levels)}

        # 2차: 헤더 레벨 정규화 적용
        normalized_lines = []
        for line in lines:
            match = re.match(r"^(#{1,6})\s+(.+)", line.strip())
            if match:
                original_level = len(match.group(1))
                new_level = level_mapping.get(original_level, original_level)
                title = match.group(2).strip()
                normalized_lines.append("#" * new_level + " " + title)
            else:
                normalized_lines.append(line)

        return "\n".join(normalized_lines)
