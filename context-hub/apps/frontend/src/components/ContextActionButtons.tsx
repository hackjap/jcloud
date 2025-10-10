import { useState } from 'react';
import { Edit, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';

interface ContextActionButtonsProps {
  contextId: string;
  contextName?: string;
  onEdit: (contextId: string, e: React.MouseEvent) => void;
  onDelete: (contextId: string, e: React.MouseEvent) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline';
  className?: string;
}

export function ContextActionButtons({
  contextId,
  contextName,
  onEdit,
  onDelete,
  size = 'sm',
  variant = 'ghost',
  className = ''
}: ContextActionButtonsProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(contextId, e);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    // 삭제 확인 후 모달을 닫고, 실제 삭제는 부모 컴포넌트에서 처리
    // 이벤트 객체를 생성하여 전달 (라우팅 방지)
    const syntheticEvent = new MouseEvent('click', { bubbles: false, cancelable: true }) as any;
    syntheticEvent.stopPropagation = () => {};
    syntheticEvent.preventDefault = () => {};
    
    onDelete(contextId, syntheticEvent);
    setShowDeleteDialog(false);
  };

  const handleDeleteCancel = () => {
    setShowDeleteDialog(false);
  };

  return (
    <>
      <div className={`flex items-center ${className}`} onClick={(e) => e.stopPropagation()}>
        <Button
          variant={variant}
          size={size}
          onClick={handleEdit}
          className="edit-btn w-8 h-8 p-0 border-0 bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 shadow-sm hover:shadow-md transition-all duration-150 rounded-lg"
          aria-label="Edit context"
        >
          <Edit className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant={variant}
          size={size}
          onClick={handleDeleteClick}
          className="delete-btn w-8 h-8 p-0 border-0 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 shadow-sm hover:shadow-md transition-all duration-150 rounded-lg"
          aria-label="Delete context"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      <DeleteConfirmDialog
        isOpen={showDeleteDialog}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        contextName={contextName}
      />
    </>
  );
} 