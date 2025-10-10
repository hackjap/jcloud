"""
Workflow processing service for managing n8n integration
"""

import logging
import uuid
from datetime import datetime, timedelta
from typing import Any

from app.models.workflow_processing import (
    ProcessingListResponse,
    ProcessingStatus,
    ProcessingStatusResponse,
    WorkflowProcessingRecord,
    WorkflowProcessingRequest,
)

logger = logging.getLogger(__name__)


class WorkflowProcessingService:
    """워크플로우 처리 상태 관리 서비스"""

    def __init__(self):
        # 메모리 기반 저장소 (실제 환경에서는 Redis나 DB 사용)
        self._processing_records: dict[str, WorkflowProcessingRecord] = {}
        # 중복 요청 방지를 위한 캐시 (파일명+마크다운 해시)
        self._request_cache: dict[str, str] = {}
        # 중복 키 기반 매핑 (duplicate_key -> processing_id)
        self._duplicate_key_mapping: dict[str, str] = {}

    def find_processing_by_key(
        self, duplicate_key: str
    ) -> WorkflowProcessingRecord | None:
        """
        중복 키로 기존 처리 요청 찾기

        Args:
            duplicate_key: 파일명:타임스탬프 형태의 중복 방지 키

        Returns:
            기존 처리 레코드 (없으면 None)
        """
        if duplicate_key in self._duplicate_key_mapping:
            processing_id = self._duplicate_key_mapping[duplicate_key]
            return self._processing_records.get(processing_id)
        return None

    def create_processing_request_with_duplicate_check(
        self, duplicate_key: str, request_factory
    ) -> dict:
        """
        중복 체크와 함께 처리 요청 생성 (Race Condition 방지)

        Args:
            duplicate_key: 중복 방지 키
            request_factory: 요청 데이터 생성 함수

        Returns:
            결과 딕셔너리 (processing_id, is_duplicate, status)
        """
        # 중복 키가 이미 존재하는지 체크
        if duplicate_key in self._duplicate_key_mapping:
            existing_id = self._duplicate_key_mapping[duplicate_key]
            existing_record = self._processing_records.get(existing_id)

            if existing_record and existing_record.status in [
                ProcessingStatus.PENDING,
                ProcessingStatus.PROCESSING,
            ]:
                logger.warning(f"🔄 중복 요청 감지 - 기존 처리 ID 반환: {existing_id}")
                return {
                    "processing_id": existing_id,
                    "is_duplicate": True,
                    "status": existing_record.status,
                }

        # 새로운 요청 생성
        processing_id = str(uuid.uuid4())

        # 먼저 중복 키 예약 (Race Condition 방지)
        self._duplicate_key_mapping[duplicate_key] = processing_id
        logger.info(f"중복 키 예약: {duplicate_key} -> {processing_id}")

        # 요청 데이터 생성
        request_data = request_factory()

        # 처리 레코드 생성
        record = WorkflowProcessingRecord(
            id=processing_id,
            status=ProcessingStatus.PENDING,
            request_data=request_data,
            created_at=datetime.now(),
        )

        # 저장
        self._processing_records[processing_id] = record

        # 기존 캐시도 업데이트
        request_key = self._generate_request_key(request_data)
        self._request_cache[request_key] = processing_id

        logger.info(f"처리 요청 생성: {processing_id} - {request_data.filename}")

        return {
            "processing_id": processing_id,
            "is_duplicate": False,
            "status": ProcessingStatus.PENDING,
        }

    def _generate_request_key(self, request_data: WorkflowProcessingRequest) -> str:
        """
        요청 데이터 기반 고유 키 생성 (중복 방지용)

        Args:
            request_data: 워크플로우 처리 요청 데이터

        Returns:
            고유 키 (파일명 + 마크다운 해시)
        """
        import hashlib

        # 파일명과 마크다운 내용으로 해시 생성
        content = f"{request_data.filename}:{request_data.markdown[:1000]}"  # 처음 1000자만 사용
        return hashlib.md5(content.encode()).hexdigest()

    def create_processing_request(self, request_data: WorkflowProcessingRequest) -> str:
        """
        새로운 처리 요청 생성 (중복 방지)

        Args:
            request_data: 워크플로우 처리 요청 데이터

        Returns:
            처리 ID (UUID) - 기존 요청이면 기존 ID 반환
        """
        # 중복 요청 체크
        request_key = self._generate_request_key(request_data)

        # 기존 요청이 있고, 완료되지 않은 상태면 기존 ID 반환
        if request_key in self._request_cache:
            existing_id = self._request_cache[request_key]
            existing_record = self._processing_records.get(existing_id)
            if existing_record and existing_record.status in [
                ProcessingStatus.PENDING,
                ProcessingStatus.PROCESSING,
            ]:
                logger.warning(f"🔄 중복 요청 감지 - 기존 처리 ID 반환: {existing_id}")
                return existing_id

        # 새로운 처리 요청 생성
        processing_id = str(uuid.uuid4())

        record = WorkflowProcessingRecord(
            id=processing_id,
            status=ProcessingStatus.PENDING,
            request_data=request_data,
            created_at=datetime.now(),
        )

        self._processing_records[processing_id] = record
        self._request_cache[request_key] = processing_id  # 캐시에 저장

        logger.info(f"처리 요청 생성: {processing_id} - {request_data.filename}")
        return processing_id

    def mark_sent_to_workflow(self, processing_id: str) -> bool:
        """
        워크플로우 전송 완료 표시

        Args:
            processing_id: 처리 ID

        Returns:
            성공 여부
        """
        if processing_id not in self._processing_records:
            return False

        record = self._processing_records[processing_id]
        record.status = ProcessingStatus.PROCESSING
        record.sent_to_workflow_at = datetime.now()

        logger.info(f"워크플로우 전송 완료: {processing_id}")
        return True

    def update_processing_result(
        self,
        processing_id: str,
        status: ProcessingStatus,
        result_data: dict[str, Any] | None = None,
        error_message: str | None = None,
        workflow_processing_time: float | None = None,
    ) -> bool:
        """
        처리 결과 업데이트

        Args:
            processing_id: 처리 ID
            status: 처리 상태
            result_data: 결과 데이터
            error_message: 오류 메시지
            workflow_processing_time: 워크플로우 처리 시간

        Returns:
            성공 여부
        """
        if processing_id not in self._processing_records:
            return False

        record = self._processing_records[processing_id]
        record.status = status
        record.completed_at = datetime.now()
        record.result_data = result_data
        record.error_message = error_message
        record.workflow_processing_time = workflow_processing_time

        # 전체 처리 시간 계산
        if record.created_at:
            record.total_processing_time = (
                record.completed_at - record.created_at
            ).total_seconds()

        logger.info(f"✅ 처리 결과 업데이트 완료: {processing_id} - {status}")
        logger.info(
            f"   - result_data: {bool(result_data)} ({type(result_data).__name__ if result_data else 'None'})"
        )
        logger.info(f"   - error_message: {error_message}")
        logger.info(f"   - completed_at: {record.completed_at}")
        logger.info(f"   - total_time: {record.total_processing_time}s")
        return True

    def list_all_processing_ids(self) -> list[str]:
        """
        현재 저장된 모든 처리 ID 목록 반환

        Returns:
            처리 ID 목록
        """
        return list(self._processing_records.keys())

    def find_recent_processing_record(self) -> WorkflowProcessingRecord | None:
        """
        가장 최근에 생성된 PROCESSING 상태의 레코드 찾기 (복구용)

        Returns:
            최근 처리 중인 레코드 (없으면 None)
        """
        processing_records = [
            record
            for record in self._processing_records.values()
            if record.status == ProcessingStatus.PROCESSING
        ]

        if not processing_records:
            return None

        # 가장 최근에 생성된 레코드 반환
        return max(processing_records, key=lambda r: r.created_at)

    def get_processing_status(
        self, processing_id: str
    ) -> ProcessingStatusResponse | None:
        """
        처리 상태 조회

        Args:
            processing_id: 처리 ID

        Returns:
            처리 상태 정보
        """
        if processing_id not in self._processing_records:
            return None

        record = self._processing_records[processing_id]

        # 진행률 계산 (간단한 로직)
        progress_percentage = None
        if record.status == ProcessingStatus.PENDING:
            progress_percentage = 0
        elif record.status == ProcessingStatus.PROCESSING:
            # 처리 시간 기반 진행률 추정 (최대 5분 기준)
            if record.sent_to_workflow_at:
                elapsed = (datetime.now() - record.sent_to_workflow_at).total_seconds()
                progress_percentage = min(int((elapsed / 300) * 100), 90)  # 최대 90%
            else:
                progress_percentage = 10
        elif record.status in [
            ProcessingStatus.COMPLETED,
            ProcessingStatus.FAILED,
            ProcessingStatus.TIMEOUT,
        ]:
            progress_percentage = 100

        # 예상 완료 시간 계산
        estimated_completion_time = None
        if record.status == ProcessingStatus.PROCESSING and record.sent_to_workflow_at:
            # 평균 처리 시간 기준 예상 (기본 5분)
            estimated_completion_time = record.sent_to_workflow_at + timedelta(
                minutes=5
            )

        return ProcessingStatusResponse(
            id=record.id,
            status=record.status,
            created_at=record.created_at,
            completed_at=record.completed_at,  # completed_at 필드 추가
            progress_percentage=progress_percentage,
            estimated_completion_time=estimated_completion_time,
            result_data=record.result_data,
            error_message=record.error_message,
        )

    def get_processing_list(
        self,
        page: int = 1,
        size: int = 20,
        status_filter: ProcessingStatus | None = None,
    ) -> ProcessingListResponse:
        """
        처리 목록 조회

        Args:
            page: 페이지 번호
            size: 페이지 크기
            status_filter: 상태 필터

        Returns:
            처리 목록
        """
        # 필터링
        records = list(self._processing_records.values())
        if status_filter:
            records = [r for r in records if r.status == status_filter]

        # 최신 순 정렬
        records.sort(key=lambda x: x.created_at, reverse=True)

        # 페이징
        start_idx = (page - 1) * size
        end_idx = start_idx + size
        page_records = records[start_idx:end_idx]

        # 응답 모델로 변환
        items = []
        for record in page_records:
            status_response = self.get_processing_status(record.id)
            if status_response:
                items.append(status_response)

        return ProcessingListResponse(
            total=len(records), items=items, page=page, size=size
        )

    def cleanup_old_records(self, days: int = 7) -> int:
        """
        오래된 처리 기록 정리

        Args:
            days: 보관 기간 (일)

        Returns:
            정리된 레코드 수
        """
        cutoff_date = datetime.now() - timedelta(days=days)

        old_ids = [
            record_id
            for record_id, record in self._processing_records.items()
            if record.created_at < cutoff_date
        ]

        for record_id in old_ids:
            del self._processing_records[record_id]

        logger.info(f"오래된 처리 기록 정리 완료: {len(old_ids)}개")
        return len(old_ids)

    def get_processing_stats(self) -> dict[str, Any]:
        """
        처리 통계 조회

        Returns:
            처리 통계 정보
        """
        records = list(self._processing_records.values())

        stats = {
            "total": len(records),
            "by_status": {},
            "avg_processing_time": 0,
            "success_rate": 0,
        }

        # 상태별 통계
        for status in ProcessingStatus:
            count = len([r for r in records if r.status == status])
            stats["by_status"][status.value] = count

        # 완료된 요청들의 평균 처리 시간
        completed_records = [
            r
            for r in records
            if r.status == ProcessingStatus.COMPLETED and r.total_processing_time
        ]

        if completed_records:
            avg_time = sum(r.total_processing_time for r in completed_records) / len(
                completed_records
            )
            stats["avg_processing_time"] = round(avg_time, 2)

        # 성공률 계산
        finished_records = [
            r
            for r in records
            if r.status
            in [
                ProcessingStatus.COMPLETED,
                ProcessingStatus.FAILED,
                ProcessingStatus.TIMEOUT,
            ]
        ]

        if finished_records:
            success_count = len(
                [r for r in finished_records if r.status == ProcessingStatus.COMPLETED]
            )
            stats["success_rate"] = round(
                (success_count / len(finished_records)) * 100, 1
            )

        return stats


# 전역 서비스 인스턴스
workflow_service = WorkflowProcessingService()
