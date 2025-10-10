/**
 * 문서 변환 커스텀 훅
 */

import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ConversionResult } from '../types/documentConversion';
import { convertDocument } from '../lib/documentConversionApi';

type ConversionStage = 'uploading' | 'processing' | 'completing' | 'completed';

interface UseDocumentConversionOptions {
  onConversionComplete?: (result: ConversionResult) => void;
  onConversionError?: (error: string) => void;
}

export const useDocumentConversion = (
  options: UseDocumentConversionOptions = {}
) => {
  const [isConverting, setIsConverting] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [conversionStage, setConversionStage] =
    useState<ConversionStage>('uploading');

  const { onConversionComplete, onConversionError } = options;

  const validateFile = useCallback((file: File): string | null => {
    // 파일 크기 검증 (50MB)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return `파일 크기가 50MB를 초과합니다. (현재: ${(file.size / 1024 / 1024).toFixed(2)}MB)`;
    }

    // 파일 확장자 검증
    const supportedExtensions = [
      '.pdf',
      '.docx',
      '.pptx',
      '.xlsx',
      '.html',
      '.htm',
      '.csv',
      '.txt',
      '.md',
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.bmp',
      '.tiff',
      '.tif',
    ];
    const fileExtension = file.name
      .toLowerCase()
      .substring(file.name.lastIndexOf('.'));

    if (!supportedExtensions.includes(fileExtension)) {
      return `지원하지 않는 파일 형식입니다. (${fileExtension})`;
    }

    return null;
  }, []);

  const convertFile = useCallback(
    async (file: File) => {
      // 파일 검증
      const validationError = validateFile(file);
      if (validationError) {
        toast.error(validationError);
        onConversionError?.(validationError);
        return;
      }

      setIsConverting(true);
      setConversionProgress(0);
      setCurrentFile(file);
      setConversionStage('uploading');

      try {
        // 파일 유형별 예상 처리 시간 계산
        const fileSize = file.size / (1024 * 1024); // MB
        const isImage = file.type.startsWith('image/');
        const isPDF = file.type === 'application/pdf';

        // 단계별 진행률 시뮬레이션
        let currentProgress = 0;

        // 1단계: 업로드 (0-30%)
        setConversionStage('uploading');
        const uploadInterval = setInterval(() => {
          currentProgress += Math.random() * 8 + 2;
          if (currentProgress >= 30) {
            currentProgress = 30;
            clearInterval(uploadInterval);
            setConversionStage('processing');
          }
          setConversionProgress(currentProgress);
        }, 150);

        // API 호출 시작
        const conversionPromise = convertDocument(file);

        // 2단계: 처리 중 (30-90%)
        setTimeout(() => {
          const processingInterval = setInterval(() => {
            currentProgress += Math.random() * 6 + 1;

            // 파일 유형별 속도 조정
            if (isImage) currentProgress += 2; // 이미지는 빠르게
            if (isPDF && fileSize > 5) currentProgress += 0.5; // 큰 PDF는 천천히

            if (currentProgress >= 90) {
              currentProgress = 90;
              clearInterval(processingInterval);
              setConversionStage('completing');
            }
            setConversionProgress(currentProgress);
          }, 200);
        }, 1000);

        const result = await conversionPromise;

        // 3단계: 완료 (90-100%)
        setConversionStage('completing');
        const completingInterval = setInterval(() => {
          currentProgress += 2;
          if (currentProgress >= 100) {
            currentProgress = 100;
            clearInterval(completingInterval);
            setConversionStage('completed');
          }
          setConversionProgress(currentProgress);
        }, 100);

        setTimeout(() => {
          clearInterval(completingInterval);
          setConversionProgress(100);
          setConversionStage('completed');

          // 성공 메시지
          toast.success(`${file.name} 변환이 완료되었습니다!`);

          // 콜백 호출
          onConversionComplete?.(result);
        }, 500);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : '알 수 없는 오류가 발생했습니다.';
        console.error('Document conversion failed:', error);

        toast.error(`변환 실패: ${errorMessage}`);
        onConversionError?.(errorMessage);
      } finally {
        setIsConverting(false);
        setCurrentFile(null);

        // 진행률 초기화 (약간의 지연 후)
        setTimeout(() => {
          setConversionProgress(0);
        }, 1000);
      }
    },
    [validateFile, onConversionComplete, onConversionError]
  );

  return {
    convertFile,
    isConverting,
    conversionProgress,
    currentFile,
    conversionStage,
  };
};
