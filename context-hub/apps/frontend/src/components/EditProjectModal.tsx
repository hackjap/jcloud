import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, X, Loader2, FileText, Tag, Settings } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from './ui/form';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { contextApi, Project } from '../lib/api';

// 프로젝트 수정 폼 스키마
const editProjectSchema = z.object({
  name: z
    .string()
    .min(1, '프로젝트명을 입력해주세요')
    .min(2, '프로젝트명은 2자 이상이어야 합니다')
    .max(50, '프로젝트명은 50자 이하여야 합니다')
    .regex(/^[a-zA-Z0-9가-힣\s-_]+$/, '프로젝트명에는 영문, 숫자, 한글, 공백, 하이픈, 언더스코어만 사용 가능합니다'),
  description: z
    .string()
    .max(500, '프로젝트 설명은 500자 이하여야 합니다')
    .optional(),
  tags: z
    .string()
    .max(200, '태그는 200자 이하여야 합니다')
    .optional(),
});

type EditProjectFormData = z.infer<typeof editProjectSchema>;

interface EditProjectModalProps {
  trigger?: React.ReactNode;
  project: Project;
  onSuccess?: () => void;
  onModalOpen?: () => void;
  open?: boolean; // allow controlled open from parent (e.g., DropdownMenu onSelect)
  onOpenChange?: (open: boolean) => void;
}

export function EditProjectModal({ trigger, project, onSuccess, onModalOpen, open: controlledOpen, onOpenChange }: EditProjectModalProps) {
  // Support both controlled and uncontrolled usage
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen as boolean : uncontrolledOpen;
  const [isLoading, setIsLoading] = useState(false);
  const [enteredTags, setEnteredTags] = useState<string[]>(project.tags || []);

  const form = useForm<EditProjectFormData>({
    resolver: zodResolver(editProjectSchema),
    defaultValues: {
      name: project.name,
      description: project.description || '',
      tags: '',
    },
  });

  // 태그 입력 처리 (엔터키로 추가)
  const handleTagInput = (value: string) => {
    const trimmedValue = value.trim();
    if (trimmedValue.length > 0 && !enteredTags.includes(trimmedValue)) {
      setEnteredTags(prev => [...prev, trimmedValue]);
      form.setValue('tags', '');
    }
  };

  // 태그 입력 키 이벤트 처리
  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = (e.target as HTMLInputElement).value;
      handleTagInput(value);
    }
  };

  // 태그 제거
  const removeTag = (tagToRemove: string) => {
    setEnteredTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  const onSubmit = async (data: EditProjectFormData) => {
    setIsLoading(true);
    try {
      const updatedProject = {
        name: data.name.trim(),
        description: data.description?.trim() || undefined,
        tags: enteredTags.length > 0 ? enteredTags : [],
      };

      await contextApi.updateProject(project.id, updatedProject);
      toast.success('프로젝트가 성공적으로 수정되었습니다');
      handleOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('프로젝트 수정 실패:', error);
      toast.error(error instanceof Error ? error.message : '프로젝트 수정에 실패했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset({
        name: project.name,
        description: project.description || '',
        tags: '',
      });
      setEnteredTags(project.tags || []);
    } else {
      // 모달이 열릴 때 DropdownMenu를 닫기 위해 콜백 호출
      onModalOpen?.();
    }
    if (isControlled) {
      onOpenChange?.(newOpen);
    } else {
      setUncontrolledOpen(newOpen);
    }
  };

  // 키보드 이벤트 처리
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      form.handleSubmit(onSubmit)();
    }
  };

  // 취소 버튼 클릭 시 모든 정보 초기화
  const handleCancel = () => {
    form.reset({
      name: project.name,
      description: project.description || '',
      tags: '',
    });
    setEnteredTags(project.tags || []);
    if (isControlled) {
      onOpenChange?.(false);
    } else {
      setUncontrolledOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger && (
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
      )}
      <DialogContent
        className="sm:max-w-[600px] bg-white shadow-2xl border-0 rounded-xl overflow-hidden"
        aria-describedby="edit-project-modal-description"
        onOpenAutoFocus={(e) => {
          // 자동 포커스 방지
          e.preventDefault();
        }}
      >
        <DialogHeader>
          {/* Enhanced Header */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 border-b border-gray-100/50"></div>
            <div className="relative flex items-center justify-between p-6">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center shadow-sm">
                  <Settings className="w-6 h-6 text-blue-600" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                    프로젝트 수정
                  </DialogTitle>
                  <DialogDescription id="edit-project-modal-description" className="text-base text-gray-600 font-medium mt-1">
                    "{project.name}" 프로젝트의 정보를 수정하세요
                  </DialogDescription>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="px-6 py-4 space-y-6" onKeyDown={handleKeyDown}>
            {/* Enhanced 프로젝트 기본 정보 섹션 */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 bg-blue-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900">프로젝트 기본 정보</h3>
                </div>
              </div>
              <div className="p-4 space-y-4">
              
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">프로젝트명 *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="프로젝트명을 입력하세요"
                        disabled={isLoading}
                        className="border-0 bg-gray-100 focus:bg-gray-100 focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        onDragStart={(e) => e.preventDefault()}
                      />
                    </FormControl>
                    <FormMessage className="text-red-600 font-medium" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">프로젝트 설명</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="프로젝트에 대한 설명을 입력하세요 (선택사항)"
                        rows={3}
                        className="border-0 bg-gray-100 focus:bg-gray-100 focus:ring-2 focus:ring-emerald-500 transition-all duration-200 resize-none"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage className="text-red-600 font-medium" />
                  </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Enhanced 태그 관리 섹션 */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 bg-green-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-green-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900">태그 관리</h3>
                </div>
              </div>
              <div className="p-4">
              
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">태그</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="태그를 입력하고 엔터키를 누르세요"
                        aria-describedby="tag-input-help"
                        disabled={isLoading}
                        className="border-0 bg-gray-100 focus:bg-gray-100 focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        onChange={(e) => {
                          field.onChange(e);
                        }}
                        onKeyDown={handleTagKeyDown}
                      />
                    </FormControl>
                    <p id="tag-input-help" className="text-xs text-gray-500 mt-1">
                      엔터키를 누르면 태그가 추가됩니다
                    </p>
                    {enteredTags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {enteredTags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="gap-1 bg-emerald-50 text-emerald-700 border-emerald-200">
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="ml-1 hover:text-red-600 transition-colors"
                              disabled={isLoading}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                    <FormMessage className="text-red-600 font-medium" />
                  </FormItem>
                  )}
                />
              </div>
            </div>
          </form>
        </Form>

        {/* Enhanced Footer */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-50 to-gray-50/50 border-t border-gray-100/50"></div>
          <div className="relative flex flex-col-reverse gap-3 sm:flex-row sm:justify-end p-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
              className="gap-2 flex-1 sm:flex-initial bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
            >
              취소
            </Button>
            <Button
              onClick={form.handleSubmit(onSubmit)}
              disabled={isLoading || !form.watch('name') || form.watch('name').length < 2 || !form.formState.isValid}
              className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  수정 중...
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4 mr-2" />
                  프로젝트 수정
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
