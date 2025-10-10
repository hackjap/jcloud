import os
import re
from pathlib import Path
from typing import Any

from .models import ChangeItem, ChangelogVersion, ChangeSection, ChangeType, Channel


class ChangelogParser:
    """Markdown changelog 파일을 파싱하여 구조화된 데이터로 변환"""

    def __init__(self, changelog_path: str = None):
        """
        Args:
            changelog_path: changelog.md 파일 경로 (기본값: 프로젝트 루트의 CHANGELOG.md)
        """
        self._env_forced = False
        if changelog_path is None:
            # 1) 환경 변수 우선
            env_path = os.getenv("CHANGELOG_PATH") or os.getenv(
                "CONTEXT_HUB_CHANGELOG_PATH"
            )
            if env_path:
                self.changelog_path = Path(env_path)
                self._env_forced = True
            else:
                # 2) 현재 작업 디렉터리 우선 탐색
                cwd = Path.cwd()
                found = None
                for filename in ["CHANGELOG.md", "changelog.md", "CHANGELOG.MD"]:
                    p = cwd / filename
                    if p.exists():
                        found = p
                        break
                if found is not None:
                    self.changelog_path = found
                else:
                    # 3) (개발 환경) 프로젝트 루트 추정 경로 탐색
                    project_root = Path(
                        __file__
                    ).parent.parent.parent.parent.parent.parent.parent
                    for filename in ["CHANGELOG.md", "changelog.md", "CHANGELOG.MD"]:
                        potential_path = project_root / filename
                        if potential_path.exists():
                            self.changelog_path = potential_path
                            break
                    else:
                        # 4) 마지막 수단: CWD 기준 기본 경로 지정 (샘플 생성은 parse 시 권한 확인)
                        self.changelog_path = cwd / "CHANGELOG.md"
        else:
            self.changelog_path = Path(changelog_path)

    def _create_sample_changelog(self):
        """샘플 changelog.md 파일 생성"""
        sample_content = """# Changelog

All notable changes to Context Hub will be documented in this file.

## [v2.1.0] - 2024-08-12

### Summary
Improved Agent tools, steerability, and usage visibility

### Added
- More Agent steerability (#123)
- Usage and pricing visibility (#125)
- Separate models per Agent (#126)

### Changed
- Improved Agent tools (#124)

### Fixed
- Fixed memory leak in long-running sessions (#120)

## [v2.0.3] - 2024-08-05

### Summary
Bug fixes and performance improvements

### Fixed
- Fixed memory leak in long-running sessions (#120)
- Better error handling for network timeouts (#121)

## [v2.1.0-beta.1] - 2024-07-28

### Summary
Beta release with experimental features

### Added
- Experimental real-time collaboration (#118)

### Changed
- Updated UI component library to shadcn/ui (#119)
"""
        with open(self.changelog_path, "w", encoding="utf-8") as f:
            f.write(sample_content)

    def _parse_change_type(self, type_str: str) -> ChangeType:
        """변경 타입 문자열을 ChangeType enum으로 변환"""
        type_mapping = {
            "added": ChangeType.ADDED,
            "changed": ChangeType.CHANGED,
            "fixed": ChangeType.FIXED,
            "removed": ChangeType.REMOVED,
            "security": ChangeType.SECURITY,
            "deprecated": ChangeType.DEPRECATED,
            "breaking": ChangeType.BREAKING,
            "improved": ChangeType.IMPROVED,
            "misc": ChangeType.MISC,
        }
        return type_mapping.get(type_str.lower(), ChangeType.MISC)

    def _parse_channel_from_version(self, version: str) -> Channel:
        """버전 문자열에서 채널 정보 추출"""
        version_lower = version.lower()
        if "alpha" in version_lower:
            return Channel.ALPHA
        elif "beta" in version_lower:
            return Channel.BETA
        elif "rc" in version_lower:
            return Channel.RC
        else:
            return Channel.STABLE

    def _extract_issue_number(self, text: str) -> str | None:
        """텍스트에서 이슈 번호 추출 (예: #123)"""
        match = re.search(r"#(\d+)", text)
        return f"#{match.group(1)}" if match else None

    def parse(self) -> list[ChangelogVersion]:
        """Changelog 파일을 파싱하여 ChangelogVersion 리스트 반환"""

        if not self.changelog_path.exists():
            # 환경변수로 명시된 경로가 없으면 샘플 생성하지 않고 빈 목록 처리
            if self._env_forced:
                return
            # 생성 가능한 경우에만 샘플 생성
            try:
                self.changelog_path.parent.mkdir(parents=True, exist_ok=True)
                if os.access(self.changelog_path.parent, os.W_OK):
                    self._create_sample_changelog()
            except Exception:
                pass

        with open(self.changelog_path, encoding="utf-8") as f:
            content = f.read()

        versions = []
        current_version = None
        current_section = None
        current_section_title = None
        current_section_items = []
        current_section_raw_content = []  # 섹션의 원본 마크다운 콘텐츠 수집
        current_section_level = 4  # 현재 섹션 레벨

        # 계층적 섹션 관리
        current_group_section = None  # ### 레벨 그룹 섹션
        current_group_title = None
        current_group_raw_content = []
        all_sections = []

        lines = content.split("\n")
        inside_code_block = False

        for line in lines:
            raw_line = line
            line = line.strip()

            # 코드 펜스 토글 (```)
            if line.startswith("```"):
                inside_code_block = not inside_code_block
                # 코드펜스 라인은 그대로 보존
                if current_version:
                    if current_section and current_section_title:
                        current_section_raw_content.append(raw_line)
                    elif current_group_section:
                        current_group_raw_content.append(raw_line)
                    else:
                        # 섹션 외부면 임시 섹션 생성 후 코드펜스 추가
                        if not current_section_title:
                            current_section_title = "Notes"
                            current_section = "misc"
                            current_section_items = []
                            current_section_raw_content = []
                            current_section_level = 4
                        current_section_raw_content.append(raw_line)
                continue

            # 코드블록 내부는 원본 라인을 그대로 누적하고 다른 파싱을 건너뜀
            if inside_code_block and current_version:
                if current_section and current_section_title:
                    current_section_raw_content.append(raw_line)
                elif current_group_section:
                    current_group_raw_content.append(raw_line)
                else:
                    # 섹션 외부 콘텐츠를 위한 임시 섹션 생성
                    if not current_section_title:
                        current_section_title = "Notes"
                        current_section = "misc"
                        current_section_items = []
                        current_section_raw_content = []
                        current_section_level = 4
                    current_section_raw_content.append(raw_line)
                continue

            # 버전 헤더 파싱 - 다양한 형식 지원
            # 형식 1: ## [v2.1.0] - 2024-08-12
            # 형식 2: ## 1.4 — 2025-08-06
            # 형식 3: ## v0.0.1
            # 일반 섹션: ## Enterprise-specific Features (버전이 아닌 섹션)

            version_match = re.match(
                r"^##\s+(?:\[([^\]]+)\]|(\S+))\s*[-—]?\s*(.*)$", line
            )
            if version_match:
                # 버전 형식인지 확인 (숫자나 v로 시작하거나 대괄호로 감싸진 경우)
                version_candidate = version_match.group(1) or version_match.group(2)
                is_version = (
                    version_candidate
                    and (
                        re.match(
                            r"^v?\d+[\d\.-]*", version_candidate
                        )  # v0.0.1, 1.4, v0.0.1-beta 등
                        or version_candidate.startswith("[")  # [v2.1.0] 형식
                        or "-" in version_match.group(3)  # 날짜가 있는 경우
                        or "—" in version_match.group(3)  # 날짜가 있는 경우
                        or re.search(
                            r"\d{4}-\d{2}-\d{2}", version_match.group(3)
                        )  # 날짜 패턴이 있는 경우
                    )
                    and not re.match(
                        r"^(test|example|demo|temp)$", version_candidate.lower()
                    )  # 테스트 단어 제외
                )

                if is_version:
                    # 이전 4레벨 섹션을 저장 (아이템이 없더라도 raw_content가 있으면 저장)
                    if (
                        current_section
                        and current_section_title
                        and (current_section_items or current_section_raw_content)
                    ):
                        section = ChangeSection(
                            title=current_section_title,
                            type=self._parse_change_type(current_section),
                            items=current_section_items,
                            raw_content="\n".join(current_section_raw_content),
                            level=current_section_level,
                        )
                        if current_group_section:
                            current_group_section.subsections.append(section)
                        else:
                            all_sections.append(section)

                    # 이전 3레벨 그룹 섹션을 저장
                    if current_group_section:
                        # 그룹 섹션의 raw_content 설정
                        current_group_section.raw_content = "\n".join(
                            current_group_raw_content
                        )
                        all_sections.append(current_group_section)

                    # 이전 버전 저장
                    if current_version:
                        current_version.sections = all_sections
                        versions.append(current_version)

                    # 버전 ID 추출 (대괄호 형식 또는 일반 형식)
                    version_id = version_match.group(1) or version_match.group(2)
                    date_info = version_match.group(3).strip()

                    # 날짜 추출
                    date_match = re.match(r"(\d{4}-\d{2}-\d{2})", date_info)
                    date = date_match.group(1) if date_match else None

                    current_version = ChangelogVersion(
                        id=version_id,
                        date=date,
                        channel=self._parse_channel_from_version(version_id),
                        summary="",
                        entries=[],
                        sections=[],
                        source_file=str(self.changelog_path.name),
                    )
                    current_section = None
                    current_section_title = None
                    current_section_items = []
                    current_section_raw_content = []
                    current_section_level = 4

                    # 그룹 섹션 초기화
                    current_group_section = None
                    current_group_title = None
                    current_group_raw_content = []
                    all_sections = []
                    continue
                else:
                    # 버전이 아닌 일반 섹션 (예: ## Enterprise-specific Features)
                    # 현재 버전 내의 섹션으로 처리
                    if current_version:
                        # 이전 섹션을 저장 (아이템이 없더라도 raw_content가 있으면 저장)
                        if (
                            current_section
                            and current_section_title
                            and (current_section_items or current_section_raw_content)
                        ):
                            section = ChangeSection(
                                title=current_section_title,
                                type=self._parse_change_type(current_section),
                                items=current_section_items,
                                raw_content="\n".join(current_section_raw_content),
                            )
                            all_sections.append(section)

                        # 새 섹션 시작 - 전체 헤더에서 ## 제거하여 사용
                        section_name = line[2:].strip()  # ## 제거
                        current_section_title = section_name
                        current_section_items = []
                        current_section_raw_content = []

                        # 일반 섹션은 misc 타입으로 설정
                        current_section = "misc"
                        continue

            # Summary 섹션 (정확히 ### summary인 경우만)
            if line.lower().strip() == "### summary":
                current_section = "summary"
                continue

            # 섹션 헤더 파싱 - ### 및 #### 구분
            section_match = re.match(r"^(#{3,4})\s+(.+)$", line)
            if section_match:
                header_level = len(section_match.group(1))  # 3 또는 4
                section_name = section_match.group(2).strip()

                if section_name.lower() != "summary":
                    if header_level == 3:
                        # ### 레벨: 그룹 섹션 (예: ### Improved Agent tools, steerability, and usage visibility)
                        # 이전 4레벨 섹션을 저장 (아이템이 없더라도 raw_content가 있으면 저장)
                        if (
                            current_section
                            and current_section_title
                            and (current_section_items or current_section_raw_content)
                        ):
                            section = ChangeSection(
                                title=current_section_title,
                                type=self._parse_change_type(current_section),
                                items=current_section_items,
                                raw_content="\n".join(current_section_raw_content),
                                level=current_section_level,
                            )
                            if current_group_section:
                                current_group_section.subsections.append(section)
                            else:
                                all_sections.append(section)

                        # 이전 3레벨 그룹 섹션을 저장
                        if current_group_section:
                            # 그룹 섹션의 raw_content 설정
                            current_group_section.raw_content = "\n".join(
                                current_group_raw_content
                            )
                            all_sections.append(current_group_section)

                        # 새 그룹 섹션 시작
                        current_group_title = section_name
                        current_group_raw_content = []
                        current_group_section = ChangeSection(
                            title=section_name,
                            type=self._parse_change_type(section_name),
                            items=[],
                            raw_content="",
                            level=3,
                            subsections=[],
                        )

                        # 4레벨 섹션 초기화
                        current_section = None
                        current_section_title = None
                        current_section_items = []
                        current_section_raw_content = []
                        current_section_level = 4

                    elif header_level == 4:
                        # #### 레벨: 세부 섹션 (예: #### More Agent steerability)
                        # 이전 4레벨 섹션을 저장 (아이템이 없더라도 raw_content가 있으면 저장)
                        if (
                            current_section
                            and current_section_title
                            and (current_section_items or current_section_raw_content)
                        ):
                            section = ChangeSection(
                                title=current_section_title,
                                type=self._parse_change_type(current_section),
                                items=current_section_items,
                                raw_content="\n".join(current_section_raw_content),
                                level=current_section_level,
                            )
                            if current_group_section:
                                current_group_section.subsections.append(section)
                            else:
                                all_sections.append(section)

                        # 새 4레벨 섹션 시작
                        current_section_title = section_name
                        current_section_items = []
                        current_section_raw_content = []
                        current_section_level = 4

                        # Cursor 스타일 섹션을 일반 타입으로 매핑
                        section_lower = section_name.lower()
                        if any(
                            word in section_lower
                            for word in [
                                "agent",
                                "tool",
                                "improve",
                                "enhance",
                                "update",
                            ]
                        ):
                            current_section = "improved"
                        elif "add" in section_lower or "new" in section_lower:
                            current_section = "added"
                        elif "fix" in section_lower or "bug" in section_lower:
                            current_section = "fixed"
                        elif "change" in section_lower or "update" in section_lower:
                            current_section = "changed"
                        else:
                            current_section = "misc"

                continue

            # 변경 항목 파싱 (- 또는 * 로 시작하는 리스트)
            if current_version and (line.startswith("- ") or line.startswith("* ")):
                item_text = line[2:].strip()  # '- ' 또는 '* ' 제거

                # 4레벨 섹션이 있는 경우
                if current_section:
                    # raw_content에도 원본 라인 추가
                    current_section_raw_content.append(line)
                # 3레벨 그룹 섹션만 있는 경우 (#### 없이 ### 직하위 불렛포인트)
                elif current_group_section:
                    # 그룹 섹션의 raw_content에 추가
                    current_group_raw_content.append(line)

                if current_section == "summary":
                    # Summary는 버전의 summary 필드에 추가
                    current_version.summary = item_text
                elif current_section or current_group_section:
                    # 변경 항목으로 추가
                    issue = self._extract_issue_number(item_text)
                    # 이슈 번호를 텍스트에서 제거
                    if issue:
                        item_text = re.sub(
                            r"\s*\(#\d+\)|\s*#\d+", "", item_text
                        ).strip()

                    # 섹션 타입 결정
                    if current_section:
                        section_type = self._parse_change_type(current_section)
                    else:
                        # 그룹 섹션의 경우 제목에서 타입 추론
                        section_type = self._parse_change_type(
                            current_group_title or "misc"
                        )

                    change_item = ChangeItem(
                        type=section_type, text=item_text, issue=issue
                    )
                    # 기존 entries에도 추가 (호환성)
                    current_version.entries.append(change_item)

                    # 적절한 items 리스트에 추가
                    if current_section:
                        current_section_items.append(change_item)
                    else:
                        # 그룹 섹션의 직접 항목으로 추가
                        current_group_section.items.append(change_item)
                continue

            # 섹션 내 일반 콘텐츠 (이미지, 코드 블록, 일반 텍스트 등)
            elif current_section and current_section_title and line:
                # 현재 섹션의 원본 콘텐츠에 추가
                current_section_raw_content.append(line)
                continue

            # 그룹 섹션(### 레벨) 바로 다음 콘텐츠 처리
            elif (
                current_group_section
                and not current_section
                and line
                and not line.startswith("#")
                and not line.startswith("- ")
                and not line.startswith("* ")
            ):
                # 그룹 섹션의 원본 콘텐츠에 추가
                current_group_raw_content.append(line)
                continue

            # Cursor 스타일: 섹션 헤더 바로 다음 텍스트를 summary로 처리
            elif (
                current_version
                and not current_section
                and not current_group_section
                and line
                and not line.startswith("#")
                and not line.startswith("-")
                and not line.startswith("*")
            ):
                if not current_version.summary:
                    current_version.summary = line

        # 마지막 섹션들을 저장 (아이템이 없더라도 raw_content가 있으면 저장)
        if (
            current_section
            and current_section_title
            and (current_section_items or current_section_raw_content)
        ):
            section = ChangeSection(
                title=current_section_title,
                type=self._parse_change_type(current_section),
                items=current_section_items,
                raw_content="\n".join(current_section_raw_content),
                level=current_section_level,
            )
            if current_group_section:
                current_group_section.subsections.append(section)
            else:
                all_sections.append(section)

        # 마지막 그룹 섹션을 저장
        if current_group_section:
            # 그룹 섹션의 raw_content 설정
            current_group_section.raw_content = "\n".join(current_group_raw_content)
            all_sections.append(current_group_section)

        # 마지막 버전 저장
        if current_version:
            current_version.sections = all_sections
            versions.append(current_version)

        return versions

    def _search_in_sections(self, sections: list[Any], query: str) -> bool:
        """섹션과 하위 섹션의 raw_content에서 검색어 찾기"""
        for section in sections:
            # 섹션의 raw_content에서 검색
            if hasattr(section, "raw_content") and section.raw_content:
                if query in section.raw_content.lower():
                    return True

            # 섹션의 items에서 검색
            if hasattr(section, "items") and section.items:
                for item in section.items:
                    if (
                        hasattr(item, "text")
                        and item.text
                        and query in item.text.lower()
                    ):
                        return True

            # 하위 섹션에서 재귀 검색
            if hasattr(section, "subsections") and section.subsections:
                if self._search_in_sections(section.subsections, query):
                    return True

        return False

    def get_versions(
        self, filters: dict[str, Any] | None = None
    ) -> list[ChangelogVersion]:
        """필터를 적용하여 버전 목록 반환"""
        versions = self.parse()

        if not filters:
            return versions

        filtered_versions = []

        for version in versions:
            # 검색어 필터
            if "q" in filters and filters["q"]:
                query = filters["q"].lower()
                found = (
                    query in version.id.lower()
                    or (version.summary and query in version.summary.lower())
                    or any(query in entry.text.lower() for entry in version.entries)
                    or (
                        version.sections
                        and self._search_in_sections(version.sections, query)
                    )
                )

                if not found:
                    continue

            # 채널 필터
            if "channel" in filters and filters["channel"]:
                if version.channel != filters["channel"]:
                    continue

            # 타입 필터 (해당 타입의 변경사항이 포함된 버전만)
            if "type" in filters and filters["type"]:
                if not any(entry.type == filters["type"] for entry in version.entries):
                    continue

            filtered_versions.append(version)

        return filtered_versions
