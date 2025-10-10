import asyncio
from concurrent.futures import ThreadPoolExecutor

from fastapi import APIRouter, HTTPException, Query

from .models import ChangelogResponse, ChangelogVersion, ChangeType, Channel
from .parser import ChangelogParser

router = APIRouter()

# 전역 파서 인스턴스 (캐싱 목적)
_parser = None
_executor = ThreadPoolExecutor(max_workers=2)


def get_parser() -> ChangelogParser:
    """파서 인스턴스를 가져오거나 생성"""
    global _parser
    if _parser is None:
        _parser = ChangelogParser()
    return _parser


@router.get("/versions", response_model=ChangelogResponse)
async def get_changelog_versions(
    q: str | None = Query(None, description="검색 키워드"),
    channel: Channel | None = Query(
        None, description="채널 필터 (stable, beta, alpha, rc)"
    ),
    type: ChangeType | None = Query(None, description="변경 타입 필터"),
):
    """
    Changelog 버전 목록을 반환합니다.

    - **q**: 버전, 요약, 변경사항에서 검색할 키워드
    - **channel**: 특정 채널의 버전만 필터링 (stable, beta, alpha, rc)
    - **type**: 특정 타입의 변경사항이 포함된 버전만 필터링
    """
    try:
        parser = get_parser()

        # 필터 생성
        filters = {}
        if q:
            filters["q"] = q
        if channel:
            filters["channel"] = channel
        if type:
            filters["type"] = type

        # 비동기로 파싱 실행
        loop = asyncio.get_event_loop()
        versions = await loop.run_in_executor(_executor, parser.get_versions, filters)

        return ChangelogResponse(success=True, versions=versions, total=len(versions))

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to parse changelog: {str(e)}"
        )


@router.get("/version/{version_id}", response_model=ChangelogVersion)
async def get_changelog_version(version_id: str):
    """특정 버전의 상세 정보를 반환합니다."""
    try:
        parser = get_parser()

        # 비동기로 파싱 실행
        loop = asyncio.get_event_loop()
        versions = await loop.run_in_executor(_executor, parser.parse)

        # 버전 ID로 검색
        for version in versions:
            if version.id == version_id:
                return version

        raise HTTPException(status_code=404, detail=f"Version {version_id} not found")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get version: {str(e)}")


@router.post("/sync")
async def sync_changelog():
    """
    Changelog 파일을 다시 읽어서 캐시를 새로고침합니다.
    """
    try:
        global _parser
        _parser = None  # 캐시 클리어

        # 새 파서 인스턴스로 파싱 테스트
        parser = get_parser()
        loop = asyncio.get_event_loop()
        versions = await loop.run_in_executor(_executor, parser.parse)

        return {
            "success": True,
            "message": "Changelog synchronized successfully",
            "versions_count": len(versions),
        }

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to sync changelog: {str(e)}"
        )


@router.get("/diff")
async def get_changelog_diff(
    old_version: str = Query(..., description="이전 버전 ID"),
    new_version: str = Query(..., description="새 버전 ID"),
):
    """
    두 버전 간의 변경사항 차이를 반환합니다.
    """
    try:
        parser = get_parser()

        # 비동기로 파싱 실행
        loop = asyncio.get_event_loop()
        versions = await loop.run_in_executor(_executor, parser.parse)

        # 버전 찾기
        old_ver = None
        new_ver = None

        for version in versions:
            if version.id == old_version:
                old_ver = version
            elif version.id == new_version:
                new_ver = version

        if not old_ver:
            raise HTTPException(
                status_code=404, detail=f"Old version {old_version} not found"
            )
        if not new_ver:
            raise HTTPException(
                status_code=404, detail=f"New version {new_version} not found"
            )

        # 단순 차이 계산 (실제로는 더 복잡한 로직이 필요)
        old_entries_text = {entry.text for entry in old_ver.entries}
        new_entries_text = {entry.text for entry in new_ver.entries}

        added = [
            entry for entry in new_ver.entries if entry.text not in old_entries_text
        ]
        removed = [
            entry for entry in old_ver.entries if entry.text not in new_entries_text
        ]

        return {
            "success": True,
            "old_version": old_version,
            "new_version": new_version,
            "added": added,
            "removed": removed,
            "changed": [],  # 추후 구현
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to calculate diff: {str(e)}"
        )
