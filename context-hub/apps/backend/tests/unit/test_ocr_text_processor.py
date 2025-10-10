"""
OCR 텍스트 프로세서 테스트
"""

import pytest
from app.utils.ocr_text_processor import OCRTextProcessor


class TestOCRTextProcessor:
    """OCR 텍스트 프로세서 테스트 클래스"""

    def setup_method(self):
        """각 테스트 메서드 실행 전 설정"""
        self.processor = OCRTextProcessor()

    def test_process_empty_text(self):
        """
        Given: 빈 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 기본 제목과 메시지가 포함된 마크다운이 반환되어야 함
        """
        # Given
        raw_text = ""
        filename = "test_image.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        assert "# test image" in result
        assert "텍스트를 추출하지 못했습니다" in result

    def test_process_simple_header_with_numbers(self):
        """
        Given: 번호가 있는 헤더가 포함된 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 적절한 마크다운 헤더로 변환되어야 함
        """
        # Given
        raw_text = """1. 실수계의 최소상계 성질

실수계에는 덧셈과 곱셈이라는 이항연산이 정의되어 있으며, 실수의 크기를 비교하는 순서관계도 정의
되어 있다."""
        filename = "math_book.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        assert "# 실수계의 최소상계 성질" in result
        assert "실수계에는 덧셈과 곱셈이라는" in result
        # 번호 표기는 제거되어야 함
        assert "1. 실수계의" not in result

    def test_process_korean_bullet_headers(self):
        """
        Given: 한글 불릿 포인트가 있는 헤더가 포함된 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 적절한 마크다운 헤더로 변환되어야 함
        """
        # Given
        raw_text = """시작하는 이야기
미적분학을 공부하기 위한 준비

■ 상계의 예를 살펴보자.
(1) A = {1, 2, 3}이라면, 3 이상인 실수가 모두 A의 상계이다.
(2) B = {x∈Q | 0 < x < 2}라면, 2 이상인 실수가 모두 B의 상계이다."""
        filename = "document.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        lines = result.split('\n')
        # 대제목이 있어야 함
        assert any("# 시작하는 이야기" in line for line in lines)
        # 부제목이 있어야 함 (실제 동작에 따라 ## 레벨)
        assert any("## 미적분학을 공부하기 위한 준비" in line for line in lines)
        # 불릿 헤더가 변환되어야 함
        assert any("상계의 예를 살펴보자" in line for line in lines)
        # 불릿 기호는 제거되어야 함
        assert "■" not in result

    def test_process_mixed_content_structure(self):
        """
        Given: 제목, 부제목, 본문이 혼재된 복잡한 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 올바른 헤더 레벨 구조로 변환되어야 함
        """
        # Given
        raw_text = """MATHEMATICS TEXTBOOK

Chapter 1: Sets and Functions

1.1 Basic Concepts
Set theory forms the foundation of modern mathematics.

1.2 Functions and Relations
A function is a relation between sets.

2. Advanced Topics
This section covers advanced mathematical concepts."""
        filename = "textbook.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        lines = result.split('\n')
        
        # 헤더 레벨이 올바르게 정규화되어야 함
        # 대제목 (첫 번째 의미있는 줄)
        assert any("# MATHEMATICS TEXTBOOK" in line for line in lines)
        # 챕터 제목
        assert any("## Chapter 1: Sets and Functions" in line for line in lines)
        # 하위 섹션들
        assert any("### Basic Concepts" in line for line in lines)
        assert any("### Functions and Relations" in line for line in lines)
        assert any("## Advanced Topics" in line for line in lines)

    def test_exclude_noise_content(self):
        """
        Given: 페이지 번호, 빈 줄 등 노이즈가 포함된 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 노이즈는 제거되고 의미있는 내용만 남아야 함
        """
        # Given
        raw_text = """
        
1. Introduction

This is the main content.


10


More content here.

---

2. Next Section
Additional information.

        """
        filename = "document.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        # 페이지 번호나 구분선은 제거되어야 함
        assert "10" not in result.split('\n')  # 단독 숫자 줄 제거
        assert "---" not in result  # 구분선 제거
        # 의미있는 내용은 남아있어야 함
        assert "# Introduction" in result  # 첫 번째 헤더는 # 레벨
        assert "This is the main content" in result
        assert "## Next Section" in result

    def test_header_level_normalization(self):
        """
        Given: 불규칙한 헤더 레벨이 있는 텍스트가 주어졌을 때
        When: OCR 텍스트를 처리하면
        Then: 헤더 레벨이 1부터 연속적으로 정규화되어야 함
        """
        # Given
        raw_text = """Main Title

3. Third Level Header
Some content here.

5. Another Third Level
More content.

1. First in sequence
Content."""
        filename = "document.png"
        
        # When
        result = self.processor.process_ocr_text(raw_text, filename)
        
        # Then
        lines = result.split('\n')
        
        # 대제목이 # 레벨이어야 함
        assert any("# Main Title" in line for line in lines)
        # 나머지 헤더들이 ## 레벨로 정규화되어야 함
        assert any("## Third Level Header" in line for line in lines)
        assert any("## Another Third Level" in line for line in lines)
        assert any("## First in sequence" in line for line in lines)
