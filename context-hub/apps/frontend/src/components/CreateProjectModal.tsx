import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
  FileText,
  Tag,
  Settings,
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { contextApi, ProjectCreate } from '../lib/api';
import { config } from '../lib/config';
import { useWorkspaceState } from '../lib/workspaceContext';
import { toast } from 'sonner';

// 프로젝트 생성 폼 스키마
const createProjectSchema = z.object({
  name: z
    .string()
    .min(1, '프로젝트명을 입력해주세요')
    .min(2, '프로젝트명은 2자 이상이어야 합니다')
    .max(50, '프로젝트명은 50자 이하여야 합니다')
    .regex(
      /^[a-zA-Z0-9가-힣\s-_]+$/,
      '프로젝트명에는 영문, 숫자, 한글, 공백, 하이픈, 언더스코어만 사용 가능합니다'
    ),
  description: z
    .string()
    .max(500, '프로젝트 설명은 500자 이하여야 합니다')
    .optional(),
  tags: z.string().max(200, '태그는 200자 이하여야 합니다').optional(),
});

type CreateProjectFormData = z.infer<typeof createProjectSchema>;

interface CreateProjectModalProps {
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

// 디바운스 훅
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function CreateProjectModal({
  trigger,
  onSuccess,
}: CreateProjectModalProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [nameExists, setNameExists] = useState(false);
  const [nameCheckCompleted, setNameCheckCompleted] = useState(false);
  const [enteredTags, setEnteredTags] = useState<string[]>([]);

  const form = useForm<CreateProjectFormData>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      tags: '',
    },
  });

  const watchedName = form.watch('name');
  const debouncedName = useDebounce(watchedName, 500);
  const { selectedWorkspace } = useWorkspaceState();

  // 새로운 유효성 검사 로직
  useEffect(() => {
    // 1. 프로젝트명이 2자 이상이고 특수문자가 없을 때만 중복검사 수행
    if (debouncedName && debouncedName.length >= 2) {
      // 특수문자 체크 (영문, 숫자, 한글, 공백, 하이픈, 언더스코어만 허용)
      const specialCharRegex = /^[a-zA-Z0-9가-힣\s-_]+$/;
      const hasSpecialChars = !specialCharRegex.test(debouncedName);

      if (hasSpecialChars) {
        // 특수문자가 있으면 중복검사 중단
        setIsCheckingName(false);
        setNameExists(false);
        setNameCheckCompleted(false);
        form.setError('name', {
          type: 'manual',
          message:
            '프로젝트명에는 영문, 숫자, 한글, 공백, 하이픈, 언더스코어만 사용 가능합니다',
        });
        return;
      }

      // 특수문자가 없으면 중복검사 시작
      setIsCheckingName(true);
      setNameExists(false);
      setNameCheckCompleted(false);
      form.clearErrors('name');

      // 실제 백엔드 API 호출 (워크스페이스별 중복 검사)
      contextApi
        .checkProjectNameExists(debouncedName, selectedWorkspace?.id)
        .then(exists => {
          setNameExists(exists);
          setNameCheckCompleted(true);
          setIsCheckingName(false);

          if (exists) {
            form.setError('name', {
              type: 'manual',
              message: '이미 존재하는 프로젝트명입니다',
            });
          } else {
            form.clearErrors('name');
          }
        })
        .catch(error => {
          console.error('프로젝트 이름 중복 확인 실패:', error);
          setIsCheckingName(false);
          setNameCheckCompleted(false);
          // 네트워크 오류 시에는 중복 확인을 건너뛰고 진행할 수 있도록 함
        });
    } else {
      // 프로젝트명이 2자 미만이면 모든 상태 초기화
      setIsCheckingName(false);
      setNameExists(false);
      setNameCheckCompleted(false);
      form.clearErrors('name');
    }
  }, [debouncedName, form]);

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

  const onSubmit = async (data: CreateProjectFormData) => {
    if (nameExists) {
      toast.error('이미 존재하는 프로젝트명입니다');
      return;
    }

    setIsLoading(true);
    try {
      const projectData: ProjectCreate = {
        name: data.name.trim(),
        description: data.description?.trim(),
        tags: enteredTags.length > 0 ? enteredTags : undefined,
        workspace_id: selectedWorkspace?.id,
      };

      // 실제 백엔드 API 호출 (workspace_id가 있으면 자동으로 워크스페이스 매핑 처리)
      const createdProject = await contextApi.createProject(projectData);

      toast.success('프로젝트가 성공적으로 생성되었습니다');
      setOpen(false);
      form.reset();
      setEnteredTags([]);
      onSuccess?.();
    } catch (error) {
      console.error('프로젝트 생성 실패:', error);
      if (error instanceof Error && error.message.includes('already exists')) {
        toast.error(
          '이미 존재하는 프로젝트명입니다. 다른 이름을 사용해주세요.'
        );
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : '프로젝트 생성에 실패했습니다'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
      setEnteredTags([]);
      setNameExists(false);
    }
    setOpen(newOpen);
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
    form.reset();
    setEnteredTags([]);
    setNameExists(false);
    setIsCheckingName(false);
    setNameCheckCompleted(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger>
        {trigger || (
          <Button className="gap-2">
            <Plus className="w-4 h-4" />새 프로젝트
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-white shadow-2xl border-0 rounded-xl overflow-hidden" aria-describedby="project-modal-description">
        <DialogHeader>
          {/* Enhanced Header */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 border-b border-gray-100/50"></div>
            <div className="relative flex items-center justify-between p-6">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shadow-sm">
                  <Settings className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                    새 프로젝트 생성
                  </DialogTitle>
                  <DialogDescription id="project-modal-description" className="text-base text-gray-600 font-medium mt-1">
                    새로운 프로젝트를 생성하여 지식 베이스를 체계적으로 관리하세요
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
              <div className="px-6 py-4 border-b border-gray-100 bg-emerald-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-emerald-600" />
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
                    <div className="relative">
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="프로젝트명을 입력하세요"
                          className={`border-0 bg-gray-100 focus:bg-gray-100 focus:ring-2 transition-all duration-200 pr-10 ${nameExists ? 'ring-2 ring-red-400 bg-red-50 focus:bg-red-50 focus:ring-red-500' : 'focus:ring-emerald-500'}`}
                        />
                      </FormControl>
                      {isCheckingName && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                        </div>
                      )}
                      {!isCheckingName &&
                        debouncedName &&
                        debouncedName.length >= 2 && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            {nameExists ? (
                              <AlertCircle className="w-4 h-4 text-red-500" />
                            ) : (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                          </div>
                        )}
                    </div>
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
                        className="border-0 bg-gray-100 focus:bg-gray-100 focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        onChange={(e) => {
                          field.onChange(e);
                        }}
                        onKeyDown={handleTagKeyDown}
                      />
                    </FormControl>
                    <p
                      id="tag-input-help"
                      className="text-xs text-gray-500 mt-1"
                    >
                      엔터키를 누르면 태그가 추가됩니다
                    </p>
                    {enteredTags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {enteredTags.map(tag => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="gap-1 bg-emerald-50 text-emerald-700 border-emerald-200"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="ml-1 hover:text-red-600 transition-colors"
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
          <div className="relative flex flex-col-reverse gap-3 sm:flex-row sm:justify-end p-6">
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
              disabled={Boolean(isLoading || !form.watch('name') || form.watch('name').length < 2 || isCheckingName || nameExists || !form.formState.isValid || (form.watch('name') && form.watch('name').length >= 2 && !nameCheckCompleted))}
              className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  생성 중...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  프로젝트 생성
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
