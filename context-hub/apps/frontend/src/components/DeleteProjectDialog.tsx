import { useState } from 'react';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { toast } from 'sonner';
import { contextApi, Project } from '../lib/api';

interface DeleteProjectDialogProps {
  trigger?: React.ReactNode;
  project: Project;
  onSuccess?: () => void;
  onModalOpen?: () => void;
  open?: boolean; // allow controlled open from parent
  onOpenChange?: (open: boolean) => void;
}

export function DeleteProjectDialog({ trigger, project, onSuccess, onModalOpen, open: controlledOpen, onOpenChange }: DeleteProjectDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen as boolean : uncontrolledOpen;
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      // 다이얼로그가 열릴 때 DropdownMenu를 닫기 위해 콜백 호출
      onModalOpen?.();
    }
    if (isControlled) {
      onOpenChange?.(newOpen);
    } else {
      setUncontrolledOpen(newOpen);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      await contextApi.deleteProject(project.id);
      toast.success('프로젝트가 삭제되었습니다.');
      if (isControlled) {
        onOpenChange?.(false);
      } else {
        setUncontrolledOpen(false);
      }
      onSuccess?.();
    } catch (error) {
      console.error('Failed to delete project:', error);
      toast.error('프로젝트 삭제에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {trigger && (
        <AlertDialogTrigger asChild>
          {trigger}
        </AlertDialogTrigger>
      )}
      <AlertDialogContent className="sm:max-w-[600px] bg-white shadow-2xl border-0 rounded-xl overflow-hidden">
        <AlertDialogHeader className="space-y-0">
          {/* Enhanced Header */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 border-b border-gray-100/50"></div>
            <div className="relative flex items-center justify-between p-6">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center shadow-sm">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div className="min-w-0">
                  <AlertDialogTitle className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                    프로젝트 삭제
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-base text-gray-600 font-medium mt-1">
                    "{project.name}" 프로젝트를 완전히 삭제합니다
                  </AlertDialogDescription>
                </div>
              </div>
            </div>
          </div>
        </AlertDialogHeader>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-amber-50/30">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <h3 className="font-semibold text-gray-900">주의사항</h3>
              </div>
            </div>
            <div className="p-4">
              <div className="text-lg font-medium text-gray-900 mb-3">
                "<span className="text-red-600 font-semibold">{project.name}</span>" 프로젝트를 삭제하시겠습니까?
              </div>
              <div className="text-amber-700 text-sm space-y-2">
                <div className="flex items-start gap-2">
                  <span className="text-amber-600 mt-1">•</span>
                  <span>이 작업은 되돌릴 수 없습니다</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-600 mt-1">•</span>
                  <span>프로젝트와 관련된 모든 매핑 정보가 삭제됩니다</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-600 mt-1">•</span>
                  <span>컨텍스트 데이터는 영향받지 않습니다</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Footer */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-50 to-gray-50/50 border-t border-gray-100/50"></div>
          <div className="relative flex flex-col-reverse gap-3 sm:flex-row sm:justify-end p-4">
            <AlertDialogCancel 
              disabled={isLoading}
              className="gap-2 flex-1 sm:flex-initial bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
            >
              취소
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isLoading}
              className="flex-1 sm:flex-initial bg-red-600 hover:bg-red-700 text-white shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  삭제 중...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  프로젝트 삭제
                </>
              )}
            </AlertDialogAction>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
