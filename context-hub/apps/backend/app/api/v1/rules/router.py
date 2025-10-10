"""
Rules init API router for Context Hub.

Provides endpoints for automatically generating rule files.
"""

from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException, status

from app.models.rules import RulesInitRequest, RulesInitResponse

router = APIRouter(prefix="/rules", tags=["rules"])


def load_template_file(template_name: str) -> str:
    """
    템플릿 파일을 읽어서 내용을 반환합니다.

    Args:
        template_name: 템플릿 파일명 (확장자 제외)

    Returns:
        str: 템플릿 파일 내용

    Raises:
        FileNotFoundError: 템플릿 파일을 찾을 수 없는 경우
    """
    # 현재 파일의 디렉토리에서 templates 폴더 찾기 (상대 경로 기반)
    # __file__: apps/backend/app/api/v1/rules/router.py
    # parent.parent.parent.parent: apps/backend/app
    current_dir = Path(__file__).parent.parent.parent.parent  # app 디렉토리로 이동
    template_path = current_dir / "templates" / "rules" / f"{template_name}.mdc"

    try:
        return template_path.read_text(encoding="utf-8")
    except FileNotFoundError:
        raise FileNotFoundError(f"템플릿 파일을 찾을 수 없습니다: {template_path}")
    except Exception as e:
        raise Exception(f"템플릿 파일 읽기 오류: {e}")


@router.post("/init", response_model=RulesInitResponse)
async def create_rules_file(request: RulesInitRequest) -> RulesInitResponse:
    """
    룰 파일을 자동 생성합니다.

    Args:
        request: 파일 생성 요청 데이터

    Returns:
        RulesInitResponse: 파일 생성 결과

    Raises:
        HTTPException: 파일 생성 실패 시
    """
    try:
        # 프로젝트 루트 경로 결정
        if request.project_root:
            # 명시적으로 전달받은 프로젝트 루트 사용
            project_root = Path(request.project_root).resolve()
        else:
            # 기본값: 현재 작업 디렉토리 (MCP 클라이언트의 cwd)
            project_root = Path.cwd()

        # 생성할 파일의 전체 경로 구성
        target_dir = project_root / request.path
        target_file = target_dir / request.file_name

        # 경로 보안 검증 (추가 보안 계층)
        try:
            resolved_target = target_file.resolve()
            resolved_project_root = project_root.resolve()

            # 생성할 파일이 프로젝트 루트 하위에 있는지 확인
            if not str(resolved_target).startswith(str(resolved_project_root)):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="파일 생성 경로가 프로젝트 범위를 벗어납니다",
                )

            # .cursor/rules 디렉토리 하위인지 재확인
            cursor_rules_path = resolved_project_root / ".cursor" / "rules"
            if not str(resolved_target).startswith(str(cursor_rules_path)):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="파일 생성은 .cursor/rules 디렉토리에서만 허용됩니다",
                )

        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"경로 검증 실패: {str(e)}",
            )

        # 디렉토리가 존재하지 않으면 생성
        target_dir.mkdir(parents=True, exist_ok=True)

        # 파일이 이미 존재하는지 확인
        if target_file.exists() and not request.overwrite:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"파일이 이미 존재합니다: {request.file_name}",
            )

        # 파일 생성
        try:
            target_file.write_text(request.content, encoding="utf-8")
        except OSError as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"파일 생성 실패: {str(e)}",
            )

        # 생성된 파일 정보
        file_stats = target_file.stat()
        relative_path = target_file.relative_to(project_root)

        return RulesInitResponse(
            success=True,
            message=f"파일이 성공적으로 생성되었습니다: {request.file_name}",
            file_path=str(relative_path),
            metadata={
                "file_size": file_stats.st_size,
                "created_at": file_stats.st_ctime,
                "absolute_path": str(target_file),
                "project_root": str(project_root),
            },
        )

    except HTTPException:
        # HTTPException은 그대로 재발생
        raise
    except Exception as e:
        # 예상치 못한 오류 처리
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"서버 내부 오류: {str(e)}",
        )


@router.get("/template/{template_name}")
async def get_rule_template(template_name: str) -> dict[str, Any]:
    """
    미리 정의된 룰 템플릿을 조회합니다.

    Args:
        template_name: 템플릿 이름 (예: "contexthub_mcp", "default")

    Returns:
        dict: 템플릿 정보 및 내용
    """
    # 템플릿 메타데이터 정의 (파일 기반)
    template_metadata = {
        "contexthub_mcp": {
            "name": "Context Hub MCP Auto-Invocation Rules",
            "description": "Context Hub MCP Tool 자동 호출 규칙",
            "file_name": "contexthub__mcp_rule.mdc",
            "template_file": "contexthub_mcp_rule",
        },
        "default": {
            "name": "Default Rule Template",
            "description": "기본 룰 템플릿",
            "file_name": "default_rule.mdc",
            "template_file": "default_rule",
        },
    }

    # 템플릿 존재 여부 확인
    if template_name not in template_metadata:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"템플릿을 찾을 수 없습니다: {template_name}",
        )

    metadata = template_metadata[template_name]

    # 템플릿 파일 읽기
    try:
        content = load_template_file(metadata["template_file"])

        return {
            "name": metadata["name"],
            "description": metadata["description"],
            "file_name": metadata["file_name"],
            "content": content,
        }
    except FileNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"템플릿 파일 로딩 실패: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"템플릿 처리 중 오류 발생: {str(e)}",
        )
