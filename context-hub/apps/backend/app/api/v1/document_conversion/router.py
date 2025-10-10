"""
Document conversion API router (Enhanced with AI features)
"""

import logging

import httpx
from fastapi import APIRouter, Body, File, Form, HTTPException, UploadFile

from app.core.config import settings
from app.models.ai_processing import (
    AIProcessingHealthCheck,
    DocumentAnalysisRequest,
    DocumentAnalysisResponse,
    MarkdownEnhancementRequest,
    MarkdownEnhancementResponse,
    TemplateApplicationRequest,
    TemplateApplicationResponse,
    TemplateRecommendationRequest,
    TemplateRecommendationResponse,
)
from app.models.document_conversion import (
    ConversionResponse,
    HealthCheckResponse,
    SupportedFormatsResponse,
)
from app.models.workflow_processing import (
    ProcessingListResponse,
    ProcessingStatus,
    ProcessingStatusResponse,
    WorkflowProcessingRequest,
    WorkflowResultResponse,
)
from app.services.ai_processor import (
    DocumentAnalyzer,
    MarkdownEnhancer,
    TemplateRecommender,
)
from app.services.document_conversion_service import DocumentConversionService
from app.services.workflow_processing_service import workflow_service
from app.utils.ai_client import AIClient, AIProvider
from app.utils.file_validation import (
    SUPPORTED_EXTENSIONS,
    get_mime_type_by_extension,
    is_supported_extension,
    validate_file_size,
)

logger = logging.getLogger(__name__)

# Constants
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
SUPPORTED_MIME_TYPES = set(SUPPORTED_EXTENSIONS.values())

# Do not set a router-level prefix. The main app includes this router with
# prefix="/api/v1/document-conversion". Adding a local prefix would double it
# (e.g., "/api/v1/document-conversion/document-conversion"), causing 404s.
router = APIRouter(tags=["document-conversion"])


@router.post("/convert", response_model=ConversionResponse)
async def convert_document(
    file: UploadFile = File(..., description="File to convert"),
    convert_images: bool = Form(
        default=True, description="Enable image OCR conversion"
    ),
    extract_metadata: bool = Form(default=True, description="Extract metadata"),
    sanitize: bool = Form(
        default=False, description="Sanitize markdown (remove NaN/null etc.)"
    ),
):
    """
    Convert document to markdown

    Args:
        file: Uploaded file
        convert_images: Whether to use image conversion
        extract_metadata: Whether to extract metadata

    Returns:
        Converted markdown result

    Raises:
        HTTPException: File size, format, or conversion errors
    """
    try:
        # Basic file validation
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename is missing")

        # Read file content
        file_content = await file.read()
        file_size = len(file_content)

        logger.info(
            f"File upload: {file.filename} ({file_size} bytes, {file.content_type})"
        )

        # Validate file size
        if not validate_file_size(file_size, MAX_FILE_SIZE):
            raise HTTPException(
                status_code=413,
                detail=f"File size exceeds {MAX_FILE_SIZE // (1024 * 1024)}MB limit",
            )

        # Validate file extension
        if not is_supported_extension(file.filename):
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported file extension. Supported formats: {', '.join(SUPPORTED_EXTENSIONS.keys())}",
            )

        # Get MIME type by extension
        detected_mime_type = get_mime_type_by_extension(file.filename)
        if not detected_mime_type:
            raise HTTPException(
                status_code=415,
                detail="Unsupported file format. Please check the actual file format.",
            )

        # Convert with service
        logger.info(f"Starting conversion: {file.filename}")
        service = DocumentConversionService()
        result = service.convert_file(
            file_content=file_content,
            filename=file.filename,
            file_type=detected_mime_type,
            convert_images=convert_images,
            extract_metadata=extract_metadata,
            sanitize=sanitize,
        )

        # Build success response
        response = ConversionResponse(
            markdown=result["markdown"],
            title=result["title"],
            metadata=result.get("metadata"),
            original_filename=file.filename,
            file_size=file_size,
            processing_time=result["processing_time"],
        )

        logger.info(
            f"Conversion completed: {file.filename} ({result['processing_time']}s)"
        )
        return response

    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        # Handle unexpected errors
        logger.error(f"Server error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/supported-formats", response_model=SupportedFormatsResponse)
async def get_supported_formats():
    """
    Get supported file formats information

    Returns:
        Supported formats and limitations
    """
    try:
        service = DocumentConversionService()
        formats_info = service.get_supported_formats()

        return SupportedFormatsResponse(**formats_info)

    except Exception as e:
        logger.error(f"Failed to get supported formats: {str(e)}")
        raise HTTPException(
            status_code=500, detail="Unable to get supported formats information"
        )


@router.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """
    Service health check

    Returns:
        Service health status
    """
    try:
        service = DocumentConversionService()
        health_info = service.health_check()

        return HealthCheckResponse(**health_info)

    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Health check failed")


@router.get("/formats-help")
async def get_formats_help():
    """
    Get file format help information

    Returns:
        Format-specific conversion features
    """
    help_info = {
        "document_formats": {
            "pdf": "PDF documents - text and structure extraction, image OCR support",
            "docx": "MS Word documents - headings, tables, text formatting preserved",
            "pptx": "MS PowerPoint - slide text and structure conversion",
            "xlsx": "MS Excel - table data converted to markdown tables",
        },
        "web_formats": {
            "html": "HTML documents - web page structure to markdown",
            "csv": "CSV data - converted to table format",
        },
        "media_formats": {
            "jpg": "JPEG images - OCR text extraction and EXIF metadata",
            "png": "PNG images - OCR text extraction and metadata",
        },
        "limitations": {
            "max_file_size": f"{MAX_FILE_SIZE // (1024 * 1024)}MB",
            "processing_timeout": "30 seconds",
            "supported_languages": "Korean, English OCR support (Tesseract kor+eng)",
        },
    }

    return {
        "success": True,
        "data": help_info,
        "message": "File format conversion features information",
    }


# ===============================
# AI 기능 엔드포인트들
# ===============================


@router.post("/analyze", response_model=DocumentAnalysisResponse)
async def analyze_document(request: DocumentAnalysisRequest = Body(...)):
    """
    AI 기반 문서 분석

    Args:
        request: 문서 분석 요청 데이터

    Returns:
        문서 분석 결과

    Raises:
        HTTPException: 분석 실패 시
    """
    try:
        logger.info(f"AI 문서 분석 시작: {request.original_filename}")

        # AI 문서 분석기 초기화
        analyzer = DocumentAnalyzer()

        # 문서 분석 실행
        result = analyzer.analyze_document(
            markdown_content=request.markdown_content,
            filename=request.original_filename,
            analysis_options=request.analysis_options,
        )

        # 응답 모델로 변환
        response = DocumentAnalysisResponse(**result)

        logger.info(f"AI 문서 분석 완료: {request.original_filename}")
        return response

    except Exception as e:
        logger.error(f"AI 문서 분석 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Document analysis failed: {str(e)}"
        )


@router.post("/enhance", response_model=MarkdownEnhancementResponse)
async def enhance_markdown(request: MarkdownEnhancementRequest = Body(...)):
    """
    AI 기반 마크다운 품질 향상

    Args:
        request: 마크다운 향상 요청 데이터

    Returns:
        향상된 마크다운 결과

    Raises:
        HTTPException: 향상 처리 실패 시
    """
    try:
        logger.info("AI 마크다운 품질 향상 시작")

        # AI 마크다운 향상기 초기화
        enhancer = MarkdownEnhancer()

        # 마크다운 향상 실행
        result = enhancer.enhance_markdown(
            markdown_content=request.markdown_content,
            enhancement_options=request.enhancement_options,
        )

        # 응답 모델로 변환
        response = MarkdownEnhancementResponse(**result)

        logger.info("AI 마크다운 품질 향상 완료")
        return response

    except Exception as e:
        logger.error(f"AI 마크다운 향상 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Markdown enhancement failed: {str(e)}"
        )


@router.post("/recommend-template", response_model=TemplateRecommendationResponse)
async def recommend_template(request: TemplateRecommendationRequest = Body(...)):
    """
    AI 기반 템플릿 추천

    Args:
        request: 템플릿 추천 요청 데이터

    Returns:
        템플릿 추천 결과

    Raises:
        HTTPException: 추천 실패 시
    """
    try:
        logger.info("AI 템플릿 추천 시작")

        # AI 템플릿 추천기 초기화
        recommender = TemplateRecommender()

        # 템플릿 추천 실행
        result = recommender.recommend_templates(
            markdown_content=request.markdown_content,
            document_analysis=(
                request.document_analysis.dict() if request.document_analysis else None
            ),
            max_recommendations=request.max_recommendations,
        )

        # 응답 모델로 변환
        response = TemplateRecommendationResponse(**result)

        logger.info("AI 템플릿 추천 완료")
        return response

    except Exception as e:
        logger.error(f"AI 템플릿 추천 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Template recommendation failed: {str(e)}"
        )


@router.post("/apply-template", response_model=TemplateApplicationResponse)
async def apply_template(request: TemplateApplicationRequest = Body(...)):
    """
    템플릿 적용

    Args:
        request: 템플릿 적용 요청 데이터

    Returns:
        템플릿 적용 결과

    Raises:
        HTTPException: 적용 실패 시
    """
    try:
        logger.info(f"템플릿 적용 시작: {request.template_id}")

        # 일단 기본적인 템플릿 적용 로직 구현 (추후 확장 가능)
        from app.utils.templateRegistry import TemplateRegistry

        # 템플릿 적용
        if request.template_id in [
            "service-description",
            "api-changelog",
            "test-report",
        ]:
            # 기존 프론트엔드 템플릿 적용
            template_result = TemplateRegistry.apply(
                request.template_id, request.markdown_content
            )

            result = {
                "applied_markdown": template_result.markdown,
                "template_id": request.template_id,
                "template_name": request.template_id.replace("-", " ").title(),
                "applied_sections": (
                    list(template_result.metadata.keys())
                    if template_result.metadata
                    else []
                ),
                "missing_sections": [],
                "section_mapping": request.mapping_suggestions or {},
                "application_issues": template_result.issues,
                "quality_improvement": 0.8,  # 임시값
                "processing_time": 0.1,  # 임시값
                "applied_at": "2024-01-01T00:00:00",  # 임시값
            }
        elif request.template_id == "transaction-spec":
            # 전처리된 마크다운을 받아 OpenAI를 통해 템플릿 완성
            client = AIClient(provider=AIProvider.OPENAI)
            apply_res = client.apply_transaction_spec_template(request.markdown_content)

            result = {
                "applied_markdown": apply_res.get("applied_markdown", ""),
                "template_id": request.template_id,
                "template_name": "Transaction Spec",
                "applied_sections": [
                    "1. 개요",
                    "2. 목적",
                    "3. 처리 흐름",
                    "4. 입력 데이터",
                    "5. 출력 데이터",
                    "6. 연계 시스템/외부 인터페이스",
                    "7. 예외 및 오류 코드",
                    "8. 비고",
                ],
                "missing_sections": [],
                "section_mapping": request.mapping_suggestions or {},
                "application_issues": [],
                "quality_improvement": 0.9,
                "processing_time": apply_res.get("processing_time", 0.0),
                "applied_at": "2024-01-01T00:00:00",
            }
        else:
            # 새로운 템플릿의 경우 기본 처리
            result = {
                "applied_markdown": request.markdown_content,  # 일단 원본 반환
                "template_id": request.template_id,
                "template_name": "Custom Template",
                "applied_sections": [],
                "missing_sections": [],
                "section_mapping": {},
                "application_issues": ["Template not yet implemented"],
                "quality_improvement": 0.0,
                "processing_time": 0.0,
                "applied_at": "2024-01-01T00:00:00",
            }

        # 응답 모델로 변환
        response = TemplateApplicationResponse(**result)

        logger.info(f"템플릿 적용 완료: {request.template_id}")
        return response

    except Exception as e:
        logger.error(f"템플릿 적용 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Template application failed: {str(e)}"
        )


@router.get("/ai-health", response_model=AIProcessingHealthCheck)
async def ai_health_check():
    """
    AI 처리 시스템 헬스체크

    Returns:
        AI 시스템 상태
    """
    try:
        logger.info("AI 시스템 헬스체크 시작")

        # AI 컴포넌트들 상태 확인
        analyzer = DocumentAnalyzer()
        enhancer = MarkdownEnhancer()
        recommender = TemplateRecommender()

        # 요금 발생 없는 안전 헬스체크만 수행 (외부 모델 호출 금지)
        analyzer_status = analyzer.health_check()
        enhancer_status = enhancer.health_check()
        recommender_status = recommender.health_check()

        # 전체 상태 결정
        all_healthy = all(
            [
                analyzer_status.get("status") == "healthy",
                enhancer_status.get("status") == "healthy",
                recommender_status.get("status") == "healthy",
            ]
        )

        overall_status = "healthy" if all_healthy else "degraded"

        # 경고 메시지 수집
        warnings = []
        if analyzer_status.get("status") != "healthy":
            warnings.append("Document analyzer is not healthy")
        if enhancer_status.get("status") != "healthy":
            warnings.append("Markdown enhancer is not healthy")
        if recommender_status.get("status") != "healthy":
            warnings.append("Template recommender is not healthy")

        result = {
            "status": overall_status,
            "ai_client_status": analyzer_status.get("ai_client_status", {}),
            "document_analyzer_status": analyzer_status,
            "markdown_enhancer_status": enhancer_status,
            "template_recommender_status": recommender_status,
            "last_check_time": "2024-01-01T00:00:00",  # 임시값
            "error_count": len(warnings),
            "warnings": warnings,
        }

        response = AIProcessingHealthCheck(**result)

        logger.info("AI 시스템 헬스체크 완료")
        return response

    except Exception as e:
        logger.error(f"AI 헬스체크 실패: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI health check failed: {str(e)}")


@router.get("/available-templates")
async def get_available_templates():
    """
    사용 가능한 템플릿 목록 조회

    Returns:
        템플릿 목록
    """
    try:
        recommender = TemplateRecommender()
        templates = recommender.get_available_templates()

        return {
            "success": True,
            "templates": templates,
            "count": len(templates),
            "message": "Available templates retrieved successfully",
        }

    except Exception as e:
        logger.error(f"템플릿 목록 조회 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to get available templates: {str(e)}"
        )


@router.post("/send-to-agent")
async def send_to_agent(request: dict = Body(...)):
    """
    n8n 웹훅으로 변환된 마크다운 데이터 전송 (비동기 처리)

    Args:
        request: 웹훅으로 전송할 데이터

    Returns:
        처리 ID 및 상태

    Raises:
        HTTPException: 웹훅 전송 실패 시
    """
    try:
        request_id = f"req-{request.get('timestamp', 'unknown')}"
        filename = request.get("filename", "")
        title = request.get("title", "")

        logger.info(f"🎯 [{request_id}] ===== API 엔드포인트 호출 시작 =====")
        logger.info(f"🚀 [{request_id}] send_to_agent 함수 진입")
        logger.info(
            f"📄 [{request_id}] 요청 데이터: filename={filename}, title={title}"
        )
        logger.info(f"⏰ [{request_id}] 타임스탬프: {request.get('timestamp')}")
        logger.info(
            f"📏 [{request_id}] 마크다운 길이: {len(request.get('markdown', ''))}"
        )

        # 중복 요청 방지: 동일한 filename + markdown hash + title 조합 체크
        import hashlib

        markdown_content = request.get("markdown", "")
        markdown_hash = hashlib.md5(markdown_content.encode()).hexdigest()[
            :8
        ]  # 8자리만 사용
        duplicate_key = f"{filename}:{markdown_hash}:{request.get('title', '')}"

        # Race Condition 방지: 중복 키 먼저 예약하고 처리 요청 생성
        processing_result = (
            workflow_service.create_processing_request_with_duplicate_check(
                duplicate_key,
                lambda: WorkflowProcessingRequest(
                    filename=request.get("filename", ""),
                    title=request.get("title", ""),
                    markdown=request.get("markdown", ""),
                    processing_time=request.get("processingTime"),
                    file_size=request.get("fileSize"),
                    metadata={
                        "timestamp": request.get("timestamp"),
                        "source": "context-hub-document-parser",
                        "duplicate_key": duplicate_key,
                    },
                ),
            )
        )

        # 중복 요청인 경우
        if processing_result["is_duplicate"]:
            logger.warning(f"🚫 [{request_id}] 중복 요청 감지: {duplicate_key}")
            logger.warning(
                f"🔍 [{request_id}] 기존 처리 ID: {processing_result['processing_id']}"
            )
            logger.warning(
                f"🎯 [{request_id}] ===== 중복 요청으로 조기 반환 (웹훅 미전송) ====="
            )

            duplicate_response = {
                "success": True,
                "processing_id": processing_result["processing_id"],
                "message": "Request already in progress - returning existing processing ID",
                "webhook_status": 200,
                "status_check_url": f"/api/v1/document-conversion/processing-status/{processing_result['processing_id']}",
                "current_status": processing_result["status"],
                "is_duplicate": True,
            }

            logger.info(f"📤 [{request_id}] 중복 응답 데이터: {duplicate_response}")
            return duplicate_response

        processing_id = processing_result["processing_id"]

        # Processing ID 생성 직후 저장 확인
        logger.info(f"🎫 [{request_id}] Processing ID 생성: {processing_id}")
        logger.info(f"🔍 [{request_id}] Processing ID 길이: {len(processing_id)}")
        logger.info(f"🔍 [{request_id}] Processing ID 타입: {type(processing_id)}")

        # 생성 직후 저장 상태 확인
        immediate_check = workflow_service.get_processing_status(processing_id)
        if immediate_check:
            logger.info(f"✅ [{request_id}] Processing ID 생성 후 즉시 저장 확인 성공")
        else:
            logger.error(f"❌ [{request_id}] Processing ID 생성 후 저장 확인 실패!")

        # 환경변수에서 n8n 웹훅 URL 가져오기
        webhook_url = settings.N8N_WEBHOOK_URL
        logger.info(f"🔗 [{request_id}] 설정된 n8n 웹훅 URL: {webhook_url}")

        if not webhook_url:
            logger.error(f"❌ [{request_id}] n8n 웹훅 URL이 설정되지 않음")
            raise HTTPException(
                status_code=500,
                detail="N8N webhook URL not configured. Please set N8N_WEBHOOK_URL environment variable.",
            )

        logger.info(f"🎫 [{request_id}] Processing ID 생성: {processing_id}")

        # 웹훅 페이로드 구성 (처리 ID 포함)
        webhook_payload = {
            "processing_id": processing_id,  # 처리 ID 추가
            "event": "document_converted",
            "data": {
                "filename": request.get("filename"),
                "title": request.get("title"),
                "markdown": request.get("markdown"),
                "processing_time": request.get("processingTime"),
                "file_size": request.get("fileSize"),
                "timestamp": request.get("timestamp"),
                "source": "context-hub-document-parser",
            },
        }
        logger.info(f"전송할 페이로드: {webhook_payload}")

        # n8n 웹훅으로 HTTP 요청 전송 (단일 요청 확인)
        logger.info(f"🎯 [{request_id}] ===== 웹훅 전송 시작 (단 1회) =====")
        logger.info(
            f"⚠️  [{request_id}] 중요: 이 로그 블록이 2번 나타나면 API가 2번 호출되는 것입니다!"
        )

        async with httpx.AsyncClient(timeout=30.0) as client:
            logger.info(f"📤 [{request_id}] 웹훅 전송 URL: {webhook_url}")
            logger.info(
                f"📋 [{request_id}] 페이로드 크기: {len(str(webhook_payload))} bytes"
            )
            logger.info(f"🔢 [{request_id}] Processing ID: {processing_id}")

            # 웹훅 호출 전 카운터
            logger.info(f"🎯 [{request_id}] ===== HTTPX POST 호출 직전 =====")
            try:
                logger.info(f"🚀 [{request_id}] HTTP POST 요청 시작...")
                response = await client.post(
                    webhook_url,
                    json=webhook_payload,
                    headers={"Content-Type": "application/json"},
                )
                logger.info(f"✅ [{request_id}] HTTP POST 요청 완료!")
                logger.info(f"🎯 [{request_id}] ===== HTTPX POST 호출 완료 =====")

                logger.info(f"📊 [{request_id}] 웹훅 응답 상태: {response.status_code}")
                logger.info(
                    f"📜 [{request_id}] 웹훅 응답 헤더: {dict(response.headers)}"
                )
                logger.info(f"📝 [{request_id}] 웹훅 응답 본문: {response.text}")
                logger.info(f"🎯 [{request_id}] ===== 웹훅 전송 완료 (단 1회) =====")

                if response.status_code not in [200, 201, 202]:
                    # 전송 실패시 처리 상태 업데이트
                    error_message = f"Webhook failed with status {response.status_code}: {response.text}"
                    logger.error(f"웹훅 전송 실패: {error_message}")
                    workflow_service.update_processing_result(
                        processing_id,
                        ProcessingStatus.FAILED,
                        error_message=error_message,
                    )
                    raise HTTPException(status_code=502, detail=error_message)

            except httpx.RequestError as e:
                error_message = f"Request error: {str(e)}"
                logger.error(f"❌ [{request_id}] 웹훅 요청 오류")
                logger.error(f"🔗 [{request_id}] 요청 URL: {webhook_url}")
                logger.error(f"⚠️  [{request_id}] 오류 세부사항: {error_message}")
                logger.error(f"🔍 [{request_id}] 오류 타입: {type(e).__name__}")
                logger.error(
                    f"📋 [{request_id}] 페이로드 크기: {len(str(webhook_payload))} bytes"
                )
                workflow_service.update_processing_result(
                    processing_id, ProcessingStatus.FAILED, error_message=error_message
                )
                raise HTTPException(
                    status_code=502,
                    detail=f"Failed to connect to n8n webhook at {webhook_url}: {error_message}",
                )

        # 전송 성공시 상태 업데이트
        workflow_service.mark_sent_to_workflow(processing_id)

        # 전송 완료 후 상태 재확인
        updated_status = workflow_service.get_processing_status(processing_id)
        logger.info(
            f"✅ [{request_id}] n8n 웹훅 전송 완료: {processing_id} - 상태: {updated_status.status if updated_status else 'Unknown'}"
        )

        response_data = {
            "success": True,
            "processing_id": processing_id,
            "message": "Document data sent to agent successfully",
            "webhook_status": response.status_code,
            "status_check_url": f"/api/v1/document-conversion/processing-status/{processing_id}",
            "current_status": updated_status.status if updated_status else "unknown",
        }

        logger.info(f"🎯 [{request_id}] ===== API 응답 반환 =====")
        logger.info(f"📤 [{request_id}] 응답 데이터: {response_data}")

        return response_data

    except httpx.RequestError as e:
        logger.error(f"❌ [{request_id}] 웹훅 요청 오류: {str(e)}")
        logger.error(f"🔗 [{request_id}] 실패한 요청 URL: {settings.N8N_WEBHOOK_URL}")
        raise HTTPException(
            status_code=502,
            detail=f"Failed to send webhook to {settings.N8N_WEBHOOK_URL}: {str(e)}",
        )
    except Exception as e:
        logger.error(f"❌ [{request_id}] 웹훅 전송 실패: {str(e)}")
        logger.error(f"🔗 [{request_id}] 대상 URL: {settings.N8N_WEBHOOK_URL}")
        logger.error(f"🔍 [{request_id}] 오류 타입: {type(e).__name__}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to send to agent at {settings.N8N_WEBHOOK_URL}: {str(e)}",
        )


@router.post("/webhook/result")
async def receive_workflow_result(raw_data: dict = Body(...)):
    """
    n8n에서 처리 결과를 받는 웹훅 엔드포인트

    Args:
        raw_data: n8n에서 보내는 원시 데이터

    Returns:
        수신 확인 응답

    Raises:
        HTTPException: 처리 실패 시
    """
    try:
        logger.info("🎯 n8n 웹훅 원시 데이터 수신")
        logger.info(f"📦 원시 데이터 타입: {type(raw_data)}")
        logger.info(
            f"📋 원시 데이터 키: {list(raw_data.keys()) if isinstance(raw_data, dict) else 'N/A'}"
        )
        logger.info(f"📄 원시 데이터: {raw_data}")

        # n8n에서 보내는 데이터 구조 처리 (body 필드에 실제 데이터가 있는 경우)
        webhook_data = raw_data
        if "body" in raw_data and isinstance(raw_data["body"], dict):
            logger.info("📦 n8n body 필드에서 실제 데이터 추출")
            webhook_data = raw_data["body"]

        logger.info(f"🔍 처리할 웹훅 데이터 타입: {type(webhook_data)}")
        logger.info(
            f"📋 처리할 웹훅 데이터 키: {list(webhook_data.keys()) if isinstance(webhook_data, dict) else 'N/A'}"
        )
        logger.info(f"📄 처리할 웹훅 데이터: {webhook_data}")

        # 데이터 검증 및 변환
        try:
            result = WorkflowResultResponse(**webhook_data)
            logger.info(f"✅ n8n 처리 결과 파싱 성공: {result.processing_id}")
        except Exception as parse_error:
            logger.error(f"❌ 데이터 파싱 오류: {parse_error}")
            logger.error(f"📄 처리할 데이터: {webhook_data}")
            logger.error(f"🔍 파싱 오류 타입: {type(parse_error).__name__}")

            # 필수 필드 확인 및 기본값 설정
            processing_id = webhook_data.get("processing_id")
            if not processing_id:
                raise HTTPException(
                    status_code=422, detail="processing_id field is required"
                )

            # n8n 템플릿 변수가 치환되지 않은 경우 처리
            if processing_id.startswith("{{") and processing_id.endswith("}}"):
                logger.warning(f"n8n 템플릿 변수가 치환되지 않음: {processing_id}")
                raise HTTPException(
                    status_code=422,
                    detail="Invalid processing_id: n8n template variable not resolved. Please check your n8n workflow configuration.",
                )

            # processing_time 처리 (문자열인 경우 float로 변환)
            processing_time = webhook_data.get("processing_time")
            if processing_time is not None:
                if isinstance(processing_time, str):
                    try:
                        # 숫자가 아닌 문자열인 경우 None으로 처리
                        processing_time = float(processing_time)
                    except (ValueError, TypeError):
                        logger.warning(
                            f"Invalid processing_time value: {processing_time}, setting to None"
                        )
                        processing_time = None
                elif not isinstance(processing_time, (int, float)):
                    logger.warning(
                        f"Invalid processing_time type: {type(processing_time)}, setting to None"
                    )
                    processing_time = None

            # 기본값으로 WorkflowResultResponse 생성
            result = WorkflowResultResponse(
                processing_id=processing_id,
                status=webhook_data.get("status", "unknown"),
                result=webhook_data.get("result"),
                error=webhook_data.get("error"),
                processing_time=processing_time,
                timestamp=webhook_data.get("timestamp", "2024-01-01T00:00:00Z"),
            )

        logger.info(
            f"처리 결과 파싱 완료: {result.processing_id} - 상태: {result.status}"
        )

        # 상태에 따른 처리
        logger.info(
            f"웹훅 상태 처리 시작: {result.processing_id} - {result.status} (시간: {result.processing_time}s)"
        )

        # 현재 저장된 모든 처리 ID 확인
        all_ids = workflow_service.list_all_processing_ids()
        logger.info(f"📋 현재 저장된 처리 ID 목록: {all_ids}")
        logger.info(f"🔍 웹훅에서 받은 processing_id: {result.processing_id}")
        logger.info(
            f"📊 저장된 ID 개수: {len(all_ids)}, 요청 ID 존재 여부: {result.processing_id in all_ids}"
        )

        # 처리 전 현재 상태 확인
        current_status = workflow_service.get_processing_status(result.processing_id)
        if current_status:
            logger.info(f"📋 처리 전 현재 상태: {current_status.status}")
        else:
            logger.warning(
                f"⚠️ Processing ID가 저장소에 존재하지 않음: {result.processing_id}"
            )

        if result.status.lower() == "completed":
            logger.info(f"✅ 완료 상태로 업데이트: {result.processing_id}")
            success = workflow_service.update_processing_result(
                result.processing_id,
                ProcessingStatus.COMPLETED,
                result_data=result.result,
                workflow_processing_time=result.processing_time,
            )
            # 완료 후 상태 재확인
            updated_status = workflow_service.get_processing_status(
                result.processing_id
            )
            if updated_status:
                logger.info(
                    f"✅ 업데이트 후 상태: {updated_status.status}, result_data: {bool(updated_status.result_data)}"
                )
        elif result.status.lower() == "failed":
            logger.info(f"❌ 실패 상태로 업데이트: {result.processing_id}")
            success = workflow_service.update_processing_result(
                result.processing_id,
                ProcessingStatus.FAILED,
                error_message=result.error,
                workflow_processing_time=result.processing_time,
            )
        else:
            # 알 수 없는 상태는 실패로 처리
            logger.warning(
                f"⚠️ 알 수 없는 상태로 실패 처리: {result.processing_id} - {result.status}"
            )
            success = workflow_service.update_processing_result(
                result.processing_id,
                ProcessingStatus.FAILED,
                error_message=f"Unknown status: {result.status}",
            )

        if not success:
            logger.error(f"❌ Processing ID를 찾을 수 없음: {result.processing_id}")
            logger.error(f"📋 저장된 ID 목록: {all_ids}")
            logger.error(
                f"🔍 ID 길이 비교 - 요청된: {len(result.processing_id)}, 저장된: {[len(id) for id in all_ids]}"
            )
            logger.error(
                f"🔍 요청된 ID 형태: '{result.processing_id}' (타입: {type(result.processing_id)})"
            )
            logger.error(
                f"🔍 저장된 ID 형태들: {[(id, type(id)) for id in all_ids[:3]]}"
            )  # 처음 3개만 표시

            # Processing ID가 완전히 없는 경우와 형태가 다른 경우를 구분
            if result.processing_id.strip() in [id.strip() for id in all_ids]:
                logger.error("⚠️ ID는 존재하지만 공백 문제가 있을 수 있음")

            # 유사한 ID가 있는지 확인 (UUID 형태 비교)
            similar_ids = []
            for stored_id in all_ids:
                if len(stored_id) == len(result.processing_id):
                    # 문자열이 비슷한지 확인 (대소문자, 하이픈 차이 등)
                    if stored_id.lower().replace(
                        "-", ""
                    ) == result.processing_id.lower().replace("-", ""):
                        similar_ids.append(stored_id)

            if similar_ids:
                logger.error(f"🔍 유사한 ID 발견: {similar_ids}")
                logger.error("⚠️ ID 형식 불일치 가능성 - 대소문자나 하이픈 차이")

            # Processing ID 복구 시도 - 가장 최근에 생성된 PROCESSING 상태의 레코드 찾기
            recent_processing = workflow_service.find_recent_processing_record()
            if recent_processing:
                logger.warning(
                    f"🔄 최근 처리 중인 레코드 발견, 복구 시도: {recent_processing.id}"
                )
                # 복구 시도
                recovery_success = workflow_service.update_processing_result(
                    recent_processing.id,
                    (
                        ProcessingStatus.COMPLETED
                        if result.status.lower() == "completed"
                        else ProcessingStatus.FAILED
                    ),
                    result_data=(
                        result.result if result.status.lower() == "completed" else None
                    ),
                    error_message=(
                        result.error if result.status.lower() == "failed" else None
                    ),
                    workflow_processing_time=result.processing_time,
                )

                if recovery_success:
                    logger.info(f"✅ Processing ID 복구 성공: {recent_processing.id}")
                    return {
                        "success": True,
                        "message": "Result received and processed successfully (recovered)",
                        "processing_id": recent_processing.id,
                        "recovered": True,
                        "original_id": result.processing_id,
                    }

            raise HTTPException(
                status_code=404,
                detail=f"Processing ID not found: {result.processing_id}. Available IDs: {len(all_ids)} records. No recovery possible.",
            )

        logger.info(
            f"처리 결과 업데이트 완료: {result.processing_id} - {result.status}"
        )
        return {
            "success": True,
            "message": "Result received and processed successfully",
            "processing_id": result.processing_id,
        }

    except HTTPException:
        # HTTP 예외는 다시 발생
        raise
    except Exception as e:
        logger.error(f"처리 결과 수신 실패: {str(e)}")
        logger.error(f"오류 타입: {type(e).__name__}")
        logger.error(f"오류 상세: {e.__class__.__module__}.{e.__class__.__name__}")
        import traceback

        logger.error(f"스택 트레이스: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500, detail=f"Failed to process result: {str(e)}"
        )


@router.get(
    "/processing-status/{processing_id}", response_model=ProcessingStatusResponse
)
async def get_processing_status(processing_id: str):
    """
    처리 상태 조회

    Args:
        processing_id: 처리 ID

    Returns:
        처리 상태 정보

    Raises:
        HTTPException: 처리 ID가 존재하지 않을 때
    """
    try:
        logger.info(f"처리 상태 조회 요청: {processing_id}")
        status = workflow_service.get_processing_status(processing_id)

        if not status:
            logger.warning(f"Processing ID를 찾을 수 없음: {processing_id}")
            # 현재 저장된 모든 처리 ID 목록 출력
            all_ids = workflow_service.list_all_processing_ids()
            logger.info(f"현재 저장된 처리 ID 목록: {all_ids}")
            raise HTTPException(
                status_code=404, detail=f"Processing ID not found: {processing_id}"
            )

        logger.info(f"처리 상태 조회 성공: {processing_id} - {status.status}")
        return status

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"처리 상태 조회 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to get processing status: {str(e)}"
        )


@router.get("/processing-list", response_model=ProcessingListResponse)
async def get_processing_list(
    page: int = 1, size: int = 20, status: str | None = None
):
    """
    처리 목록 조회

    Args:
        page: 페이지 번호
        size: 페이지 크기
        status: 상태 필터 (pending, processing, completed, failed, timeout)

    Returns:
        처리 목록
    """
    try:
        # 상태 필터 변환
        status_filter = None
        if status:
            try:
                status_filter = ProcessingStatus(status.lower())
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid status: {status}. Valid values: {[s.value for s in ProcessingStatus]}",
                )

        result = workflow_service.get_processing_list(page, size, status_filter)
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"처리 목록 조회 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to get processing list: {str(e)}"
        )


@router.get("/processing-stats")
async def get_processing_stats():
    """
    처리 통계 조회

    Returns:
        처리 통계 정보
    """
    try:
        stats = workflow_service.get_processing_stats()
        return {
            "success": True,
            "stats": stats,
            "message": "Processing statistics retrieved successfully",
        }

    except Exception as e:
        logger.error(f"처리 통계 조회 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to get processing stats: {str(e)}"
        )


@router.delete("/processing-cleanup")
async def cleanup_old_processing_records(days: int = 7):
    """
    오래된 처리 기록 정리

    Args:
        days: 보관 기간 (일, 기본값: 7일)

    Returns:
        정리 결과
    """
    try:
        if days < 1:
            raise HTTPException(status_code=400, detail="Days must be at least 1")

        cleaned_count = workflow_service.cleanup_old_records(days)

        return {
            "success": True,
            "cleaned_count": cleaned_count,
            "message": f"Cleaned up {cleaned_count} old processing records",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"처리 기록 정리 실패: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to cleanup processing records: {str(e)}"
        )
