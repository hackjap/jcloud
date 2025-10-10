import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { shouldHandleModalKeyboardEvent } from '../utils/keyboardUtils';

interface DeleteConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  contextName?: string;
  isLoading?: boolean;
}

export function DeleteConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = '컨텍스트 삭제',
  description = '이 작업은 되돌릴 수 없습니다.',
  contextName,
  isLoading = false
}: DeleteConfirmDialogProps) {
  // 로컬 클릭 처리 상태 추가 (중복 클릭 방지)
  const [isClicked, setIsClicked] = useState(false);

  // 모달이 열릴 때 body 스크롤 방지
  useEffect(() => {
    if (isOpen) {
      // 현재 스크롤 위치 저장
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      return () => {
        // 원래 위치로 복원
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isOpen]);

  // 모달이 닫힐 때 로컬 상태 리셋
  useEffect(() => {
    if (!isOpen) {
      setIsClicked(false);
    }
  }, [isOpen]);

  // 버튼 비활성화 조건
  const isButtonDisabled = isClicked || isLoading;

  // ESC 키 이벤트 처리
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // ESC 키는 입력 필드에서도 처리되어야 함 (모달 닫기용)
      if (event.key === 'Escape' && isOpen && !isButtonDisabled && shouldHandleModalKeyboardEvent(event.key)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isButtonDisabled]);

  const handleConfirm = () => {
    // 이미 처리 중이거나 로딩 중이면 중단
    if (isButtonDisabled) return;
    
    // 즉시 클릭 상태 설정 (중복 클릭 방지)
    setIsClicked(true);
    
    // 부모 함수 즉시 호출 (async/await 제거)
    onConfirm();
  };

  const handleClose = () => {
    // 로딩 중이면 닫기 방지
    if (isButtonDisabled) return;
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // 오버레이(배경) 클릭 시 모달 닫기 (로딩 중이 아닐 때만)
    if (e.target === e.currentTarget && !isButtonDisabled) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div 
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleOverlayClick}
      style={{ zIndex: 10000 }}
    >
      <div 
        className="
          relative bg-gradient-to-br from-white to-gray-50/80
          rounded-3xl p-8 max-w-md w-full mx-4
          shadow-[0_25px_50px_rgba(0,0,0,0.25)]
          border border-gray-200/60
          backdrop-blur-sm
          transform animate-in fade-in-0 zoom-in-95
          duration-300
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          disabled={isButtonDisabled}
          className="
            absolute top-4 right-4 w-8 h-8
            flex items-center justify-center
            bg-gray-100 hover:bg-gray-200
            text-gray-600 hover:text-gray-800
            rounded-full transition-all duration-200
            transform hover:scale-110
            disabled:opacity-50 disabled:cursor-not-allowed
            disabled:hover:scale-100
          "
        >
          <X className="w-4 h-4" />
        </button>

        {/* Warning Icon */}
        <div className="flex justify-center mb-6">
          <div className="
            w-16 h-16 rounded-2xl
            bg-gradient-to-br from-red-500 to-red-600
            flex items-center justify-center
            shadow-lg transform animate-pulse
          ">
            <AlertTriangle className="w-8 h-8 text-white" />
          </div>
        </div>

        {/* Content */}
        <div className="text-center space-y-4">
          <h3 className="text-xl font-bold text-gray-900">
            {title}
          </h3>
          <p className="text-gray-600 leading-relaxed">
            정말로 {contextName && <span className="font-semibold text-red-600">"{contextName}"</span>} 컨텍스트를 삭제하시겠습니까?
          </p>
          <p className="text-sm text-gray-500">
            {description}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={handleClose}
            disabled={isButtonDisabled}
            className="
              flex-1 px-6 py-3
              bg-gray-100 hover:bg-gray-200
              text-gray-700 hover:text-gray-900
              font-medium rounded-xl
              border border-gray-200 hover:border-gray-300
              shadow-sm hover:shadow-md
              transform hover:scale-[1.02]
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
              disabled:hover:scale-100 disabled:hover:bg-gray-100
            "
          >
            취소
          </button>
          <button
            onClick={handleConfirm}
            disabled={isButtonDisabled}
            className="
              flex-1 px-6 py-3
              bg-gradient-to-r from-red-600 to-red-700
              hover:from-red-700 hover:to-red-800
              text-white font-medium rounded-xl
              shadow-md hover:shadow-lg
              transform hover:scale-[1.02] hover:-rotate-1
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
              disabled:hover:scale-100 disabled:hover:rotate-0
              flex items-center justify-center gap-2
            "
          >
            {isButtonDisabled ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                삭제 중...
              </>
            ) : (
              '삭제'
            )}
          </button>
        </div>
      </div>
    </div>
  );

  // Portal을 사용하여 document.body에 모달 렌더링
  return createPortal(modalContent, document.body);
}