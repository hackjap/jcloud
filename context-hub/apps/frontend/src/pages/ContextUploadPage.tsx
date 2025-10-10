import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Upload,
  ArrowLeft,
  FileText,
  Plus,
  Hash,
  AlignLeft,
  Layers,
  Link,
  Tag,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import SubmitButton from '../components/ui/submit-button';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { contextApi, ContextCreate } from '../lib/api';
import { config } from '../lib/config';
import { useProjects } from '../hooks/useProjects';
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
  };
}

export function ContextUploadPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedWorkspace, setBeforeWorkspaceChangeGuard } =
    useWorkspaceState();
  // moved file input inside FileUploadModal component
  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
  } = useProjects();

  // URL 파라미터에서 프로젝트 ID 읽기
  const initialProjectId = searchParams.get('project') || '';

  const [formData, setFormData] = useState<ContextFormData>({
    name: '',
    description: '',
    context_type: 'document',
    project_id: initialProjectId,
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
  });

  const [newTag, setNewTag] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isFileUploadModalOpen, setIsFileUploadModalOpen] = useState(false);
  const editorRef = useRef<ToastEditorRef>(null);

  // Navigation blocking for unsaved changes (not workspace changes)
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [targetWorkspaceName, setTargetWorkspaceName] = useState('');
  const pendingResolveRef = useRef<((ok: boolean) => void) | null>(null);

  // Check if user has unsaved changes
  const hasUnsavedChanges =
    formData.name.trim() || formData.content.text.trim();

  // Workspace change confirmation guard (breadcrumb switches only)
  // Prevent re-registering the guard on every render to avoid infinite logs and re-renders
  const guardActiveRef = useRef(false);
  const guardFnRef = useRef<
    | ((
        next: WorkspaceType | null,
        current: WorkspaceType | null
      ) => Promise<boolean>)
    | null
  >(null);

  // 프로젝트 목록 로딩 후 유효성 검증
  useEffect(() => {
    if (!projectsLoading && projects.length > 0 && initialProjectId) {
      // 전달받은 프로젝트 ID가 실제 존재하는지 확인
      const projectExists = projects.some(
        project => project.id === initialProjectId
      );

      if (!projectExists) {
        console.warn(
          `⚠️  Invalid project ID from URL parameter: ${initialProjectId}. Resetting to empty.`
        );
        // 존재하지 않는 프로젝트 ID인 경우 빈 값으로 재설정
        setFormData(prev => ({
          ...prev,
          project_id: '',
        }));
      } else {
        console.log(
          `✅ Valid project ID from URL parameter: ${initialProjectId}`
        );
      }
    }
  }, [projectsLoading, projects, initialProjectId]);

  useEffect(() => {
    if (hasUnsavedChanges && !isUploading) {
      if (!guardActiveRef.current) {
        // Register guard once while unsaved changes exist
        const guard = async (
          next: WorkspaceType | null,
          _current: WorkspaceType | null
        ) => {
          // Minimal log to avoid noise
          // console.debug('ContextUpload: Guard triggered', { next: next?.name, current: _current?.name });
          setTargetWorkspaceName(next?.name || '다른');
          return await new Promise<boolean>(resolve => {
            pendingResolveRef.current = resolve;
            setConfirmOpen(true);
          });
        };
        guardFnRef.current = guard;
        setBeforeWorkspaceChangeGuard(guard);
        guardActiveRef.current = true;
        // console.debug('ContextUpload: Workspace guard set');
      }
    } else {
      if (guardActiveRef.current) {
        setBeforeWorkspaceChangeGuard(null);
        guardActiveRef.current = false;
        guardFnRef.current = null;
        // console.debug('ContextUpload: Workspace guard cleared');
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
  }, [setBeforeWorkspaceChangeGuard, hasUnsavedChanges, isUploading]);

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

    // 폼 데이터 먼저 업데이트
    setFormData(prev => ({
      ...prev,
      name:
        prev.name ||
        result.title ||
        result.original_filename.replace(/\.[^/.]+$/, ''),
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
      },
    }));

    // 기존 에디터 인스턴스의 마크다운 콘텐츠만 업데이트
    if (editorRef.current) {
      editorRef.current.setMarkdown(processedMarkdown);
    }

    console.log(
      `✅ 파일이 성공적으로 처리되었습니다: ${result.original_filename}`
    );
    setIsFileUploadModalOpen(false);
  };

  // Knowledge Revelation 5단계 애니메이션 설정
  const KNOWLEDGE_REVELATION_CONFIG = {
    // 1단계: Page Entry - 페이지 진입 (0.0초)
    pageEntry: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: { duration: 0.5 },
    },

    // 2단계: Header Unfold - 헤더 정보 펼침 (0.2초 지연)
    headerUnfold: {
      initial: { opacity: 0, y: -30 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.7, delay: 0.2 },
    },

    // 3단계: Info Panel Emerge - 좌측 정보 입력 영역 등장 (0.5초 지연)
    infoPanelEmerge: {
      initial: { opacity: 0, x: -40, scale: 0.98 },
      animate: { opacity: 1, x: 0, scale: 1 },
      transition: { duration: 0.8, delay: 0.5 },
    },

    // 4단계: Editor Materialize - 우측 에디터 영역 등장 (0.8초 지연)
    editorMaterialize: {
      initial: { opacity: 0, y: 40, scale: 0.98 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.8, delay: 0.8 },
    },

    // 5단계: Navigation Entrance - 네비게이션 최종 등장 (1.6초 지연)
    navigationEntrance: {
      initial: { opacity: 0, x: -20, scale: 0.95 },
      animate: { opacity: 1, x: 0, scale: 1 },
      transition: { duration: 0.4, delay: 1.6 },
    },
  };

  // 프로젝트 로딩 오류 처리
  useEffect(() => {
    if (projectsError) {
      toast.error(`프로젝트 목록을 불러오는데 실패했습니다: ${projectsError}`);
    }
  }, [projectsError]);

  // 불필요: FileUploadModal이 내부에서 파일 읽기/변환을 처리하므로 제거

  const handleInputChange = (
    field: string,
    value: string | { text: string }
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: typeof value === 'string' ? value : value.text,
    }));
  };

  const handleProjectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      project_id: value === 'no-project' ? '' : value,
    }));
  };

  const handleContentChange = (value: string | undefined) => {
    const content = value || '';
    setFormData(prev => ({
      ...prev,
      content: {
        text: content,
        format: prev.content.format,
        size: content.length,
      },
    }));
  };

  // Tag handlers
  const handleAddTag = () => {
    if (newTag && newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

  // 문자 수를 토큰 수로 변환하는 함수 (대략적인 계산)
  const calculateTokens = (text: string): number => {
    // undefined 체크 추가
    if (!text || !text.trim()) return 0;

    // 간단한 토큰 계산: 공백으로 분리된 단어 수 + 특수문자 처리
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4)); // 대략적인 토큰 수
  };

  const uploadContextToAPI = async (
    contextData: ContextFormData
  ): Promise<any> => {
    try {
      console.log('🚀 Uploading context data:', {
        name: contextData.name,
        content_length: contextData.content.text.length,
        project_id: contextData.project_id,
      });

      const contextCreate: ContextCreate = {
        name: contextData.name,
        description: contextData.description,
        context_type: contextData.context_type,
        content: {
          text: contextData.content.text,
          format: contextData.content.format,
          size: contextData.content.size,
        },
        version: '1.0.0',
        is_active: true,
        workspace_id: selectedWorkspace?.id, // 워크스페이스 ID 전달
        metadata: {
          tags: contextData.tags,
          documentType: contextData.content.format,
          originalFileName: null,
          fileSize: contextData.content.size,
        },
      };

      console.log('📤 Sending to API:', contextCreate);
      const response = await contextApi.createContext(contextCreate);
      console.log('✅ API Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Context creation failed:', error);
      if (error instanceof Error) {
        throw new Error(`Context creation failed: ${error.message}`);
      } else {
        throw new Error('Failed to create context: Unknown error');
      }
    }
  };

  const handleUpload = async (e?: React.FormEvent) => {
    // 폼 제출 이벤트 기본 동작 방지
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    console.log('🔍 Validating form data...', {
      hasName: !!formData.name?.trim(),
      hasContent: !!formData.content.text?.trim(),
      contentLength: formData.content.text?.length || 0,
    });

    if (!formData.name || !formData.name.trim()) {
      toast.error('컨텍스트 이름을 입력해주세요.');
      return;
    }

    if (!formData.content.text || !formData.content.text.trim()) {
      toast.error('내용을 입력해주세요.');
      return;
    }

    setIsUploading(true);

    try {
      console.log('🚀 Starting context upload process...');

      // 1. 컨텍스트 생성
      const apiResponse = await uploadContextToAPI(formData);
      console.log('✅ Context created successfully:', apiResponse.id);

      // 2. 워크스페이스-컨텍스트 매핑 생성 (항상 수행)
      if (selectedWorkspace?.id) {
        try {
          console.log('🔗 Creating workspace mapping...', {
            workspace_id: selectedWorkspace.id,
            context_id: apiResponse.id,
            mapping_url: `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/contexts/${apiResponse.id}`,
          });

          const wsMappingResponse = await fetch(
            `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/contexts/${apiResponse.id}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );

          console.log(
            '📋 Workspace mapping response status:',
            wsMappingResponse.status
          );

          if (!wsMappingResponse.ok) {
            // 상세한 에러 정보 수집 및 업로드 중단
            let errorDetail = '';
            try {
              const errorData = await wsMappingResponse.json();
              errorDetail =
                errorData.detail || errorData.message || 'Unknown error';
              console.warn(
                '⚠️ Workspace mapping API error details:',
                errorData
              );
            } catch (parseError) {
              errorDetail = `HTTP ${wsMappingResponse.status}: ${wsMappingResponse.statusText}`;
              console.warn(
                '⚠️ Workspace mapping API error (failed to parse):',
                parseError
              );
            }

            // 409/400 계열은 콘솔 로그로만 표시하고 계속 진행 (중복 또는 일시 오류 가능)
            console.warn(`워크스페이스 매핑 실패: ${errorDetail}`);
            // 매핑 실패 시에도 후속 흐름(프로젝트 매핑/네비게이션)은 진행
          } else {
            console.log('✅ Workspace mapping created successfully');
          }
        } catch (wsMappingError) {
          console.warn('⚠️ 워크스페이스 매핑 생성 중 오류:', wsMappingError);
          // 네트워크 등 예외는 콘솔 로그로만 표시하고 계속 진행
        }
      } else {
        console.warn('⚠️ No selected workspace. Skipping workspace mapping.');
      }

      // 3. 프로젝트가 선택된 경우 프로젝트-컨텍스트 매핑 생성 (워크스페이스 매핑 이후)
      if (formData.project_id && formData.project_id.trim()) {
        try {
          console.log('🔗 Creating project mapping...', {
            project_id: formData.project_id,
            context_id: apiResponse.id,
            mapping_url: `${config.apiBaseUrl}/projects/${formData.project_id}/contexts/${apiResponse.id}`,
          });

          const mappingResponse = await fetch(
            `${config.apiBaseUrl}/projects/${formData.project_id}/contexts/${apiResponse.id}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );

          console.log('📋 Mapping response status:', mappingResponse.status);

          if (!mappingResponse.ok) {
            // 상세한 에러 정보 수집
            let errorDetail = '';
            try {
              const errorData = await mappingResponse.json();
              errorDetail =
                errorData.detail || errorData.message || 'Unknown error';
              console.error('❌ Mapping API error details:', errorData);
            } catch (parseError) {
              errorDetail = `HTTP ${mappingResponse.status}: ${mappingResponse.statusText}`;
              console.error(
                '❌ Mapping API error (failed to parse):',
                parseError
              );
            }

            // 409 Conflict (이미 연결됨)는 성공으로 처리
            if (mappingResponse.status === 409) {
              console.log(
                '✅ Project mapping already exists (409), treating as success'
              );
            } else {
              console.warn('⚠️ 프로젝트 매핑 생성 실패:', errorDetail);
            }
          } else {
            console.log('✅ Project mapping created successfully');
          }
        } catch (mappingError) {
          console.error('⚠️ 프로젝트 매핑 네트워크 오류:', mappingError);
          // 매핑 실패는 콘솔 로그로만 표시하고 계속 진행
        }
      } else {
        console.log('📝 No project selected, skipping project mapping');
      }

      // 3. 컨텍스트 임베딩 비동기 트리거 (생성 API와 분리, UI 블로킹 없이 fire-and-forget)
      console.log('🧠 Triggering embedding job for context', apiResponse.id);
      contextApi
        .triggerEmbedding(apiResponse.id)
        .then(() => {
          console.log('✅ 임베딩 작업이 예약되었습니다.');
        })
        .catch(embedErr => {
          console.warn('⚠️ Failed to trigger embedding job:', embedErr);
        });

      // 성공 메시지
      toast.success(`컨텍스트 "${formData.name}" 등록 완료!`);

      // 컨텍스트 상세 페이지로 이동 (보장된 내비게이션 시퀀스)
      const targetPath = `/context/${apiResponse.id}`;
      console.log('🔄 Navigating to context detail...', { targetPath });

      // 워크스페이스 변경 가드를 명시적으로 해제 (혹시 남아있을 수 있는 가드 제거)
      try {
        setBeforeWorkspaceChangeGuard(null);
        guardActiveRef.current = false;
        guardFnRef.current = null;
      } catch (_) {}

      // 1) 즉시 내비게이션 (SPA)
      navigate(targetPath, { replace: true });

      // 2) 다음 틱에서 한 번 더 시도 (초기 렌더/모달 전환 레이스 완화)
      setTimeout(() => {
        if (window.location.pathname !== targetPath) {
          navigate(targetPath, { replace: true });
        }
      }, 0);

      // 3) 추가 내비게이션 확인 (window.location.assign 제거)
      //    페이지 새로고침 없이 React Router만 사용
      setTimeout(() => {
        if (window.location.pathname !== targetPath) {
          console.warn('↪ 최종 내비게이션 확인, React Router 사용');
          navigate(targetPath, { replace: true });
        }
      }, 250);
    } catch (error) {
      console.error('❌ Upload error:', error);

      // 더 자세한 에러 정보 제공
      let errorMessage = '등록에 실패했습니다.';
      if (error instanceof Error) {
        if (
          error.message.includes('duplicate') ||
          error.message.includes('already exists')
        ) {
          errorMessage = '동일한 이름과 버전의 컨텍스트가 이미 존재합니다.';
        } else if (
          error.message.includes('network') ||
          error.message.includes('fetch')
        ) {
          errorMessage = '네트워크 오류가 발생했습니다. 연결을 확인해주세요.';
        } else if (error.message.includes('validation')) {
          errorMessage =
            '입력 데이터에 오류가 있습니다. 필수 항목을 확인해주세요.';
        } else {
          errorMessage = `등록 실패: ${error.message}`;
        }
      }

      toast.error(errorMessage);
    } finally {
      setIsUploading(false);
      console.log('🏁 Upload process completed, isUploading set to false');
    }
  };

  return (
    <motion.div
      className="min-h-screen bg-gray-50"
      {...KNOWLEDGE_REVELATION_CONFIG.pageEntry}
    >
      {/* Navigation Section - 가장 마지막 등장 (1.4초 지연) */}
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

      {/* Header Section - 메타데이터 중심 헤더 (0.2초 지연) */}
      <motion.div
        className="mb-6"
        {...KNOWLEDGE_REVELATION_CONFIG.headerUnfold}
      >
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-8">
            {/* 왼쪽: Title and Description */}
            <div className="flex-1 space-y-2 sm:space-y-3">
              <div className="mb-3 pl-2">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3">
                  New Context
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
                    새로운 지식 및 정보를 컨텍스트로 추가하세요. 마크다운
                    형식으로 작성하거나 파일을 직접 업로드할 수 있습니다.
                  </span>
                </div>
              </div>
            </div>

            {/* 우측: 파일 업로드 가이드 버튼 */}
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
                title="파일을 업로드하여 컨텍스트로 변환합니다 (텍스트 파일은 직접 읽기, 문서 파일은 자동 변환)"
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
        {/* Content Section - 좌측과 우측 순차 등장 */}
        <div className="h-full">
          {/* 새로운 레이아웃: 사이드바 + 메인 콘텐츠 - 화면 높이 최대 활용 */}
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-full min-h-[calc(100vh-240px)] lg:min-h-[calc(100vh-200px)]">
            {/* Left Sidebar: 통합된 정보 입력 폼 - Context Hub 시그니처 카드 스타일 (0.5초 지연) */}
            <motion.div
              {...KNOWLEDGE_REVELATION_CONFIG.infoPanelEmerge}
              className="w-full lg:w-80 lg:flex-shrink-0 flex flex-col"
            >
              {/* 통합 정보 입력 폼 */}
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
                  {/* 헤더 - Context Hub 시그니처 디자인 */}
                  <div
                    className="
                    relative px-6 py-5 
                    border-b border-gray-200/60 
                    bg-gradient-to-br from-gray-50/80 via-white to-gray-50/40
                    backdrop-blur-sm
                  "
                  >
                    {/* 배경 장식 효과 */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-50/30 to-transparent opacity-60" />

                    <div className="relative flex items-center gap-4">
                      {/* Context Hub 스타일 아이콘 컨테이너 */}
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
                        {/* 내부 글로우 효과 */}
                        <div className="absolute inset-1 rounded-xl bg-gradient-to-br from-white/20 to-transparent opacity-60" />

                        <FileText
                          className="
                          relative z-10 w-6 h-6 text-white
                          group-hover:scale-110 group-hover:rotate-6
                          transition-all duration-300
                          drop-shadow-sm
                        "
                        />
                      </div>

                      {/* 제목과 설명 */}
                      <div className="flex-1 space-y-1">
                        <h3
                          className="
                          font-semibold text-lg text-gray-900
                        "
                        >
                          컨텍스트 정보
                        </h3>
                        <p className="text-sm text-gray-500/80 font-medium">
                          컨텍스트의 기본정보를 입력하세요.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 폼 내용 - 컴팩트하고 하이어라키 컨셉 */}
                  <div className="p-5 space-y-5">
                    {/* 1. 컨텍스트 이름 - 최우선 */}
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
                        placeholder="지식/정보로 관리할 컨텍스트의 이름을 입력하세요"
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

                    {/* 2. 설명 - 두 번째 우선순위 */}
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

                    {/* 3. 프로젝트 연결 - 세 번째 */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="project"
                        className="text-sm font-semibold text-gray-700 flex items-center gap-2"
                      >
                        <Link className="w-4 h-4 text-gray-500" />
                        프로젝트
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

                    {/* 4. 태그 입력 - 마지막 */}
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
                  </div>

                  {/* 생성 버튼 - Context Hub SubmitButton 사용 */}
                  <div className="px-5 py-4">
                    <SubmitButton
                      type="submit"
                      onClick={handleUpload}
                      isDisabled={
                        !formData.name?.trim() || !formData.content.text?.trim()
                      }
                      isLoading={isUploading}
                      loadingText="생성 중..."
                      icon={Plus}
                      size="lg"
                      fullWidth
                      aria-label="새 컨텍스트 생성하기"
                    >
                      Create!
                    </SubmitButton>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Main Content Area: Mac Window 스타일 에디터 - ContextDetailPage 레이아웃 차용 (0.8초 지연) */}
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
                {/* Content Header - Mac Window Style (ContextDetailPage 디자인 차용) */}
                <div
                  className="
                    relative flex items-center justify-between px-4 sm:px-6 lg:px-7 py-2 sm:py-2
                    bg-gradient-to-r from-gray-50/80 to-white
                    border-b border-gray-200/60
                  "
                >
                  {/* Mac Traffic Lights with Sequential Animation */}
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
                    Content Input Area
                  </h3>

                  {/* Help Button - 우측 (Raw View 버튼과 동일한 크기) */}
                  <button
                    className="
                        flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                        text-gray-500 hover:text-gray-700
                        text-xs sm:text-sm rounded-md
                        hover:bg-gray-100
                        transition-colors duration-150
                      "
                    title="마크다운을 사용하여 컨텍스트 내용을 작성하세요. 파일 업로드: .md, .markdown, .txt"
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

                {/* Content Area - 에디터 직접 연결 */}
                <div className="relative flex-1 min-h-[400px] sm:min-h-[500px] lg:min-h-0">
                  <div className="toast-editor-container h-full min-h-[400px] sm:min-h-[500px] lg:min-h-full">
                    <ToastEditor
                      ref={editorRef}
                      content={formData.content.text}
                      onChange={handleContentChange}
                      height="100%"
                      className="border-0 h-full"
                      placeholder="여기에 컨텍스트 내용을 작성하세요..."
                      previewStyle="vertical"
                    />
                  </div>

                  <style
                    dangerouslySetInnerHTML={{
                      __html: `
                        /* ToastEditor 모든 요소의 테두리와 둥근 모서리 완전 제거 */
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
                        
                        /* 컨테이너 자체도 사각형으로 */
                        .toast-editor-container {
                          border-radius: 0 !important;
                          overflow: visible !important;
                          height: 100% !important;
                          min-height: 400px !important;
                        }
                        
                        /* 반응형 최소 높이 설정 */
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
                        
                        /* 에디터 배경 투명 및 높이 100% */
                        .toast-editor-container .toastui-editor {
                          background: transparent !important;
                          height: 100% !important;
                          min-height: inherit !important;
                        }
                        
                        /* 에디터 내부 요소들도 높이 100% */
                        .toast-editor-container .toastui-editor-main,
                        .toast-editor-container .toastui-editor-defaultUI,
                        .toast-editor-container .toastui-editor-contents {
                          height: 100% !important;
                          min-height: inherit !important;
                        }
                        
                        /* CodeMirror 영역 최소 높이 보장 */
                        .toast-editor-container .CodeMirror {
                          min-height: 400px !important;
                          height: auto !important;
                        }
                        
                        /* CodeMirror 내부 스크롤 영역 */
                        .toast-editor-container .CodeMirror-scroll {
                          min-height: 400px !important;
                          height: auto !important;
                        }
                        
                        /* CodeMirror 사이저 영역 */
                        .toast-editor-container .CodeMirror-sizer {
                          min-height: 400px !important;
                        }
                        
                        /* CodeMirror 라인 영역 */
                        .toast-editor-container .CodeMirror-lines {
                          min-height: 380px !important;
                          padding: 20px 0 !important;
                        }
                        
                        /* 마크다운 컨테이너 */
                        .toast-editor-container .toastui-editor-md-container {
                          min-height: 400px !important;
                        }
                        
                        /* 프리뷰 컨테이너 */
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

                  {/* 토큰 카운터 - 중앙 floating 메뉴 */}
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

      {/* 통합 파일 업로드 모달 */}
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
            // 외부 클릭 등으로 닫힐 때는 취소 처리
            pendingResolveRef.current?.(false);
            pendingResolveRef.current = null;
          }
          setConfirmOpen(open);
        }}
      >
        <AlertDialogContent className="sm:max-w-[580px] overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-[0_20px_80px_rgba(0,0,0,0.25)]">
          {/* Caution Bar */}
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
                  현재 "{selectedWorkspace?.name || '현재'}"에서 작성 중인
                  컨텍스트를 중단하고
                  <span className="mx-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                    <FolderOpen className="w-3.5 h-3.5" /> {targetWorkspaceName}
                  </span>
                  워크스페이스로 전환하시겠습니까?
                </AlertDialogDescription>
              </div>
            </div>
            <ul className="mt-4 ml-13 list-disc space-y-1.5 text-[14px] text-gray-600 marker:text-amber-500">
              <li>저장하지 않은 작성 내용이 사라질 수 있습니다.</li>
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
