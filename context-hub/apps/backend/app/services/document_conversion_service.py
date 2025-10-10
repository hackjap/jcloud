"""
MarkItDown 변환 서비스
"""

import logging
import os
import time
from datetime import datetime
from typing import Any

from markitdown import MarkItDown

from app.utils.markdown_sanitizer import sanitize_markdown
from app.utils.ocr_text_processor import OCRTextProcessor

logger = logging.getLogger(__name__)


class DocumentConversionService:
    """MarkItDown 변환 서비스"""

    def __init__(self):
        """서비스 초기화"""
        try:
            # OCR 기능을 포함한 MarkItDown 초기화
            self.markitdown = MarkItDown(enable_builtins=True, enable_plugins=True)
            # OCR 텍스트 프로세서 초기화
            self.ocr_processor = OCRTextProcessor()
            logger.info("MarkItDown 서비스 및 OCR 텍스트 프로세서 초기화 완료")

            # OCR 의존성 확인 로깅 (pytesseract + OpenCV + tesseract binary)
            try:
                import os as _os
                import shutil

                import cv2  # type: ignore
                import pytesseract  # type: ignore

                # Configure tesseract path if provided or detectable
                tesseract_bin = _os.environ.get("TESSERACT_CMD") or shutil.which(
                    "tesseract"
                )
                if tesseract_bin:
                    try:
                        pytesseract.pytesseract.tesseract_cmd = tesseract_bin  # type: ignore
                    except Exception:
                        pass
                    logger.info(
                        f"OCR 의존성 확인 완료: pytesseract, opencv, tesseract={tesseract_bin}"
                    )
                else:
                    logger.warning(
                        "tesseract 실행 파일을 찾을 수 없습니다. 컨테이너/호스트에 tesseract-ocr 설치 필요"
                    )
            except ImportError as e:
                logger.warning(
                    f"OCR 의존성 누락: {e}. pytesseract/opencv 설치 상태를 확인하세요."
                )

        except Exception as e:
            logger.error(f"MarkItDown 서비스 초기화 실패: {str(e)}")
            raise

    def convert_file(
        self,
        file_content: bytes,
        filename: str,
        file_type: str | None = None,
        convert_images: bool = True,
        extract_metadata: bool = True,
        sanitize: bool = False,
    ) -> dict[str, Any]:
        """
        파일을 마크다운으로 변환

        Args:
            file_content: 파일 내용 (bytes)
            filename: 파일명
            file_type: 파일 타입 (MIME type)
            convert_images: 이미지 변환 여부
            extract_metadata: 메타데이터 추출 여부

        Returns:
            변환 결과 딕셔너리
        """
        start_time = time.time()
        temp_file_path = None

        try:
            # 임시 파일 생성
            import tempfile
            import uuid

            safe_filename = self._sanitize_filename(filename)
            temp_filename = f"{uuid.uuid4()}_{safe_filename}"
            temp_file_path = os.path.join(tempfile.gettempdir(), temp_filename)

            with open(temp_file_path, "wb") as f:
                f.write(file_content)

            logger.info(f"변환 시작: {filename} ({len(file_content)} bytes)")

            # 이미지 파일인지 확인
            is_image = self._is_image_file(filename)

            if is_image and convert_images:
                # 이미지에서 OCR을 통한 텍스트 추출
                result = self._convert_image_with_ocr(temp_file_path, filename)
            else:
                # MarkItDown을 통한 일반 문서 변환
                result = self.markitdown.convert(temp_file_path)

            # 변환 시간 계산
            processing_time = time.time() - start_time

            # 제목 추출 (첫 번째 # 헤딩 또는 파일명 사용)
            title = self._extract_title(result.text_content, filename)

            # 메타데이터 구성
            metadata = {}
            if extract_metadata and hasattr(result, "metadata") and result.metadata:
                metadata = result.metadata

            # 응답 데이터 구성
            # Optionally sanitize markdown to remove noisy tokens (e.g., NaN/null)
            cleaned_markdown = (
                sanitize_markdown(result.text_content or "")
                if sanitize
                else (result.text_content or "")
            )

            response_data = {
                "markdown": cleaned_markdown,
                "title": title,
                "metadata": metadata,
                "original_filename": filename,
                "file_size": len(file_content),
                "processing_time": processing_time,
                "converted_at": datetime.now().isoformat(),
            }

            logger.info(f"변환 완료: {filename} ({processing_time:.2f}초)")
            return response_data

        except Exception as e:
            error_message = str(e)
            logger.error(f"변환 실패: {filename} - {error_message}")

            # 특정 에러 타입별 사용자 친화적 메시지
            if "MissingDependencyException" in error_message:
                if "xlsx" in error_message.lower():
                    raise Exception(
                        "XLSX 파일 변환을 위한 의존성이 누락되었습니다. 서버 관리자에게 문의하세요."
                    )
                elif "docx" in error_message.lower():
                    raise Exception(
                        "DOCX 파일 변환을 위한 의존성이 누락되었습니다. 서버 관리자에게 문의하세요."
                    )
                elif "pptx" in error_message.lower():
                    raise Exception(
                        "PPTX 파일 변환을 위한 의존성이 누락되었습니다. 서버 관리자에게 문의하세요."
                    )
                else:
                    raise Exception(
                        "문서 변환을 위한 필수 의존성이 누락되었습니다. 서버 관리자에게 문의하세요."
                    )
            elif "No such file or directory" in error_message:
                raise Exception("업로드된 파일을 찾을 수 없습니다. 다시 시도해주세요.")
            elif "Permission denied" in error_message:
                raise Exception("파일 접근 권한이 없습니다. 잠시 후 다시 시도해주세요.")
            elif (
                "Timeout" in error_message.lower() or "timeout" in error_message.lower()
            ):
                raise Exception(
                    "파일 변환 시간이 초과되었습니다. 파일 크기가 너무 클 수 있습니다."
                )
            else:
                raise Exception(f"문서 변환 중 오류가 발생했습니다: {error_message}")

        finally:
            # 임시 파일 정리
            if temp_file_path and os.path.exists(temp_file_path):
                try:
                    os.remove(temp_file_path)
                    logger.debug(f"임시 파일 삭제: {temp_file_path}")
                except Exception as e:
                    logger.warning(f"임시 파일 삭제 실패: {temp_file_path} - {str(e)}")

    def _is_image_file(self, filename: str) -> bool:
        """이미지 파일 여부 확인"""
        image_extensions = {
            ".jpg",
            ".jpeg",
            ".png",
            ".gif",
            ".bmp",
            ".tiff",
            ".tif",
            ".webp",
        }
        file_extension = os.path.splitext(filename.lower())[1]
        return file_extension in image_extensions

    def _convert_image_with_ocr(self, file_path: str, filename: str) -> Any:
        """이미지에서 OCR을 통한 텍스트 추출"""
        try:
            logger.info(f"이미지 OCR 변환 시작: {filename}")

            # 이미지 파일은 MarkItDown 사용하지 않고 바로 OCR 시도
            # MarkItDown에서 UTF-8 디코딩 에러가 발생할 수 있음
            logger.info(
                f"이미지 파일이므로 MarkItDown 건너뛰고 직접 OCR 시도: {filename}"
            )

            ocr_text = self._extract_ocr_text(file_path)

            if ocr_text:
                # OCR 텍스트를 구조화된 마크다운으로 변환
                structured_markdown = self.ocr_processor.process_ocr_text(ocr_text, filename)
                
                # OCR 결과 객체 생성
                class OCRResult:
                    def __init__(self, text):
                        self.text_content = text
                        self.metadata = {"ocr_extracted": True, "structured_processing": True}

                result = OCRResult(structured_markdown)
                logger.info(f"OCR 변환 및 구조화 완료: {len(ocr_text)} 문자 추출 → {len(structured_markdown)} 문자 구조화")
                return result
            else:
                # OCR도 실패한 경우 MarkItDown 시도
                logger.info(f"OCR 실패, MarkItDown 시도: {filename}")
                try:
                    result = self.markitdown.convert(file_path)
                    length = (
                        len(result.text_content)
                        if getattr(result, "text_content", None)
                        else 0
                    )
                    logger.info(f"MarkItDown 결과 길이: {length}")
                    if length == 0:

                        class EmptyResult:
                            def __init__(self):
                                self.text_content = f"# {os.path.splitext(filename)[0]}\n\n이미지에서 텍스트를 추출하지 못했습니다. (Tesseract가 설치되어 있는지 확인하세요)"
                                self.metadata = {"conversion_failed": True}

                        return EmptyResult()
                    return result
                except Exception as markitdown_e:
                    logger.error(f"MarkItDown도 실패: {str(markitdown_e)}")

                    # 완전 실패 시 빈 결과 반환
                    class EmptyResult:
                        def __init__(self):
                            self.text_content = f"# {os.path.splitext(filename)[0]}\n\n텍스트 추출에 실패했습니다."
                            self.metadata = {"conversion_failed": True}

                    return EmptyResult()

        except Exception as e:
            logger.error(f"이미지 OCR 변환 실패: {filename} - {str(e)}")
            import traceback

            logger.error(f"스택 트레이스: {traceback.format_exc()}")

            # 빈 결과 반환
            class EmptyResult:
                def __init__(self):
                    self.text_content = f"# {os.path.splitext(filename)[0]}\n\n이미지 변환에 실패했습니다."
                    self.metadata = {"conversion_failed": True}

            return EmptyResult()

    def _extract_ocr_text(self, image_path: str) -> str:
        """이미지에서 OCR을 통한 텍스트 추출 (Tesseract + kor.traineddata)"""
        try:
            logger.info(f"OCR 텍스트 추출 시작: {image_path}")

            # 파일 존재 확인
            if not os.path.exists(image_path):
                logger.error(f"이미지 파일이 존재하지 않음: {image_path}")
                return ""

            import os as _os
            import shutil

            import pytesseract  # type: ignore

            # Ensure pytesseract knows the binary path if available
            tesseract_bin = _os.environ.get("TESSERACT_CMD") or shutil.which(
                "tesseract"
            )
            if tesseract_bin:
                try:
                    pytesseract.pytesseract.tesseract_cmd = tesseract_bin  # type: ignore
                except Exception:
                    pass

            # Pre-processing with OpenCV if available
            processed = None
            width, height = 0, 0
            try:
                import cv2  # type: ignore

                img = cv2.imread(image_path)
                if img is None:
                    logger.warning("OpenCV로 이미지를 읽지 못했습니다. PIL로 대체 시도")
                else:
                    height, width = img.shape[:2]
                    # Convert to grayscale
                    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                    # Resize up for small images to help OCR
                    scale = 1.0
                    min_dim = min(width, height)
                    if min_dim < 800:
                        scale = 800.0 / max(1.0, float(min_dim))
                        gray = cv2.resize(
                            gray,
                            None,
                            fx=scale,
                            fy=scale,
                            interpolation=cv2.INTER_CUBIC,
                        )
                    # Denoise & binarize
                    gray = cv2.medianBlur(gray, 3)
                    thresh = cv2.adaptiveThreshold(
                        gray,
                        255,
                        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                        cv2.THRESH_BINARY,
                        31,
                        10,
                    )
                    processed = thresh
            except Exception as cv_err:
                logger.info(f"OpenCV 전처리 생략: {cv_err}")

            # Use direct CLI approach to avoid pytesseract encoding issues
            langs_to_try = ["kor+eng", "eng", "kor"]
            text: str = ""
            import os as _os
            import subprocess
            import tempfile

            # Prepare temp image file for tesseract CLI
            temp_img_path = None
            try:
                # Create temp image file with proper permissions
                tmp_fd, temp_img_path = tempfile.mkstemp(suffix=".png", prefix="ocr_")
                _os.close(tmp_fd)  # Close file descriptor first

                # Write image to temp file
                if processed is not None:
                    import cv2  # type: ignore

                    success = cv2.imwrite(temp_img_path, processed)
                    if not success:
                        logger.error("OpenCV 이미지 저장 실패")
                        return ""
                else:
                    # Copy original image to temp location
                    import shutil as _shutil

                    _shutil.copy2(image_path, temp_img_path)

                # Verify temp file exists before tesseract
                if not _os.path.exists(temp_img_path):
                    logger.error(f"임시 파일 생성 실패: {temp_img_path}")
                    return ""

                logger.info(
                    f"임시 이미지 파일 생성: {temp_img_path} (크기: {_os.path.getsize(temp_img_path)} bytes)"
                )

                # Try languages with CLI tesseract
                tess_cmd = tesseract_bin or shutil.which("tesseract") or "tesseract"
                for lang in langs_to_try:
                    try:
                        cmd = [
                            tess_cmd,
                            temp_img_path,
                            "stdout",
                            "-l",
                            lang,
                            "--psm",
                            "6",
                            "--oem",
                            "3",
                        ]
                        logger.info(f"Tesseract 명령어 실행: {' '.join(cmd)}")

                        result = subprocess.run(
                            cmd,
                            stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE,
                            check=False,
                            timeout=30,
                            cwd="/tmp",
                        )

                        logger.info(f"Tesseract 종료코드: {result.returncode}")
                        if result.stderr:
                            stderr_msg = result.stderr.decode("utf-8", errors="ignore")
                            logger.info(f"Tesseract stderr: {stderr_msg}")

                        if result.returncode == 0:
                            text = result.stdout.decode(
                                "utf-8", errors="ignore"
                            ).strip()
                            if text:
                                logger.info(
                                    f"Tesseract CLI 성공(lang={lang}, len={len(text)})"
                                )
                                break
                            else:
                                logger.info(
                                    f"Tesseract 성공했지만 빈 결과 (lang={lang})"
                                )
                        else:
                            stderr_msg = result.stderr.decode("utf-8", errors="ignore")
                            logger.warning(
                                f"Tesseract lang={lang} failed (code={result.returncode}): {stderr_msg}"
                            )
                    except subprocess.TimeoutExpired:
                        logger.warning(f"Tesseract timeout for lang={lang}")
                    except Exception as lang_err:
                        logger.warning(f"Tesseract lang={lang} error: {lang_err}")

            except Exception as cli_err:
                logger.error(f"Tesseract CLI 처리 실패: {cli_err}")
                return ""
            finally:
                # Clean up temp file
                if temp_img_path and _os.path.exists(temp_img_path):
                    try:
                        _os.remove(temp_img_path)
                    except Exception:
                        pass

            # Post-process: normalize whitespace
            cleaned = (text or "").strip()
            if not cleaned:
                logger.info("Tesseract OCR 결과가 비어있음 (모든 언어 시도 실패)")
                return ""

            # Collapse multiple blank lines
            import re

            cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
            logger.info(f"Tesseract 텍스트 추출 성공: {len(cleaned)} 문자")
            logger.info(f"추출된 텍스트 미리보기: {cleaned[:100]}...")
            return cleaned

        except Exception as e:
            logger.error(f"OCR 텍스트 추출 실패: {str(e)}")
            import traceback

            logger.error(f"OCR 스택 트레이스: {traceback.format_exc()}")
            return ""

    def _extract_title(self, markdown_content: str, filename: str) -> str:
        """마크다운에서 제목 추출"""
        lines = markdown_content.split("\n")
        for line in lines:
            line = line.strip()
            if line.startswith("# "):
                return line[2:].strip()

        # 제목을 찾지 못한 경우 파일명 사용
        return os.path.splitext(filename)[0]

    def _sanitize_filename(self, filename: str) -> str:
        """파일명 정리"""
        import re

        # 경로 구분자 제거
        filename = os.path.basename(filename)
        # 위험한 문자 제거
        filename = re.sub(r'[<>:"/\\|?*]', "_", filename)
        return filename

    def get_supported_formats(self) -> dict[str, Any]:
        """지원되는 파일 형식 정보 반환"""
        return {
            "extensions": [
                "pdf",
                "docx",
                "pptx",
                "xlsx",
                "html",
                "csv",
                "txt",
                "md",
                "jpg",
                "jpeg",
                "png",
                "gif",
                "bmp",
                "tiff",
            ],
            "mime_types": [
                "application/pdf",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "text/html",
                "text/csv",
                "text/plain",
                "text/markdown",
                "image/jpeg",
                "image/png",
                "image/gif",
                "image/bmp",
                "image/tiff",
            ],
            "max_file_size": 50 * 1024 * 1024,  # 50MB
            "max_file_size_mb": 50,
        }

    def health_check(self) -> dict[str, Any]:
        """서비스 상태 확인"""
        try:
            # 간단한 텍스트 변환 테스트
            test_content = "# 테스트\n\n이것은 테스트입니다."

            import tempfile
            import uuid

            temp_file = os.path.join(
                tempfile.gettempdir(), f"health_check_{uuid.uuid4()}.md"
            )

            try:
                with open(temp_file, "w", encoding="utf-8") as f:
                    f.write(test_content)

                result = self.markitdown.convert(temp_file)

                return {
                    "status": "healthy",
                    "markitdown_available": True,
                    "test_conversion": "success",
                    "message": "Document conversion service is operational",
                }

            finally:
                if os.path.exists(temp_file):
                    os.remove(temp_file)

        except Exception as e:
            logger.error(f"Health check 실패: {str(e)}")
            return {
                "status": "unhealthy",
                "markitdown_available": False,
                "test_conversion": "failed",
                "error": str(e),
                "message": "Document conversion service is not operational",
            }
