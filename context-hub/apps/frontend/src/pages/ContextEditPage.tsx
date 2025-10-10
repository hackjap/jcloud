import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Edit,
  AlignLeft,
  Layers,
  Link,
  Tag,
  Plus,
  Hash,
  Upload,
  Power,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import SubmitButton from '../components/ui/submit-button';
import { contextApi, ContextUpdate, ApiError } from '../lib/api';
import { config } from '../lib/config';
import { useProjects } from '../hooks/useProjects';
import { toast } from 'sonner';
import ToastEditor, { ToastEditorRef } from '../components/ToastEditor';
import FileUploadModal from '../components/FileUploadModal';
import { ConversionResult } from '../types/documentConversion';
import { buildApiReadyForTemplate } from '../utils/templatePreprocessors';
import { useWorkspaceState } from '../lib/workspaceContext';
import type { Workspace as WorkspaceType } from '../lib/workspaceContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { AlertTriangle, FolderOpen } from 'lucide-react';

interface ContextFormData {
  name: string;
  description: string;
  context_type: string;
  project_id: string;
  tags: string[];
  content: {
    text: string;
    format: string;
    size: number;
  };
  metadata: {
    file_type: string;
    uploaded_at: string;
    tags?: string[];
    [key: string]: any;
  };
  is_active: boolean;
}

export default function ContextEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedWorkspace, setBeforeWorkspaceChangeGuard } =
    useWorkspaceState();
  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
  } = useProjects();
  const editorRef = useRef<ToastEditorRef>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');
  const [projectMappingLoading, setProjectMappingLoading] = useState(false);
  const [isFileUploadModalOpen, setIsFileUploadModalOpen] = useState(false);
  // file input handled inside FileUploadModal

  // Knowledge Revelation 5단계 애니메이션 설정
  const KNOWLEDGE_REVELATION_CONFIG = {
    pageEntry: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: { duration: 0.5 },
    },
    headerUnfold: {
      initial: { opacity: 0, y: -30 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.7, delay: 0.2 },
    },
    infoPanelEmerge: {
      initial: { opacity: 0, x: -40, scale: 0.98 },
      animate: { opacity: 1, x: 0, scale: 1 },
      transition: { duration: 0.8, delay: 0.5 },
    },
    editorMaterialize: {
      initial: { opacity: 0, y: 40, scale: 0.98 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.8, delay: 0.8 },
    },
    navigationEntrance: {
      initial: { opacity: 0, x: -20, scale: 0.95 },
      animate: { opacity: 1, x: 0, scale: 1 },
      transition: { duration: 0.4, delay: 1.6 },
    },
  };

  const [formData, setFormData] = useState<ContextFormData>({
    name: '',
    description: '',
    context_type: 'document',
    project_id: '',
    tags: [],
    content: {
      text: '',
      format: 'markdown',
      size: 0,
    },
    metadata: {
      file_type: 'markdown',
      uploaded_at: new Date().toISOString(),
    },
    is_active: true,
  });

  useEffect(() => {
    if (id) {
      fetchContext();
    }
  }, [id]);

  useEffect(() => {
    if (id && !projectsLoading && projects.length > 0) {
      findContextProject();
    }
  }, [id, projectsLoading, projects]);

  useEffect(() => {
    if (projectsError) {
      toast.error(`프로젝트 목록을 불러오는데 실패했습니다: ${projectsError}`);
    }
  }, [projectsError]);

  // Workspace change confirmation guard (breadcrumb switches only)
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [targetWorkspaceName, setTargetWorkspaceName] = useState('');
  const pendingResolveRef = useRef<((ok: boolean) => void) | null>(null);

  // Check if user has unsaved changes (simplified logic)
  const hasUnsavedChanges =
    !loading && formData.name.trim() && formData.content.text.trim();

  // Guard state tracking refs to prevent infinite loops
  const guardActiveRef = useRef(false);
  const guardFnRef = useRef<
    | ((
        next: WorkspaceType | null,
        current: WorkspaceType | null
      ) => Promise<boolean>)
    | null
  >(null);

  useEffect(() => {
    // Only set guard if there are unsaved changes and not currently saving
    if (hasUnsavedChanges && !saving) {
      if (!guardActiveRef.current) {
        // Register guard once while unsaved changes exist
        const guard = async (
          next: WorkspaceType | null,
          _current: WorkspaceType | null
        ) => {
          // Minimal log to avoid noise
          // console.debug('ContextEdit: Guard triggered', { next: next?.name, current: _current?.name });
          setTargetWorkspaceName(next?.name || '다른');
          return await new Promise<boolean>(resolve => {
            pendingResolveRef.current = resolve;
            setConfirmOpen(true);
          });
        };
        guardFnRef.current = guard;
        setBeforeWorkspaceChangeGuard(guard);
        guardActiveRef.current = true;
        // console.debug('ContextEdit: Workspace guard set');
      }
    } else {
      if (guardActiveRef.current) {
        setBeforeWorkspaceChangeGuard(null);
        guardActiveRef.current = false;
        guardFnRef.current = null;
        // console.debug('ContextEdit: Workspace guard cleared');
      }
    }

    return () => {
      // Clear on unmount
      if (guardActiveRef.current) {
        setBeforeWorkspaceChangeGuard(null);
        guardActiveRef.current = false;
        guardFnRef.current = null;
      }
    };
  }, [setBeforeWorkspaceChangeGuard, hasUnsavedChanges, saving]);

  const findContextProject = async () => {
    if (!id) return;

    try {
      setProjectMappingLoading(true);
      const project = await contextApi.getProjectForContext(id);
      if (project) {
        setFormData(prev => ({
          ...prev,
          project_id: project.id,
        }));
        toast.success(`프로젝트 "${project.name}"에 연결된 컨텍스트입니다.`);
      }
      // project가 null인 경우 (매핑되지 않음)는 별도 처리 없음
    } catch (error) {
      console.error('프로젝트 매핑 조회 중 오류:', error);
      toast.error('프로젝트 매핑 정보를 불러오는데 실패했습니다.');
    } finally {
      setProjectMappingLoading(false);
    }
  };

  // 파일 처리 완료 핸들러 (직접 읽기 또는 문서 변환)
  const handleFileProcessComplete = (result: ConversionResult) => {
    // DocumentManagementPage와 동일한 전처리 적용 (테이블 정규화)
    const processedMarkdown = buildApiReadyForTemplate(
      result.markdown,
      'transaction-spec'
    ).templateSanitized;

    console.log('📄 처리된 파일:', {
      filename: result.original_filename,
      originalLength: result.markdown.length,
      processedLength: processedMarkdown.length,
      hasTableMarkers: processedMarkdown.includes('|'),
      wasProcessed: result.markdown !== processedMarkdown,
    });

    // 폼 데이터 업데이트 (이름은 유지)
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        text: processedMarkdown,
        size: processedMarkdown.length,
      },
      metadata: {
        ...prev.metadata,
        file_type: result.metadata?.source || 'uploaded_file',
        original_filename: result.original_filename,
        conversion_time: result.processing_time,
        updated_at: new Date().toISOString(),
      },
    }));

    // 기존 에디터 인스턴스의 마크다운 콘텐츠만 업데이트
    if (editorRef.current) {
      editorRef.current.setMarkdown(processedMarkdown);
    }

    toast.success(
      `파일이 성공적으로 처리되었습니다: ${result.original_filename}`
    );
    setIsFileUploadModalOpen(false);
  };

  const fetchContext = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const context = await contextApi.getContext(id);

      let contentText = '';
      let contentFormat = 'markdown';
      let contentSize = 0;
      let project_id = '';
      let tags: string[] = [];

      if (typeof context.content === 'string') {
        contentText = context.content;
        contentSize = (context.content as string).length;
      } else if (
        typeof context.content === 'object' &&
        context.content !== null
      ) {
        const content = context.content as any;

        if (content.text) {
          contentText = content.text;
          contentFormat = content.format || 'markdown';
          contentSize = content.size || contentText.length;
        } else {
          contentText = JSON.stringify(content, null, 2);
          contentFormat = 'json';
          contentSize = contentText.length;
        }

        project_id = '';
        tags = context.metadata?.tags || [];
      }

      setFormData({
        name: context.name,
        description: context.description || '',
        context_type: 'document', // 항상 document로 고정
        project_id: project_id,
        tags: tags,
        content: {
          text: contentText,
          format: contentFormat,
          size: contentSize,
        },
        metadata: {
          ...(context.metadata || {}),
          file_type: contentFormat,
          uploaded_at: context.created_at,
          tags: tags,
        },
        is_active: context.is_active,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load context');
      console.error('Error fetching context:', err);
    } finally {
      setLoading(false);
    }
  };

  // 불필요: FileUploadModal이 내부에서 파일 읽기/변환을 처리하므로 제거

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProjectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      project_id: value === 'no-project' ? '' : value,
    }));
  };

  const handleContentChange = (value: string | undefined) => {
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        text: value || '',
        size: value ? value.length : 0,
      },
    }));
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      const updatedTags = [...formData.tags, newTag.trim()];
      setFormData(prev => ({
        ...prev,
        tags: updatedTags,
        metadata: {
          ...prev.metadata,
          tags: updatedTags,
        },
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const updatedTags = formData.tags.filter(tag => tag !== tagToRemove);
    setFormData(prev => ({
      ...prev,
      tags: updatedTags,
      metadata: {
        ...prev.metadata,
        tags: updatedTags,
      },
    }));
  };

  const calculateTokens = (text: string): number => {
    if (!text || typeof text !== 'string') return 0;
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4));
  };

  const updateProjectMapping = async (
    contextId: string,
    newProjectId: string
  ) => {
    try {
      let currentProjectId = null;
      try {
        const currentProjectResponse =
          await contextApi.getProjectForContext(contextId);
        currentProjectId = currentProjectResponse.id;
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) {
          console.warn('현재 프로젝트 매핑 조회 중 오류:', error);
        }
      }

      if (currentProjectId) {
        try {
          await fetch(
            `${config.apiBaseUrl}/projects/${currentProjectId}/contexts/${contextId}`,
            {
              method: 'DELETE',
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );
        } catch (error) {
          console.warn('기존 프로젝트 매핑 제거 중 오류:', error);
        }
      }

      if (newProjectId && newProjectId.trim()) {
        const mappingResponse = await fetch(
          `${config.apiBaseUrl}/projects/${newProjectId}/contexts/${contextId}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        if (!mappingResponse.ok) {
          // 409 Conflict (이미 연결됨)는 정상 상황으로 처리
          if (mappingResponse.status === 409) {
            console.log(
              '✅ Project mapping already exists (409), treating as success'
            );
          } else {
            console.warn(
              '프로젝트 매핑 생성에 실패했지만 컨텍스트는 성공적으로 수정되었습니다.'
            );
          }
        }
      }
    } catch (error) {
      console.warn('프로젝트 매핑 업데이트 중 오류:', error);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!formData.name.trim() || !formData.content.text.trim()) {
      toast.error('이름, 내용은 필수입니다.');
      return;
    }

    setSaving(true);
    try {
      const updateData: ContextUpdate = {
        name: formData.name,
        description: formData.description,
        context_type: formData.context_type,
        version: '1.0.0',
        is_active: formData.is_active,
        content: {
          text: formData.content.text,
          format: formData.content.format,
          size: formData.content.size,
        },
        metadata: {
          ...formData.metadata,
          tags: formData.tags,
          updated_at: new Date().toISOString(),
        },
      };

      await contextApi.updateContext(id!, updateData);
      await updateProjectMapping(id!, formData.project_id);

      // 모든 수정(컨텍스트 + 프로젝트 매핑) 완료 후 재임베딩 트리거
      try {
        await contextApi.triggerEmbedding(id!);
        toast.success('수정 완료 • 임베딩 작업이 예약되었습니다.');
      } catch (embedErr) {
        console.warn('임베딩 예약 실패:', embedErr);
        toast.success('수정 완료');
        toast.warning(
          '임베딩 예약에 실패했습니다. 상세 페이지에서 다시 시도할 수 있습니다.'
        );
      }

      navigate(`/context/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '수정에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-6 shadow-lg"></div>
          <div className="space-y-2">
            <p className="text-xl font-semibold text-gray-700">
              컨텍스트를 불러오는 중...
            </p>
            <p className="text-sm text-gray-500">잠시만 기다려주세요</p>
          </div>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center bg-white rounded-2xl p-8 shadow-2xl border border-red-100/50 max-w-md mx-4">
          <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <X className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">오류 발생</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button
            onClick={() => navigate('/contexts')}
            className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
          >
            컨텍스트 목록으로 돌아가기
          </Button>
        </div>
      </div>
    );

  return (
    <motion.div
      className="min-h-screen bg-gray-50"
      {...KNOWLEDGE_REVELATION_CONFIG.pageEntry}
    >
      {/* Navigation Section */}
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <motion.div {...KNOWLEDGE_REVELATION_CONFIG.navigationEntrance}>
          <Button
            variant="ghost"
            onClick={() => navigate('/contexts')}
            className="gap-2 hover:bg-white/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Contexts</span>
            <span className="sm:hidden">Back</span>
          </Button>
        </motion.div>
      </div>

      {/* Header Section */}
      <motion.div
        className="mb-6"
        {...KNOWLEDGE_REVELATION_CONFIG.headerUnfold}
      >
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-8">
            <div className="flex-1 space-y-2 sm:space-y-3">
              <div className="mb-3 pl-2">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3">
                  Edit Context
                </h1>
                <div className="flex items-start gap-2 text-sm text-gray-500">
                  <svg
                    className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="max-w-2xl leading-relaxed">
                    기존 컨텍스트의 정보와 내용을 수정하세요. 마크다운 형식으로
                    편집할 수 있습니다.
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              <button
                onClick={() => setIsFileUploadModalOpen(true)}
                className="
                  group relative overflow-hidden
                  bg-gradient-to-r from-blue-100 via-indigo-100 to-purple-100
                  hover:from-blue-150 hover:via-indigo-150 hover:to-purple-150
                  active:from-blue-200 active:via-indigo-200 active:to-purple-200
                  border border-indigo-300/80 hover:border-indigo-400 active:border-indigo-500
                  text-indigo-800 hover:text-indigo-900 active:text-indigo-950
                  font-medium text-sm px-4 py-2.5 rounded-xl
                  shadow-[0_3px_12px_rgba(99,102,241,0.2)]
                  hover:shadow-[0_4px_16px_rgba(99,102,241,0.25)]
                  active:shadow-[0_2px_8px_rgba(99,102,241,0.3)]
                  transform hover:scale-[1.02] active:scale-[0.98]
                  transition-all duration-250
                  focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:ring-offset-2
                "
                title="마크다운, 텍스트 파일을 업로드하여 컨텍스트를 교체합니다"
              >
                {/* 호버 시 미묘한 펄스 효과 */}
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-200/0 via-purple-200/0 to-blue-200/0 group-hover:from-indigo-200/20 group-hover:via-purple-200/20 group-hover:to-blue-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-250" />

                {/* 클릭 시 리플 효과 */}
                <div className="absolute inset-0 rounded-xl bg-indigo-300/0 group-active:bg-indigo-300/30 transition-colors duration-150" />

                <span className="relative z-10 flex items-center gap-2">
                  <Upload className="w-4 h-4 group-hover:rotate-12 group-active:rotate-6 group-hover:scale-110 group-active:scale-95 transition-all duration-250" />
                  <span className="hidden sm:inline group-hover:tracking-wide transition-all duration-250">
                    파일 업로드
                  </span>
                  <span className="sm:hidden group-hover:tracking-wide transition-all duration-250">
                    업로드
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="container mx-auto px-4 sm:px-6 pb-4 sm:pb-6 lg:pb-8">
        <div className="h-full">
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-full min-h-[calc(100vh-240px)] lg:min-h-[calc(100vh-200px)]">
            {/* Left Sidebar */}
            <motion.div
              {...KNOWLEDGE_REVELATION_CONFIG.infoPanelEmerge}
              className="w-full lg:w-80 lg:flex-shrink-0 flex flex-col"
            >
              <div
                className="
                relative
                bg-gradient-to-br from-white to-gray-50/50
                border-2 border-gray-200/60 rounded-2xl
                shadow-[0_8px_30px_rgba(0,0,0,0.04)]
                backdrop-blur-sm
                overflow-hidden
              "
              >
                <div className="relative">
                  {/* 헤더 */}
                  <div
                    className="
                    relative px-6 py-5 
                    border-b border-gray-200/60 
                    bg-gradient-to-br from-gray-50/80 via-white to-gray-50/40
                    backdrop-blur-sm
                  "
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-50/30 to-transparent opacity-60" />

                    <div className="relative flex items-center gap-4">
                      <div
                        className="
                        group relative
                        w-12 h-12 rounded-2xl 
                        bg-gradient-to-br from-emerald-600 to-emerald-700
                        hover:from-emerald-700 hover:to-emerald-800
                        flex items-center justify-center
                        shadow-[0_4px_20px_rgba(5,150,105,0.25)]
                        hover:shadow-[0_6px_25px_rgba(5,150,105,0.35)]
                        transform hover:scale-110 hover:rotate-3
                        transition-all duration-300
                        border border-emerald-500/20
                      "
                      >
                        <div className="absolute inset-1 rounded-xl bg-gradient-to-br from-white/20 to-transparent opacity-60" />

                        <Edit
                          className="
                          relative z-10 w-6 h-6 text-white
                          group-hover:scale-110 group-hover:rotate-6
                          transition-all duration-300
                          drop-shadow-sm
                        "
                        />
                      </div>

                      <div className="flex-1 space-y-1">
                        <h3 className="font-semibold text-lg text-gray-900">
                          컨텍스트 편집
                        </h3>
                        <p className="text-sm text-gray-500/80 font-medium">
                          기존 컨텍스트 정보를 수정하세요.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 폼 내용 */}
                  <div className="p-5 space-y-5">
                    {/* 컨텍스트 이름 */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="name"
                        className="text-sm font-semibold text-gray-700 flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4 text-primary-600" />
                        컨텍스트 이름
                      </Label>
                      <Input
                        id="name"
                        name="name"
                        aria-label="Context Name *"
                        placeholder="컨텍스트 이름을 입력하세요"
                        value={formData.name}
                        onChange={e =>
                          handleInputChange('name', e.target.value)
                        }
                        className="
                          h-11 border-0 
                          focus:ring-2 focus:ring-primary-500/50 focus:bg-gray-100
                          hover:bg-gray-50
                          transition-all duration-200
                          bg-gray-100/50 backdrop-blur-sm
                          placeholder:text-gray-400
                          rounded-lg font-medium
                        "
                        required
                      />
                    </div>

                    {/* 설명 */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="description"
                        className="text-sm font-semibold text-gray-700 flex items-center gap-2"
                      >
                        <AlignLeft className="w-4 h-4 text-gray-500" />
                        설명
                      </Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="이 컨텍스트에 대한 간단한 설명을 작성하세요"
                        value={formData.description}
                        onChange={e =>
                          handleInputChange('description', e.target.value)
                        }
                        rows={2}
                        className="
                          border-0 
                          focus:ring-2 focus:ring-primary-500/50 focus:bg-gray-100
                          hover:bg-gray-50
                          transition-all duration-200
                          bg-gray-100/50 backdrop-blur-sm
                          placeholder:text-gray-400
                          rounded-lg resize-none
                        "
                      />
                    </div>

                    {/* 프로젝트 연결 */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="project"
                        className="text-sm font-semibold text-gray-700 flex items-center gap-2"
                      >
                        <Link className="w-4 h-4 text-gray-500" />
                        프로젝트
                        {projectMappingLoading && (
                          <div className="flex items-center gap-1 text-xs text-primary-600">
                            <div className="w-3 h-3 border border-primary-600 border-t-transparent rounded-full animate-spin" />
                            확인 중...
                          </div>
                        )}
                      </Label>
                      {projectsLoading ? (
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-600 rounded-full animate-spin" />
                          <span className="text-sm text-gray-600">
                            프로젝트 목록 로딩 중...
                          </span>
                        </div>
                      ) : (
                        <Select
                          value={formData.project_id || 'no-project'}
                          onValueChange={handleProjectChange}
                        >
                          <SelectTrigger
                            className="
                            h-11 border-0 
                            focus:ring-2 focus:ring-primary-500/50 focus:bg-gray-100
                            hover:bg-gray-50
                            transition-all duration-200
                            bg-gray-100/50 backdrop-blur-sm
                            rounded-lg
                            text-gray-700
                          "
                          >
                            <SelectValue placeholder="프로젝트를 선택하세요 (선택사항)" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border-gray-200/60">
                            <SelectItem
                              value="no-project"
                              className="text-gray-700 hover:text-gray-900 hover:bg-gray-50 focus:text-gray-900 focus:bg-gray-50"
                            >
                              None
                            </SelectItem>
                            {projects.map(project => (
                              <SelectItem
                                key={project.id}
                                value={project.id}
                                className="text-gray-700 hover:text-gray-900 hover:bg-gray-50 focus:text-gray-900 focus:bg-gray-50"
                              >
                                {project.name}
                                {project.description && (
                                  <span className="text-gray-500 text-sm">
                                    {' '}
                                    - {project.description}
                                  </span>
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* 태그 입력 */}
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <Tag className="w-4 h-4 text-gray-500" />
                        관련 태그
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          value={newTag}
                          onChange={e => setNewTag(e.target.value)}
                          placeholder="태그 입력"
                          onKeyDown={e =>
                            e.key === 'Enter' &&
                            (e.preventDefault(), handleAddTag())
                          }
                          className="
                            flex-1 h-11
                            border-0 
                            focus:ring-2 focus:ring-primary-500/50 focus:bg-gray-100
                            hover:bg-gray-50
                            transition-all duration-200
                            bg-gray-100/50 backdrop-blur-sm
                            placeholder:text-gray-400
                            rounded-lg
                          "
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleAddTag}
                          disabled={!newTag.trim()}
                          className="
                            px-3 h-11 rounded-lg
                            border-gray-300/80 hover:border-primary-600/50
                            hover:bg-primary-50/50 hover:text-primary-700
                            transition-all duration-200
                            disabled:opacity-50 disabled:cursor-not-allowed
                          "
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      {formData.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {formData.tags.map(tag => (
                            <div
                              key={tag}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md text-sm border border-emerald-200/50 hover:bg-emerald-100 transition-colors"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => handleRemoveTag(tag)}
                                className="hover:text-emerald-800 transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 활성 상태 */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="is-active-switch"
                        className="text-sm font-semibold text-gray-700 flex items-center gap-2"
                      >
                        <Power className="w-4 h-4 text-gray-500" />
                        컨텍스트 상태
                      </Label>
                      <div
                        className="
                        flex items-center justify-between p-3
                        border-0 rounded-lg
                        bg-gray-100/50 backdrop-blur-sm
                        transition-all duration-200
                      "
                      >
                        <div className="flex-1">
                          <div
                            className={`font-medium text-sm transition-colors duration-300 ${
                              formData.is_active
                                ? 'text-emerald-700'
                                : 'text-gray-600'
                            }`}
                          >
                            {formData.is_active ? '활성' : '비활성'}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formData.is_active
                              ? '검색 및 AI 응답에 사용됩니다'
                              : '검색 및 AI 응답에서 제외됩니다'}
                          </p>
                        </div>

                        {/* shadcn/ui Switch 컴포넌트 사용 */}
                        <Switch
                          id="is-active-switch"
                          checked={formData.is_active}
                          onCheckedChange={checked =>
                            setFormData(prev => ({
                              ...prev,
                              is_active: checked,
                            }))
                          }
                          className={`
                            shadow-md hover:shadow-lg
                            transition-all duration-300
                            ${
                              formData.is_active
                                ? 'data-[state=checked]:bg-emerald-600 hover:data-[state=checked]:bg-emerald-700 focus-visible:ring-emerald-500/50'
                                : 'data-[state=unchecked]:bg-gray-300 hover:data-[state=unchecked]:bg-gray-400 focus-visible:ring-gray-500/50'
                            }
                          `}
                          aria-label="컨텍스트 활성 상태 토글"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 수정 버튼 */}
                  <div className="px-5 py-4">
                    <SubmitButton
                      type="submit"
                      onClick={handleSubmit}
                      isDisabled={
                        !formData.name?.trim() || !formData.content.text?.trim()
                      }
                      isLoading={saving}
                      loadingText="업데이트 중..."
                      icon={Edit}
                      size="lg"
                      fullWidth
                      aria-label="컨텍스트 수정하기"
                    >
                      Update!
                    </SubmitButton>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Main Content Area: Mac Window 스타일 에디터 */}
            <motion.div
              {...KNOWLEDGE_REVELATION_CONFIG.editorMaterialize}
              className="flex-1 min-w-0 flex flex-col min-h-[450px] sm:min-h-[550px] lg:min-h-0"
            >
              <div
                className="
                bg-gradient-to-br from-white to-gray-50/50
                overflow-hidden
                shadow-[0_8px_30px_rgba(0,0,0,0.08)] sm:shadow-[0_16px_50px_rgba(0,0,0,0.12),0_8px_25px_rgba(5,150,105,0.06)]
                border border-gray-200/60
                backdrop-blur-sm
                flex flex-col h-full
                rounded-lg lg:rounded-xl
              "
              >
                {/* Content Header - Mac Window Style */}
                <div
                  className="
                  relative flex items-center justify-between px-4 sm:px-6 lg:px-7 py-2 sm:py-2
                  bg-gradient-to-r from-gray-50/80 to-white
                  border-b border-gray-200/60
                "
                >
                  {/* Mac Traffic Lights */}
                  <div className="flex items-center gap-2">
                    <motion.div
                      className="w-3 h-3 rounded-full bg-red-400 shadow-sm"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.7, duration: 0.2, type: 'spring' }}
                    />
                    <motion.div
                      className="w-3 h-3 rounded-full bg-yellow-400 shadow-sm"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.8, duration: 0.2, type: 'spring' }}
                    />
                    <motion.div
                      className="w-3 h-3 rounded-full bg-green-400 shadow-sm"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.9, duration: 0.2, type: 'spring' }}
                    />
                  </div>

                  {/* Centered Title */}
                  <h3
                    className="
                    absolute left-1/2 transform -translate-x-1/2
                    text-sm font-medium text-gray-700
                  "
                  >
                    Content Edit Area
                  </h3>

                  {/* Help Button */}
                  <button
                    className="
                      flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                      text-gray-500 hover:text-gray-700
                      text-xs sm:text-sm rounded-md
                      hover:bg-gray-100
                      transition-colors duration-150
                    "
                    title="마크다운을 사용하여 컨텍스트 내용을 수정하세요"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span className="hidden sm:inline">Help</span>
                  </button>
                </div>

                {/* Content Area */}
                <div className="relative flex-1 min-h-[400px] sm:min-h-[500px] lg:min-h-0">
                  <div className="toast-editor-container h-full min-h-[400px] sm:min-h-[500px] lg:min-h-full">
                    <ToastEditor
                      ref={editorRef}
                      content={formData.content.text}
                      onChange={handleContentChange}
                      height="100%"
                      className="border-0 h-full"
                      placeholder="여기에 수정할 컨텍스트 내용을 작성하세요..."
                      previewStyle="vertical"
                    />
                  </div>

                  <style
                    dangerouslySetInnerHTML={{
                      __html: `
                      .toast-editor-container,
                      .toast-editor-container *,
                      .toast-editor-container .toastui-editor,
                      .toast-editor-container .toastui-editor *,
                      .toast-editor-container .toastui-editor .ProseMirror,
                      .toast-editor-container .toastui-editor-md-container,
                      .toast-editor-container .toastui-editor-md-container *,
                      .toast-editor-container .toastui-editor-md-container .CodeMirror,
                      .toast-editor-container .toastui-editor-md-container .CodeMirror *,
                      .toast-editor-container .toastui-editor-preview-container,
                      .toast-editor-container .toastui-editor-preview-container *,
                      .toast-editor-container .toastui-editor-toolbar,
                      .toast-editor-container .toastui-editor-toolbar *,
                      .toast-editor-container .toastui-editor-mode-switch,
                      .toast-editor-container .toastui-editor-main,
                      .toast-editor-container .toastui-editor-defaultUI,
                      .toast-editor-container .toastui-editor-contents,
                      .toast-editor-container .toastui-editor-md-splitter,
                      .toast-editor-container .toastui-editor-md-tab-container,
                      .toast-editor-container .toastui-editor-md-tab-container *,
                      .toast-editor-container .CodeMirror,
                      .toast-editor-container .CodeMirror *,
                      .toast-editor-container .CodeMirror-gutters,
                      .toast-editor-container .CodeMirror-scroll,
                      .toast-editor-container .CodeMirror-sizer,
                      .toast-editor-container .CodeMirror-lines,
                      .toast-editor-container .CodeMirror-code {
                        border: none !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        outline: none !important;
                        -webkit-border-radius: 0 !important;
                        -moz-border-radius: 0 !important;
                      }
                      
                      .toast-editor-container {
                        border-radius: 0 !important;
                        overflow: visible !important;
                        height: 100% !important;
                        min-height: 400px !important;
                      }
                      
                      @media (max-width: 640px) {
                        .toast-editor-container {
                          min-height: 400px !important;
                        }
                      }
                      
                      @media (min-width: 641px) and (max-width: 1023px) {
                        .toast-editor-container {
                          min-height: 500px !important;
                        }
                      }
                      
                      @media (min-width: 1024px) {
                        .toast-editor-container {
                          min-height: 100% !important;
                        }
                      }
                      
                      .toast-editor-container .toastui-editor {
                        background: transparent !important;
                        height: 100% !important;
                        min-height: inherit !important;
                      }
                      
                      .toast-editor-container .toastui-editor-main,
                      .toast-editor-container .toastui-editor-defaultUI,
                      .toast-editor-container .toastui-editor-contents {
                        height: 100% !important;
                        min-height: inherit !important;
                      }
                      
                      .toast-editor-container .CodeMirror {
                        min-height: 400px !important;
                        height: auto !important;
                      }
                      
                      .toast-editor-container .CodeMirror-scroll {
                        min-height: 400px !important;
                        height: auto !important;
                      }
                      
                      .toast-editor-container .CodeMirror-sizer {
                        min-height: 400px !important;
                      }
                      
                      .toast-editor-container .CodeMirror-lines {
                        min-height: 380px !important;
                        padding: 20px 0 !important;
                      }
                      
                      .toast-editor-container .toastui-editor-md-container {
                        min-height: 400px !important;
                      }
                      
                      .toast-editor-container .toastui-editor-md-preview-container {
                        min-height: 400px !important;
                      }
                      
                      @media (max-width: 640px) {
                        .toast-editor-container .CodeMirror {
                          min-height: 400px !important;
                        }
                        .toast-editor-container .CodeMirror-scroll {
                          min-height: 400px !important;
                        }
                        .toast-editor-container .CodeMirror-sizer {
                          min-height: 400px !important;
                        }
                        .toast-editor-container .CodeMirror-lines {
                          min-height: 380px !important;
                        }
                        .toast-editor-container .toastui-editor-md-container {
                          min-height: 400px !important;
                        }
                        .toast-editor-container .toastui-editor-md-preview-container {
                          min-height: 400px !important;
                        }
                      }
                      
                      @media (min-width: 641px) and (max-width: 1023px) {
                        .toast-editor-container .CodeMirror {
                          min-height: 500px !important;
                        }
                        .toast-editor-container .CodeMirror-scroll {
                          min-height: 500px !important;
                        }
                        .toast-editor-container .CodeMirror-sizer {
                          min-height: 500px !important;
                        }
                        .toast-editor-container .CodeMirror-lines {
                          min-height: 480px !important;
                        }
                        .toast-editor-container .toastui-editor-md-container {
                          min-height: 500px !important;
                        }
                        .toast-editor-container .toastui-editor-md-preview-container {
                          min-height: 500px !important;
                        }
                      }
                      
                      @media (min-width: 1024px) {
                        .toast-editor-container .CodeMirror {
                          min-height: 450px !important;
                        }
                        .toast-editor-container .CodeMirror-scroll {
                          min-height: 450px !important;
                        }
                        .toast-editor-container .CodeMirror-sizer {
                          min-height: 450px !important;
                        }
                        .toast-editor-container .CodeMirror-lines {
                          min-height: 430px !important;
                        }
                        .toast-editor-container .toastui-editor-md-container {
                          min-height: 450px !important;
                        }
                        .toast-editor-container .toastui-editor-md-preview-container {
                          min-height: 450px !important;
                        }
                      }
                      
                      /* 테이블 스타일링 - ToastEditor 프리뷰 영역에 적용 */
                      .toast-editor-container .toastui-editor .te-preview table,
                      .toast-editor-container .toastui-editor-md-preview table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                        margin: 16px 0 !important;
                        background: white !important;
                        border-radius: 8px !important;
                        overflow: hidden !important;
                        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1) !important;
                        font-size: 13px !important;
                        line-height: 1.4 !important;
                      }
                      
                      .toast-editor-container .toastui-editor .te-preview table th,
                      .toast-editor-container .toastui-editor-md-preview table th {
                        background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%) !important;
                        font-weight: 600 !important;
                        padding: 12px 8px !important;
                        text-align: left !important;
                        border-bottom: 2px solid #e2e8f0 !important;
                        color: #374151 !important;
                        white-space: nowrap !important;
                        min-width: 80px !important;
                        max-width: 200px !important;
                        overflow: hidden !important;
                        text-overflow: ellipsis !important;
                      }
                      
                      .toast-editor-container .toastui-editor .te-preview table td,
                      .toast-editor-container .toastui-editor-md-preview table td {
                        padding: 10px 8px !important;
                        border-bottom: 1px solid #f1f5f9 !important;
                        vertical-align: top !important;
                        white-space: pre-wrap !important;
                        word-wrap: break-word !important;
                        max-width: 200px !important;
                        overflow: hidden !important;
                        text-overflow: ellipsis !important;
                        line-height: 1.5 !important;
                        border: 1px solid #d1d5db !important;
                      }
                      
                      .toast-editor-container .toastui-editor .te-preview table tbody tr:hover,
                      .toast-editor-container .toastui-editor-md-preview table tbody tr:hover {
                        background-color: #f8fafc !important;
                      }
                      
                      .toast-editor-container .toastui-editor .te-preview table tbody tr:nth-child(even),
                      .toast-editor-container .toastui-editor-md-preview table tbody tr:nth-child(even) {
                        background-color: #f9fafb !important;
                      }
                    `,
                    }}
                  />

                  {/* 토큰 카운터 */}
                  <div
                    className="
                    absolute bottom-4 left-1/2 transform -translate-x-1/2
                    flex items-center gap-2 px-4 py-2
                    bg-white/95 backdrop-blur-md
                    border border-gray-200/80 rounded-full
                    shadow-[0_8px_30px_rgba(0,0,0,0.12)]
                    hover:shadow-[0_12px_40px_rgba(0,0,0,0.16)]
                    transition-all duration-300
                    text-gray-600 text-sm font-medium
                    z-10
                  "
                  >
                    <Hash className="w-4 h-4 text-primary-600" />
                    <span className="font-bold">
                      {calculateTokens(formData.content.text)}
                    </span>
                    <span className="text-xs opacity-75">tokens</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <FileUploadModal
        open={isFileUploadModalOpen}
        onClose={() => {
          setIsFileUploadModalOpen(false);
          // 모달 닫힐 때 상태 초기화 (다음 업로드를 위해)
          setTimeout(() => {
            // 약간의 지연을 두어 애니메이션이 완료된 후 초기화
            console.log('파일 업로드 모달 상태 초기화 완료');
          }, 300);
        }}
        title="파일 업로드"
        showGuide={true}
        onConversionComplete={handleFileProcessComplete}
      />
      {/* 워크스페이스 변경 확인 다이얼로그 */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={open => {
          if (!open && confirmOpen) {
            pendingResolveRef.current?.(false);
            pendingResolveRef.current = null;
          }
          setConfirmOpen(open);
        }}
      >
        <AlertDialogContent className="sm:max-w-[580px] overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-[0_20px_80px_rgba(0,0,0,0.25)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500" />
          <AlertDialogHeader className="pt-5 px-5 pb-0">
            <div className="flex items-start gap-3">
              <div className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-300">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <AlertDialogTitle className="text-xl font-extrabold tracking-tight text-gray-900">
                  워크스페이스 변경 주의
                </AlertDialogTitle>
                <AlertDialogDescription className="mt-1 text-[15px] leading-relaxed text-gray-700">
                  현재 "{selectedWorkspace?.name || '현재'}"에서 수정 중인
                  컨텍스트를 중단하고
                  <span className="mx-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                    <FolderOpen className="w-3.5 h-3.5" /> {targetWorkspaceName}
                  </span>
                  워크스페이스로 전환하시겠습니까?
                </AlertDialogDescription>
              </div>
            </div>
            <ul className="mt-4 ml-13 list-disc space-y-1.5 text-[14px] text-gray-600 marker:text-amber-500">
              <li>저장하지 않은 수정 내용이 사라질 수 있습니다.</li>
              <li>첨부/업로드 중인 작업은 취소됩니다.</li>
              <li>프로젝트/태그 선택이 초기화될 수 있습니다.</li>
            </ul>
          </AlertDialogHeader>
          <AlertDialogFooter className="px-5 pb-5 pt-4">
            <AlertDialogCancel
              onClick={() => {
                pendingResolveRef.current?.(false);
                pendingResolveRef.current = null;
                setConfirmOpen(false);
              }}
              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              취소
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                pendingResolveRef.current?.(true);
                pendingResolveRef.current = null;
                setConfirmOpen(false);
              }}
              className="bg-amber-600 text-white hover:bg-amber-700"
            >
              계속 전환
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
