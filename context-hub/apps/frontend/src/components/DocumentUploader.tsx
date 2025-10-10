/**
 * 문서 업로더 컴포넌트 - 레이아웃 패딩 및 넘침 방지 적용 (단일 정의)
 */

import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle, Sparkles } from 'lucide-react';
import { ConversionResult } from '../types/documentConversion';
import { useDocumentConversion } from '../hooks/useDocumentConversion';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { CircularProgress } from './ui/circular-progress';
import { StageIndicator } from './ui/stage-indicator';

interface DocumentUploaderProps {
  onConversionComplete: (result: ConversionResult) => void;
  className?: string;
  disabled?: boolean;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  onConversionComplete,
  className = '',
  disabled = false,
}) => {
  const {
    convertFile,
    isConverting,
    conversionProgress,
    currentFile,
    conversionStage,
  } = useDocumentConversion({ onConversionComplete });

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0 && !disabled) {
        convertFile(acceptedFiles[0]);
      }
    },
    [convertFile, disabled]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      accept: {
        'application/pdf': ['.pdf'],
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          ['.docx'],
        'application/vnd.openxmlformats-officedocument.presentationml.presentation':
          ['.pptx'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
          '.xlsx',
        ],
        'text/html': ['.html', '.htm'],
        'text/csv': ['.csv'],
        'text/plain': ['.txt'],
        'text/markdown': ['.md'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/png': ['.png'],
        'image/gif': ['.gif'],
        'image/bmp': ['.bmp'],
        'image/tiff': ['.tiff', '.tif'],
        'image/webp': ['.webp'],
      },
      maxFiles: 1,
      maxSize: 50 * 1024 * 1024, // 50MB
      disabled: disabled || isConverting,
    });

  return (
    <div className={`h-full w-full ${className}`}>
      {isConverting ? (
        <div className="h-full w-full flex flex-col p-4 md:p-6">
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md w-full">
              <div className="relative mb-6">
                <CircularProgress
                  value={conversionProgress}
                  size={120}
                  strokeWidth={8}
                  color={conversionStage === 'completed' ? 'green' : 'blue'}
                  className="mx-auto"
                >
                  <div className="text-center">
                    <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full mb-2 mx-auto">
                      <Sparkles className="w-6 h-6 text-white animate-pulse" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {Math.round(conversionProgress)}%
                    </div>
                    <div className="text-xs text-gray-500">완료</div>
                  </div>
                </CircularProgress>
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                문서 변환 중...
              </h3>
              <p className="text-gray-600 mb-6">
                <span className="font-medium text-blue-600">
                  {currentFile?.name}
                </span>{' '}
                파일을 마크다운으로 변환하고 있습니다.
              </p>

              <StageIndicator currentStage={conversionStage} className="mb-6" />

              <div className="space-y-3 mb-6">
                <Progress value={conversionProgress} className="w-full h-2" />
                <div className="flex justify-between text-xs text-gray-500">
                  <span>시작</span>
                  <span className="font-medium">
                    {Math.round(conversionProgress)}% 완료
                  </span>
                  <span>완료</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-full w-full flex flex-col p-4 md:p-6">
          <div
            {...getRootProps()}
            className={`
              w-full h-full border-2 border-dashed rounded-lg transition-colors cursor-pointer
              flex flex-col items-center justify-center p-8 overflow-hidden box-border
              ${
                isDragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
              }
              ${disabled || isConverting ? 'cursor-not-allowed opacity-50' : ''}
            `}
          >
            <input {...getInputProps()} />

            <div className="text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="h-6 w-6 text-gray-400" />
              </div>

              <h3 className="text-base font-medium text-gray-900 mb-2">
                파일을 드래그하여 놓거나 클릭하여 선택하세요
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                PDF, DOCX, PPTX, XLSX, HTML, CSV, JPG, PNG 파일을 지원합니다
              </p>
              <p className="text-xs text-gray-400 mb-6">최대 파일 크기: 50MB</p>

              <div className="grid grid-cols-4 gap-2 mb-6 max-w-xs mx-auto">
                {[
                  { name: 'PDF', icon: FileText, color: 'text-red-500' },
                  { name: 'DOCX', icon: FileText, color: 'text-blue-500' },
                  { name: 'PPTX', icon: FileText, color: 'text-orange-500' },
                  { name: 'XLSX', icon: FileText, color: 'text-green-500' },
                  { name: 'HTML', icon: FileText, color: 'text-purple-500' },
                  { name: 'CSV', icon: FileText, color: 'text-gray-500' },
                  { name: 'JPG', icon: FileText, color: 'text-pink-500' },
                  { name: 'PNG', icon: FileText, color: 'text-indigo-500' },
                ].map(({ name, icon: Icon, color }) => (
                  <div
                    key={name}
                    className="flex flex-col items-center p-2 bg-white rounded-md border border-gray-200 shadow-sm"
                  >
                    <Icon className={`h-4 w-4 mb-1 ${color}`} />
                    <span className="text-xs font-medium text-gray-700">
                      {name}
                    </span>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
                disabled={disabled || isConverting}
              >
                파일 선택
              </Button>
            </div>
          </div>

          {fileRejections.length > 0 && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-700 mb-2">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">파일 업로드 오류</span>
              </div>
              <ul className="text-sm text-red-600 space-y-1">
                {fileRejections.map(({ file, errors }) => (
                  <li key={file.name}>
                    <strong>{file.name}</strong>:
                    {errors.map(error => (
                      <span key={error.code} className="ml-1">
                        {error.code === 'file-too-large' &&
                          '파일 크기가 50MB를 초과합니다.'}
                        {error.code === 'file-invalid-type' &&
                          '지원하지 않는 파일 형식입니다.'}
                        {error.code === 'too-many-files' &&
                          '파일을 하나만 선택해주세요.'}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
