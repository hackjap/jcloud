from enum import Enum

from pydantic import BaseModel, Field


class ChangeType(str, Enum):
    ADDED = "added"
    CHANGED = "changed"
    FIXED = "fixed"
    REMOVED = "removed"
    SECURITY = "security"
    DEPRECATED = "deprecated"
    BREAKING = "breaking"
    IMPROVED = "improved"
    MISC = "misc"


class Channel(str, Enum):
    STABLE = "stable"
    BETA = "beta"
    ALPHA = "alpha"
    RC = "rc"


class ChangeItem(BaseModel):
    type: ChangeType
    text: str
    issue: str | None = None
    author: str | None = None
    labels: list[str] | None = None


class ChangeSection(BaseModel):
    title: str
    type: ChangeType
    items: list[ChangeItem]
    raw_content: str | None = None  # 섹션의 원본 마크다운 콘텐츠
    level: int | None = 4  # 헤더 레벨 (3=###, 4=####)
    subsections: list["ChangeSection"] = Field(default_factory=list)  # 하위 섹션들


class ChangelogVersion(BaseModel):
    id: str
    date: str | None = None
    channel: Channel | None = Channel.STABLE
    summary: str | None = None
    commit: str | None = None
    compare_url: str | None = None
    entries: list[ChangeItem]  # 기존 호환성을 위해 유지
    sections: list[ChangeSection] = Field(default_factory=list)  # 새로운 섹션별 구조
    source_file: str


class ChangelogFilters(BaseModel):
    q: str | None = None
    type: ChangeType | None = None
    channel: Channel | None = None


class ChangelogDiff(BaseModel):
    added: list[ChangeItem]
    removed: list[ChangeItem]
    changed: list[dict]  # {"from": ChangeItem, "to": ChangeItem}


class ChangelogResponse(BaseModel):
    success: bool
    versions: list[ChangelogVersion]
    total: int
