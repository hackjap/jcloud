"""WorkflowProcessingService 단위 테스트."""

from __future__ import annotations

from datetime import datetime, timedelta

from app.models.workflow_processing import (
    ProcessingStatus,
    WorkflowProcessingRequest,
)
from app.services.workflow_processing_service import WorkflowProcessingService


def make_request(filename: str = 'sample.md') -> WorkflowProcessingRequest:
    return WorkflowProcessingRequest(
        filename=filename,
        title='Sample',
        markdown='# Document',
        processing_time=1.2,
        file_size=1024,
        metadata={'source': 'test'},
    )


def test_create_processing_request_with_duplicate_detection():
    """중복 키가 동일하면 기존 처리 ID를 재사용한다."""
    service = WorkflowProcessingService()
    duplicate_key = 'file:hash'

    first = service.create_processing_request_with_duplicate_check(
        duplicate_key, lambda: make_request()
    )
    assert first['is_duplicate'] is False
    processing_id = first['processing_id']

    second = service.create_processing_request_with_duplicate_check(
        duplicate_key, lambda: make_request()
    )
    assert second['is_duplicate'] is True
    assert second['processing_id'] == processing_id
    assert second['status'] == ProcessingStatus.PENDING


def test_update_processing_result_and_status_lookup():
    """처리 상태 업데이트 후 조회/통계 계산이 가능한지 확인."""
    service = WorkflowProcessingService()
    processing_id = service.create_processing_request(make_request())

    # 전송 완료 표시
    assert service.mark_sent_to_workflow(processing_id) is True

    # 결과 업데이트
    assert service.update_processing_result(
        processing_id,
        ProcessingStatus.COMPLETED,
        result_data={'token_count': 10},
        workflow_processing_time=2.5,
    )

    status = service.get_processing_status(processing_id)
    assert status is not None
    assert status.status == ProcessingStatus.COMPLETED
    assert status.result_data == {'token_count': 10}
    assert status.progress_percentage == 100

    stats = service.get_processing_stats()
    assert stats['total'] == 1
    assert stats['by_status'][ProcessingStatus.COMPLETED.value] == 1
    assert stats['success_rate'] == 100.0


def test_cleanup_old_records():
    """보관 기간을 초과한 기록이 정리되는지 검증."""
    service = WorkflowProcessingService()
    processing_id = service.create_processing_request(make_request())

    # 기록의 생성 시간을 과거로 조정
    record = service._processing_records[processing_id]
    record.created_at = datetime.now() - timedelta(days=10)

    removed = service.cleanup_old_records(days=7)
    assert removed == 1
    assert processing_id not in service._processing_records
