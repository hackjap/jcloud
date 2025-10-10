import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  X,
  FileText,
  FileCode,
  Image as ImageIcon,
  Table as TableIcon,
  Sparkles,
  Check,
} from 'lucide-react';
import { ConversionResult } from '../types/documentConversion';
import { useDocumentConversion } from '../hooks/useDocumentConversion';
import { CircularProgress } from './ui/circular-progress';
import { StageIndicator } from './ui/stage-indicator';

type FileUploadModalProps = {
  open: boolean;
  onClose: () => void;
  onConversionComplete: (result: ConversionResult) => void;
  accept?: string;
  title?: string;
  maxInfo?: string;
  autoCloseOnSelect?: boolean;
  maxBytes?: number;
  showGuide?: boolean;
  enableDocumentConversion?: boolean;
};

// 지원하는 파일 형식 상수
const TEXT_FILE_TYPES = [
  {
    key: 'md',
    label: 'MD',
    color: 'text-blue-600 border-blue-200 bg-blue-50',
    icon: 'file' as const,
  },
  {
    key: 'markdown',
    label: 'MARKDOWN',
    color: 'text-blue-600 border-blue-200 bg-blue-50',
    icon: 'file' as const,
  },
  {
    key: 'txt',
    label: 'TXT',
    color: 'text-blue-600 border-blue-200 bg-blue-50',
    icon: 'file' as const,
  },
];

const DOCUMENT_FILE_TYPES = [
  {
    key: 'pdf',
    label: 'PDF',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'file' as const,
  },
  {
    key: 'docx',
    label: 'DOCX',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'file' as const,
  },
  {
    key: 'pptx',
    label: 'PPTX',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'file' as const,
  },
  {
    key: 'xlsx',
    label: 'XLSX',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'table' as const,
  },
  {
    key: 'html',
    label: 'HTML',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'code' as const,
  },
  {
    key: 'csv',
    label: 'CSV',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'table' as const,
  },
  {
    key: 'jpg',
    label: 'JPG',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'image' as const,
  },
  {
    key: 'png',
    label: 'PNG',
    color: 'text-emerald-600 border-emerald-200 bg-emerald-50',
    icon: 'image' as const,
  },
];

export default function FileUploadModal({
  open,
  onClose,
  onConversionComplete,
  accept = '.md,.markdown,.txt,.pdf,.docx,.pptx,.xlsx,.html,.htm,.csv,.jpg,.jpeg,.png,.gif,.bmp,.tiff,.tif,.webp',
  title = '파일 업로드',
  maxInfo = '최대 50MB',
  autoCloseOnSelect = true,
  maxBytes = 50 * 1024 * 1024,
  showGuide = false,
  enableDocumentConversion = false,
}: FileUploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completionData, setCompletionData] = useState<ConversionResult | null>(
    null
  );

  // 문서 변환 기능
  const {
    convertFile,
    isConverting,
    conversionProgress,
    currentFile,
    conversionStage,
  } = useDocumentConversion({
    onConversionComplete: (result: ConversionResult) => {
      // 성공 애니메이션 표시 (처리 상태는 유지)
      setIsSuccess(true);
      setShowSuccessAnimation(true);

      // 완료 데이터 저장 (버튼 클릭 시 즉시 사용)
      setCompletionData(result);

      // 4초 후 자동 완료 (사용자가 버튼을 누르지 않은 경우)
      timeoutRef.current = setTimeout(() => {
        onConversionComplete(result);
        if (autoCloseOnSelect) {
          setTimeout(() => {
            onClose();
            // 상태 초기화
            setIsSuccess(false);
            setShowSuccessAnimation(false);
            setIsProcessing(false);
            setCompletionData(null);
          }, 200);
        }
      }, 4000);
    },
  });

  // Close on ESC for better UX (keep hook order stable)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // 모달이 열릴 때마다 상태 초기화
  useEffect(() => {
    if (open) {
      setIsSuccess(false);
      setShowSuccessAnimation(false);
      setIsDragging(false);
      setIsProcessing(false);
      setCompletionData(null);
      // 기존 timeout 정리
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    }
  }, [open]);

  // 컴포넌트 언마운트 시 timeout 정리
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // 완료 버튼 클릭 시 즉시 완료 처리
  const handleCompleteNow = () => {
    if (!completionData) return;

    // 자동 timeout 취소
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // 즉시 완료 처리
    onConversionComplete(completionData);

    // 모달 닫기
    if (autoCloseOnSelect) {
      setTimeout(() => {
        onClose();
        // 상태 초기화
        setIsSuccess(false);
        setShowSuccessAnimation(false);
        setIsProcessing(false);
        setCompletionData(null);
      }, 200);
    }
  };

  if (!open) return null;

  // 파일 타입에 따른 처리 방법 결정
  const isDocumentFile = (file: File): boolean => {
    const documentExtensions = [
      '.pdf',
      '.docx',
      '.pptx',
      '.xlsx',
      '.html',
      '.htm',
      '.csv',
    ];
    const imageExtensions = [
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.bmp',
      '.tiff',
      '.tif',
      '.webp',
    ];
    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'));

    return (
      documentExtensions.includes(fileExtension) ||
      imageExtensions.includes(fileExtension)
    );
  };

  const isTextFile = (file: File): boolean => {
    const textExtensions = ['.md', '.markdown', '.txt'];
    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'));

    return textExtensions.includes(fileExtension);
  };

  const handleFileProcess = (file: File) => {
    if (file.size > maxBytes) {
      alert('최대 파일 크기 50MB를 초과했습니다.');
      return;
    }

    // 파일 처리 시작 - 처리 상태로 변경
    setIsProcessing(true);

    if (enableDocumentConversion || isDocumentFile(file)) {
      // 문서 변환이 필요한 파일
      convertFile(file);
    } else if (isTextFile(file)) {
      // 텍스트 파일은 직접 읽어서 ConversionResult로 변환
      const reader = new FileReader();
      reader.onload = e => {
        const content = e.target?.result as string;
        const textResult: ConversionResult = {
          markdown: content,
          title: file.name.replace(/\.[^/.]+$/, ''),
          original_filename: file.name,
          file_size: file.size,
          processing_time: 0, // 텍스트 파일은 즉시 처리
          metadata: {
            file_type: 'text',
            encoding: 'utf-8',
          },
        };

        // 성공 애니메이션과 함께
        setIsSuccess(true);
        setShowSuccessAnimation(true);

        // 완료 데이터 저장 (버튼 클릭 시 즉시 사용)
        setCompletionData(textResult);

        // 4초 후 자동 완료 (사용자가 버튼을 누르지 않은 경우)
        timeoutRef.current = setTimeout(() => {
          onConversionComplete(textResult);
          if (autoCloseOnSelect) {
            setTimeout(() => {
              onClose();
              // 상태 초기화
              setIsSuccess(false);
              setShowSuccessAnimation(false);
              setIsProcessing(false);
              setCompletionData(null);
            }, 200);
          }
        }, 4000);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      // 기타 파일은 문서 변환 시도
      convertFile(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // reset input so selecting same file can retrigger change
    e.currentTarget.value = '';
    handleFileProcess(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    handleFileProcess(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
      aria-hidden
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="
          relative w-full max-w-3xl
          bg-white
          rounded-xl shadow-2xl 
          max-h-[90vh] overflow-hidden
        "
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-upload-modal-title"
        aria-describedby="file-upload-modal-desc"
        onClick={e => e.stopPropagation()}
      >
        {/* Enhanced Header */}
        <div className="relative">
          {/* Background Gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/50 border-b border-emerald-100/50"></div>

          <div className="relative flex items-center justify-between p-6">
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shadow-sm">
                <Upload className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <h2
                  id="file-upload-modal-title"
                  className="text-2xl font-bold text-gray-900 tracking-tight leading-tight"
                >
                  {title}
                </h2>
                <p className="text-base text-gray-600 font-medium mt-1">
                  클릭하거나 드래그하여 파일을 업로드하세요
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="
                h-8 w-8 p-0 
                hover:bg-white/80 
                transition-colors
                rounded-lg
                flex items-center justify-center
                focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2
              "
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {isConverting || showSuccessAnimation || isProcessing ? (
            // 변환 중 또는 성공 상태 UI
            <div className="flex flex-col items-center justify-center space-y-8 py-12">
              <div className="relative">
                <CircularProgress
                  value={isSuccess ? 100 : conversionProgress}
                  size={160}
                  strokeWidth={10}
                  color={
                    isSuccess
                      ? 'green'
                      : conversionStage === 'completed'
                        ? 'green'
                        : 'blue'
                  }
                  className="mx-auto"
                >
                  <div className="text-center">
                    <motion.div
                      className={`flex items-center justify-center w-16 h-16 rounded-full mb-3 mx-auto ${
                        isSuccess
                          ? 'bg-gradient-to-br from-green-500 to-green-600'
                          : 'bg-gradient-to-br from-emerald-500 to-emerald-600'
                      }`}
                      animate={
                        isSuccess
                          ? {
                              scale: [1, 1.2, 1],
                              rotate: [0, 360],
                            }
                          : {}
                      }
                      transition={
                        isSuccess
                          ? {
                              duration: 0.8,
                              times: [0, 0.5, 1],
                              ease: 'easeInOut',
                            }
                          : {}
                      }
                    >
                      {isSuccess ? (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{
                            delay: 0.3,
                            duration: 0.5,
                            type: 'spring',
                            stiffness: 300,
                          }}
                        >
                          <Check className="w-8 h-8 text-white" />
                        </motion.div>
                      ) : (
                        <Sparkles className="w-8 h-8 text-white animate-pulse" />
                      )}
                    </motion.div>
                    <motion.div
                      className="text-3xl font-bold text-gray-900"
                      animate={
                        isSuccess
                          ? {
                              scale: [1, 1.1, 1],
                              color: ['#111827', '#16A34A', '#111827'],
                            }
                          : {}
                      }
                      transition={
                        isSuccess
                          ? {
                              duration: 0.6,
                              times: [0, 0.5, 1],
                            }
                          : {}
                      }
                    >
                      {isSuccess ? 100 : Math.round(conversionProgress)}%
                    </motion.div>
                    <motion.div
                      className="text-sm text-gray-500"
                      animate={
                        isSuccess
                          ? {
                              color: ['#6B7280', '#16A34A', '#6B7280'],
                            }
                          : {}
                      }
                      transition={
                        isSuccess
                          ? {
                              duration: 0.6,
                              delay: 0.2,
                            }
                          : {}
                      }
                    >
                      {isSuccess ? '완료!' : '완료'}
                    </motion.div>
                  </div>
                </CircularProgress>
              </div>

              <div className="text-center space-y-4 max-w-md">
                <motion.h3
                  className="text-2xl font-bold text-gray-900"
                  animate={
                    isSuccess
                      ? {
                          color: ['#111827', '#16A34A', '#111827'],
                        }
                      : {}
                  }
                  transition={
                    isSuccess
                      ? {
                          duration: 0.8,
                          delay: 0.4,
                        }
                      : {}
                  }
                >
                  {isSuccess
                    ? '변환 완료!'
                    : currentFile && isDocumentFile(currentFile)
                      ? '문서 변환 중...'
                      : '파일 처리 중...'}
                </motion.h3>
                <motion.p
                  className="text-gray-600"
                  animate={
                    isSuccess
                      ? {
                          y: [0, -5, 0],
                          opacity: [1, 0.8, 1],
                        }
                      : {}
                  }
                  transition={
                    isSuccess
                      ? {
                          duration: 0.6,
                          delay: 0.6,
                        }
                      : {}
                  }
                >
                  <span
                    className={`font-medium ${isSuccess ? 'text-green-600' : 'text-emerald-600'}`}
                  >
                    {currentFile?.name}
                  </span>{' '}
                  {isSuccess
                    ? '파일이 성공적으로 처리되었습니다!'
                    : currentFile && isDocumentFile(currentFile)
                      ? '파일을 마크다운으로 변환하고 있습니다.'
                      : '파일을 처리하고 있습니다.'}
                </motion.p>

                {!isSuccess && (
                  <StageIndicator
                    currentStage={conversionStage}
                    className="mt-8"
                  />
                )}

                <motion.div
                  className={`${
                    isSuccess
                      ? 'bg-green-50 border border-green-200'
                      : 'bg-emerald-50 border border-emerald-200'
                  } rounded-lg p-4 mt-6`}
                  animate={
                    isSuccess
                      ? {
                          backgroundColor: ['#ecfdf5', '#dcfce7', '#ecfdf5'],
                          borderColor: ['#d1fae5', '#bbf7d0', '#d1fae5'],
                        }
                      : {}
                  }
                  transition={
                    isSuccess
                      ? {
                          duration: 1.0,
                          delay: 0.8,
                        }
                      : {}
                  }
                >
                  <div
                    className={`text-sm ${isSuccess ? 'text-green-700' : 'text-emerald-700'} space-y-1`}
                  >
                    <motion.p
                      className="font-medium"
                      animate={
                        isSuccess
                          ? {
                              scale: [1, 1.05, 1],
                            }
                          : {}
                      }
                      transition={
                        isSuccess
                          ? {
                              duration: 0.5,
                              delay: 1.0,
                            }
                          : {}
                      }
                    >
                      {isSuccess
                        ? '파일 처리가 완료되었습니다!'
                        : currentFile && isDocumentFile(currentFile)
                          ? '문서 변환 진행 중...'
                          : '파일 처리 진행 중...'}
                    </motion.p>
                    <motion.p
                      className={
                        isSuccess ? 'text-green-600' : 'text-emerald-600'
                      }
                      initial={isSuccess ? { opacity: 0, y: 10 } : {}}
                      animate={isSuccess ? { opacity: 1, y: 0 } : {}}
                      transition={
                        isSuccess
                          ? {
                              duration: 0.5,
                              delay: 1.2,
                            }
                          : {}
                      }
                    >
                      {isSuccess
                        ? '4초 후 컨텍스트 생성 페이지로 자동 이동됩니다...'
                        : `잠시만 기다려주세요. ${currentFile && isDocumentFile(currentFile) ? '문서 크기에 따라 시간이 소요될 수 있습니다.' : '파일 크기에 따라 시간이 소요될 수 있습니다.'}`}
                    </motion.p>
                  </div>
                </motion.div>
              </div>
            </div>
          ) : (
            // 기본 업로드 UI
            <div className="space-y-6">
              {/* Upload Area Section */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-emerald-50/30">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Upload className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">파일 업로드</h3>
                  </div>
                </div>
                <div className="p-6">
                  <div
                    className={`
                  relative
                  border-2 border-dashed border-emerald-300
                  rounded-xl p-8
                  bg-emerald-50/50
                  ${!(isConverting || isProcessing) ? 'hover:border-emerald-400 hover:bg-emerald-100/50 cursor-pointer hover:scale-[1.01]' : 'opacity-50 cursor-not-allowed'}
                  transition-all duration-300
                  group
                  outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2
                  min-h-[200px]
                  flex flex-col items-center justify-center
                `}
                    onDragOver={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!(isConverting || isProcessing)) setIsDragging(true);
                    }}
                    onDragEnter={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!(isConverting || isProcessing)) setIsDragging(true);
                    }}
                    onDragLeave={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!(isConverting || isProcessing)) setIsDragging(false);
                    }}
                    onDrop={e => {
                      if (!(isConverting || isProcessing)) {
                        handleDrop(e);
                      } else {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                  >
                    <input
                      ref={inputRef}
                      type="file"
                      accept={accept}
                      onChange={handleChange}
                      disabled={isConverting || isProcessing}
                      className={`absolute inset-0 w-full h-full opacity-0 ${!(isConverting || isProcessing) ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                    />

                    <div className="text-center space-y-4">
                      <div
                        className="
                      w-16 h-16 mx-auto
                      bg-gradient-to-br from-emerald-600 to-emerald-700
                      rounded-2xl
                      flex items-center justify-center
                      shadow-lg
                      group-hover:scale-110 group-hover:rotate-3
                      transition-all duration-400
                    "
                      >
                        <Upload className="w-8 h-8 text-white" />
                      </div>

                      <div className="space-y-2">
                        <p className="font-semibold text-gray-900 text-lg">
                          파일을 선택하거나 드래그하세요
                        </p>
                        <p className="text-sm text-gray-600">
                          모든 파일 형식을 지원합니다
                          <br />
                          <span className="text-xs text-blue-600">
                            텍스트 파일: 직접 읽기 • 문서 파일: 자동 변환
                          </span>
                        </p>
                        <p className="text-xs text-emerald-700 font-medium">
                          {maxInfo}
                        </p>
                      </div>
                    </div>
                    {isDragging && (
                      <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-emerald-500 bg-emerald-100/90 backdrop-blur-sm">
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center">
                            <div className="w-16 h-16 mx-auto mb-3 bg-emerald-600 rounded-2xl flex items-center justify-center animate-pulse">
                              <Upload className="w-8 h-8 text-white" />
                            </div>
                            <p className="text-lg font-bold text-emerald-700">
                              파일을 놓으세요!
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Supported File Types Section */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-blue-50/30">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                      <span className="text-lg">📋</span>
                    </div>
                    <h3 className="font-semibold text-gray-900">
                      지원 파일 형식
                    </h3>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  {/* 텍스트 파일 (직접 읽기) */}
                  <div>
                    <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      텍스트 파일 (직접 읽기)
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      {TEXT_FILE_TYPES.map(({ key, label, color }) => (
                        <div
                          key={key}
                          className={`
                          flex flex-col items-center justify-center gap-2
                          rounded-lg border ${color}
                          px-3 py-3 text-sm font-medium
                          shadow-sm hover:shadow-md
                          transition-all duration-200
                          transform hover:scale-105
                        `}
                        >
                          <FileText className="w-5 h-5" />
                          <span className="text-center leading-tight">
                            {label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 문서 파일 (자동 변환) */}
                  <div>
                    <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                      문서 파일 (자동 변환)
                    </h4>
                    <div className="grid grid-cols-4 gap-3">
                      {DOCUMENT_FILE_TYPES.map(
                        ({ key, label, color, icon }) => (
                          <div
                            key={key}
                            className={`
                          flex flex-col items-center justify-center gap-2
                          rounded-lg border ${color}
                          px-3 py-3 text-sm font-medium
                          shadow-sm hover:shadow-md
                          transition-all duration-200
                          transform hover:scale-105
                        `}
                          >
                            {icon === 'code' && (
                              <FileCode className="w-5 h-5" />
                            )}
                            {icon === 'image' && (
                              <ImageIcon className="w-5 h-5" />
                            )}
                            {icon === 'table' && (
                              <TableIcon className="w-5 h-5" />
                            )}
                            {(!icon || icon === 'file') && (
                              <FileText className="w-5 h-5" />
                            )}
                            <span className="text-center leading-tight">
                              {label}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
              {/* Upload Tips Section - Only show when showGuide is true */}
              {showGuide && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 bg-amber-50/30">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                        <span className="text-lg">💡</span>
                      </div>
                      <h3 className="font-semibold text-gray-900">업로드 팁</h3>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <ul className="text-sm text-amber-700 space-y-2">
                        <li className="flex items-start gap-2">
                          <span className="text-amber-600 mt-1">•</span>
                          <span>
                            드래그 앤 드롭으로 빠르게 업로드할 수 있습니다
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-amber-600 mt-1">•</span>
                          <span>
                            텍스트 파일(.md, .txt)은 즉시 읽어서 에디터에
                            반영됩니다
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-amber-600 mt-1">•</span>
                          <span>
                            문서 파일(PDF, Word 등)은 자동으로 마크다운으로
                            변환됩니다
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-amber-600 mt-1">•</span>
                          <span>
                            이미지 파일은 OCR을 통해 텍스트를 추출합니다
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-amber-600 mt-1">•</span>
                          <span>표와 차트도 마크다운 형식으로 변환됩니다</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Enhanced Footer */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-50 to-gray-50/50 border-t border-gray-100/50"></div>
          <div className="relative flex flex-col sm:flex-row gap-3 p-6">
            {isSuccess ? (
              // 성공 상태일 때 완료 버튼만 표시
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4, duration: 0.4 }}
                onClick={handleCompleteNow}
                className="
                  w-full px-4 py-2 text-sm font-medium
                  bg-gradient-to-r from-green-600 to-green-700
                  hover:from-green-700 hover:to-green-800
                  text-white
                  rounded-lg shadow-sm
                  transform hover:scale-[1.02] active:scale-[0.98]
                  transition-all duration-200
                  focus:outline-none focus:ring-2 focus:ring-green-400/60 focus:ring-offset-2
                "
              >
                즉시 완료
              </motion.button>
            ) : isConverting || isProcessing ? (
              // 변환 중 또는 처리 중일 때 취소 버튼만 표시
              <button
                onClick={onClose}
                className="
                  w-full px-4 py-2 text-sm font-medium
                  text-gray-700 hover:text-gray-900
                  bg-white hover:bg-gray-50 border-gray-200 border
                  rounded-lg transition-colors duration-150
                  focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2
                "
              >
                {isConverting ? '변환 취소' : '처리 취소'}
              </button>
            ) : (
              // 기본 버튼들
              <>
                <button
                  onClick={onClose}
                  className="
                    flex-1 px-4 py-2 text-sm font-medium
                    text-gray-700 hover:text-gray-900
                    bg-white hover:bg-gray-50 border-gray-200 border
                    rounded-lg transition-colors duration-150
                    focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2
                  "
                >
                  취소
                </button>
                <button
                  onClick={() =>
                    !(isConverting || isProcessing) && inputRef.current?.click()
                  }
                  disabled={isConverting || isProcessing}
                  className={`
                    flex-1 px-4 py-2 text-sm font-medium
                    ${
                      !(isConverting || isProcessing)
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white transform hover:scale-[1.02] active:scale-[0.98]'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }
                    rounded-lg shadow-sm
                    transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2
                  `}
                >
                  파일 선택
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
