import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  Loader2,
  Eye,
  Copy,
  Link,
  ArrowLeft,
  FileText,
  FileCode,
  Hash,
  CheckCircle,
  XCircle,
  Clock,
  Tag,
  Download,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '../components/ui/button';
import { contextApi, Context, Project } from '../lib/api';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import MarkdownViewer from '../components/MarkdownViewer';
import { getContentType, convertJsonToMarkdown } from '../utils/jsonToMarkdown';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { ContextDetailSkeleton } from '../components/ContextDetailSkeleton';
import {
  KNOWLEDGE_REVELATION_CONFIG,
  MAC_TRAFFIC_LIGHT_CONFIG,
  TAB_TRANSITION_CONFIG,
  BACK_BUTTON_CONFIG,
  ERROR_STATE_CONFIG,
  ACTION_BUTTON_CONFIG,
  getResponsiveAnimationConfig,
  getAccessibleAnimationConfig,
} from '../config/detailPageAnimations';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type {
  CopyButtonState,
  CopyButtonVisualState,
} from '../types/copy-button';
import {
  BUTTON_STATE_RESET_DELAY,
  BUTTON_STYLE_MAP,
  BUTTON_TEXT_MAP,
  getAccessibilityProps,
  getVisualState,
} from '../types/copy-button';
import { copyToClipboard } from '../utils/deepLink';

const BUTTON_ICON_COMPONENT_MAP: Record<CopyButtonVisualState, LucideIcon> = {
  default: Copy,
  loading: Loader2,
  success: CheckCircle,
  error: XCircle,
};

const BUTTON_ICON_CLASS_MAP: Record<CopyButtonVisualState, string> = {
  default: 'w-3 sm:w-4 h-3 sm:h-4 group-hover:scale-110 transition-transform',
  loading: 'w-3 sm:w-4 h-3 sm:h-4 animate-spin',
  success: 'w-3 sm:w-4 h-3 sm:h-4',
  error: 'w-3 sm:w-4 h-3 sm:h-4',
};

export function ContextDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [context, setContext] = useState<Context | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('preview');
  const [mappedProject, setMappedProject] = useState<Project | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [embedding, setEmbedding] = useState<{
    status: 'processing' | 'success' | 'failed';
    error?: string | null;
    attempts?: number;
    last_embedded_at?: string | null;
  } | null>(null);

  // 복사 버튼 상태 관리
  const [copyButtonState, setCopyButtonState] = useState<CopyButtonState>({
    isLoading: false,
    isSuccess: false,
    isError: false,
  });

  // 애니메이션을 위한 상태들
  const [isMobile, setIsMobile] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  // 반응형 감지
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // 애니메이션 설정 선택
  const animationConfig = prefersReducedMotion
    ? getAccessibleAnimationConfig(true)
    : isMobile
      ? getResponsiveAnimationConfig(true)
      : KNOWLEDGE_REVELATION_CONFIG;

  useEffect(() => {
    if (id) {
      // 컨텍스트 데이터만 로딩 상태 관리 (즉시 컨텐츠 표시)
      fetchContext();

      // 프로젝트 정보와 임베딩 상태는 백그라운드에서 병렬 처리
      fetchMappedProject();
      fetchEmbeddingStatus();
    }

    // 컴포넌트 언마운트 시 폴링 정리
    return () => stopEmbeddingPolling();
  }, [id]);

  const fetchContext = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      console.log('🔄 Context 데이터 로딩 시작:', id);
      const contextData = await contextApi.getContext(id);
      setContext(contextData);
      console.log(
        '✅ Context 데이터 로딩 완료, 컨텐츠 즉시 표시:',
        contextData.name
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch context');
      console.error('❌ Error fetching context:', err);
    } finally {
      setLoading(false);
      console.log('🏁 Context 로딩 상태 해제, 스켈레톤 숨김');
    }
  };

  const pollRef = useRef<number | null>(null);

  const fetchEmbeddingStatus = async () => {
    if (!id) return;
    try {
      const s = await contextApi.getEmbeddingStatus(id);
      setEmbedding(s as any);
      console.log('📊 임베딩 상태 조회:', s.status);

      // 상태가 완료/실패면 폴링 중지
      if (s.status === 'success' || s.status === 'failed') {
        console.log('🛑 임베딩 완료/실패, 폴링 중지:', s.status);
        stopEmbeddingPolling();
      }
      // 임베딩이 processing 중이면 자동으로 폴링 시작 (초기 로드 시)
      else if (s.status === 'processing' || s.status === 'pending') {
        console.log('⏳ 임베딩 진행 중, 자동 폴링 시작:', s.status);
        startEmbeddingPolling();
      }
    } catch (err) {
      // 상태 조회 실패는 UI에 치명적이지 않음
      console.warn('❌ Failed to fetch embedding status', err);
    }
  };

  const startEmbeddingPolling = () => {
    stopEmbeddingPolling();
    // 3초 간격 폴링 (처리 완료/실패 시 정지)
    pollRef.current = window.setInterval(() => {
      fetchEmbeddingStatus();
    }, 3000);
  };

  const stopEmbeddingPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const fetchMappedProject = async () => {
    if (!id) return;

    try {
      const project = await contextApi.getProjectForContext(id);
      setMappedProject(project); // null일 수도 있음 (정상적인 응답)
    } catch (err) {
      // 실제 오류 (컨텍스트 없음, 서버 오류 등)만 여기서 처리
      setMappedProject(null);
      console.warn('Error fetching project for context:', err);
    }
  };

  const handleEdit = () => {
    if (context) {
      navigate(`/context/${context.id}/edit`);
    }
  };

  const handleDeleteClick = () => {
    if (!context) return;
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!context) return;

    try {
      setDeleteLoading(true);
      await contextApi.deleteContext(context.id);
      toast.success('컨텍스트가 성공적으로 삭제되었습니다.');
      navigate('/contexts');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : '컨텍스트 삭제에 실패했습니다.'
      );
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
  };

  const handleRetryEmbedding = async () => {
    if (!context) return;
    try {
      await contextApi.triggerEmbedding(context.id);
      setEmbedding(
        prev =>
          ({
            status: 'processing',
            attempts: (prev?.attempts || 0) + 1,
            error: null,
            last_embedded_at: prev?.last_embedded_at || null,
          }) as any
      );

      // 재시도 시에만 폴링 시작
      startEmbeddingPolling();
      toast.success(
        '임베딩 작업을 재시작했습니다. 잠시 후 상태가 업데이트됩니다.'
      );
    } catch (err) {
      console.error('Failed to trigger embedding:', err);
      toast.error('임베딩 재시작에 실패했습니다.');
    }
  };

  const handleCopyContextId = async () => {
    if (!context?.id) {
      toast.error('복사할 컨텍스트 ID가 없습니다.');
      return;
    }

    // 로딩 상태 시작
    setCopyButtonState({
      isLoading: true,
      isSuccess: false,
      isError: false,
      lastCopiedAt: Date.now(),
    });

    try {
      const success = await copyToClipboard(context.id);
      
      if (success) {
        // 성공 상태
        setCopyButtonState({
          isLoading: false,
          isSuccess: true,
          isError: false,
          lastCopiedAt: Date.now(),
        });
        
        toast.success('컨텍스트 ID 복사 완료');
        
        // 2초 후 상태 리셋
        setTimeout(() => {
          setCopyButtonState({
            isLoading: false,
            isSuccess: false,
            isError: false,
          });
        }, BUTTON_STATE_RESET_DELAY);
      } else {
        // 실패 상태 (fallback도 실패)
        setCopyButtonState({
          isLoading: false,
          isSuccess: false,
          isError: true,
          lastCopiedAt: Date.now(),
        });
        
        toast.error('복사에 실패했습니다. 브라우저를 확인해주세요.');
        
        // 2초 후 상태 리셋
        setTimeout(() => {
          setCopyButtonState({
            isLoading: false,
            isSuccess: false,
            isError: false,
          });
        }, BUTTON_STATE_RESET_DELAY);
      }
    } catch (err) {
      console.error('Copy context ID failed:', err);
      
      // 에러 상태
      setCopyButtonState({
        isLoading: false,
        isSuccess: false,
        isError: true,
        lastCopiedAt: Date.now(),
      });
      
      toast.error('예기치 못한 오류가 발생했습니다.');
      
      // 2초 후 상태 리셋
      setTimeout(() => {
        setCopyButtonState({
          isLoading: false,
          isSuccess: false,
          isError: false,
        });
      }, BUTTON_STATE_RESET_DELAY);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hours ago`;

    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateTokens = (text: string): number => {
    if (!text || typeof text !== 'string') return 0;
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4));
  };

  const isMarkdownContent = (
    content: string | Record<string, any>
  ): boolean => {
    let text = '';

    if (typeof content === 'string') {
      text = content;
    } else if (content && content.text) {
      text = content.text;
    } else {
      return false;
    }

    // 빈 문자열은 마크다운이 아님
    if (!text.trim()) {
      return false;
    }

    // 모든 콘텐츠를 마크다운으로 처리 가능하도록 변경
    // JSON 데이터는 마크다운으로 변환하여 표시
    // CommonMark 명세에 따라 일반 텍스트도 유효한 마크다운입니다
    return true;
  };

  const getContextSize = (content: string | Record<string, any>) => {
    if (typeof content === 'string') {
      return calculateTokens(content).toLocaleString();
    }
    if (content && content.text) {
      return calculateTokens(content.text).toLocaleString();
    }
    return '0';
  };

  const getMarkdownContent = (
    content: string | Record<string, any>
  ): string => {
    let text = '';

    if (typeof content === 'string') {
      text = content;
    } else if (content && content.text) {
      text = content.text;
    } else if (content) {
      text = JSON.stringify(content, null, 2);
    } else {
      return '';
    }

    // 콘텐츠 타입 확인
    const contentType = getContentType(text);

    if (contentType === 'json') {
      // JSON 콘텐츠는 마크다운으로 변환
      return convertJsonToMarkdown(text);
    }

    // 마크다운 또는 텍스트는 그대로 반환
    return text;
  };

  const handleRawView = () => {
    let contentToShow = '';

    if (typeof context?.content === 'string') {
      contentToShow = context.content;
    } else if (context?.content && context.content.text) {
      contentToShow = context.content.text;
    } else if (context?.content) {
      contentToShow = JSON.stringify(context.content, null, 2);
    } else {
      toast.error('표시할 내용이 없습니다.');
      return;
    }

    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(`<pre>${contentToShow}</pre>`);
      newWindow.document.close();
    }
  };

  const handleCopyContent = async () => {
    try {
      let contentToCopy = '';

      if (typeof context?.content === 'string') {
        contentToCopy = context.content;
      } else if (context?.content && context.content.text) {
        contentToCopy = context.content.text;
      } else if (context?.content) {
        contentToCopy = JSON.stringify(context.content, null, 2);
      } else {
        toast.error('복사할 내용이 없습니다.');
        return;
      }

      await navigator.clipboard.writeText(contentToCopy);
      toast.success('복사 완료');
    } catch (err) {
      console.error('Failed to copy content:', err);
      toast.error('복사에 실패했습니다.');
    }
  };

  const handleCopyLink = () => {
    const currentUrl = window.location.href;
    navigator.clipboard
      .writeText(currentUrl)
      .then(() => {
        toast.success('링크 복사 완료');
      })
      .catch(() => {
        toast.error('링크 복사에 실패했습니다.');
      });
  };

  const handleDownloadMD = () => {
    if (!context) {
      toast.error('다운로드할 컨텍스트가 없습니다.');
      return;
    }

    try {
      let contentToDownload = '';

      if (typeof context.content === 'string') {
        contentToDownload = context.content;
      } else if (context.content && context.content.text) {
        contentToDownload = context.content.text;
      } else if (context.content) {
        contentToDownload = JSON.stringify(context.content, null, 2);
      } else {
        toast.error('다운로드할 내용이 없습니다.');
        return;
      }

      // Create a blob with the content
      const blob = new Blob([contentToDownload], {
        type: 'text/markdown;charset=utf-8',
      });

      // Create a download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${context.name.replace(/[^a-zA-Z0-9가-힣\s]/g, '')}.md`;

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      URL.revokeObjectURL(url);

      toast.success('MD 파일 다운로드 완료');
    } catch (err) {
      console.error('Failed to download MD file:', err);
      toast.error('파일 다운로드에 실패했습니다.');
    }
  };

  // Loading State with Skeleton - 컨텍스트 데이터가 없을 때만 스켈레톤 표시
  // 컨텍스트 데이터가 있으면 임베딩 상태와 무관하게 즉시 컨텐츠 표시
  if (!context && loading) {
    return (
      <AnimatePresence mode="wait">
        <ContextDetailSkeleton
          key="skeleton"
          isMobile={isMobile}
          prefersReducedMotion={prefersReducedMotion}
        />
      </AnimatePresence>
    );
  }

  if (error || !context) {
    return (
      <div className="min-h-screen bg-gray-50">
        <motion.div
          className="relative"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="container mx-auto px-6 py-8">
            <motion.div className="text-center" {...ERROR_STATE_CONFIG}>
              <h3 className="text-lg font-semibold mb-2">
                {error ? 'Error' : 'Context not found'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {error ||
                  "The context you're looking for doesn't exist or has been deleted."}
              </p>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button onClick={() => navigate('/contexts')} variant="outline">
                  Back to Contexts
                </Button>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  const copyButtonVisualState = getVisualState(copyButtonState);
  const CopyButtonIcon = BUTTON_ICON_COMPONENT_MAP[copyButtonVisualState];
  const copyButtonIconClassName = BUTTON_ICON_CLASS_MAP[copyButtonVisualState];
  const copyButtonClassName = cn(
    'group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 font-medium text-xs sm:text-sm rounded-lg shadow-sm hover:shadow-md transition-all duration-200 min-w-0 flex-shrink-0',
    BUTTON_STYLE_MAP[copyButtonVisualState]
  );
  const copyButtonTexts = BUTTON_TEXT_MAP[copyButtonVisualState];
  const copyButtonAccessibility = getAccessibilityProps(copyButtonVisualState);
  const copyButtonTitle = copyButtonAccessibility.title;
  const copyButtonAriaLabel = copyButtonAccessibility['aria-label'];
  const copyButtonAriaPressed = copyButtonAccessibility['aria-pressed'];
  const copyButtonAriaDescribedBy =
    copyButtonAccessibility['aria-describedby'];

  return (
    <div className="min-h-screen bg-gray-50">
      <AnimatePresence mode="wait">
        <motion.div
          key="content"
          className="relative"
          {...animationConfig.pageEntry}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
        >
          {/* Back Button with Delayed Navigation Entrance Animation */}
          <div className="container mx-auto px-4 sm:px-6 py-4">
            <motion.div {...animationConfig.navigationEntrance}>
              <motion.div
                {...BACK_BUTTON_CONFIG}
                whileHover="hover"
                whileTap="tap"
              >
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
            </motion.div>
          </div>

          <div className="container mx-auto px-4 sm:px-6 pb-8 sm:pb-12 lg:pb-16">
            {/* Header Unfold Animation */}
            <motion.div className="mb-6" {...animationConfig.headerUnfold}>
              <div
                className="
            bg-gradient-to-br from-white via-gray-50/30 to-emerald-50/20
            rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8
            shadow-[0_4px_15px_rgba(0,0,0,0.04)]
            border border-gray-200/60
            backdrop-blur-sm
          "
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-8">
                  {/* Left: Title and Description */}
                  <div className="flex-1 space-y-2 sm:space-y-3">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight break-words">
                      {context.name}
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 max-w-full lg:max-w-3xl leading-relaxed opacity-75 italic">
                      {context.description || 'No description provided'}
                    </p>
                    {/* Project Mapping Badge with Token/Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 lg:gap-6 mt-3 sm:mt-4">
                      {/* Important Badges */}
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        {/* Project Badge - Always show */}
                        <div
                          className={`
                      inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5
                      ${
                        mappedProject
                          ? 'bg-gradient-to-r from-indigo-50 to-indigo-100 text-indigo-700 border-indigo-200/60'
                          : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-600 border-gray-200/60'
                      }
                      rounded-full text-xs sm:text-sm font-medium
                      border shadow-sm
                    `}
                        >
                          <svg
                            className="w-3 sm:w-4 h-3 sm:h-4"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="hidden sm:inline">
                            {mappedProject ? mappedProject.name : 'None'}
                          </span>
                          <span className="sm:hidden">Project</span>
                        </div>

                        {/* Active/Embedding Unified Badge */}
                        {(() => {
                          // 기본 값
                          let cls =
                            'bg-gradient-to-r from-emerald-50 to-emerald-100 text-emerald-700 border-emerald-200/60';
                          let icon: JSX.Element = (
                            <CheckCircle className="w-3 sm:w-4 h-3 sm:h-4" />
                          );
                          let labelFull = 'Active';
                          let labelShort = 'ON';
                          let title: string | undefined = undefined;

                          if (!context.is_active) {
                            // 비활성은 기존 색 유지
                            cls =
                              'bg-gradient-to-r from-orange-50 to-orange-100 text-orange-700 border-orange-200/60';
                            icon = (
                              <XCircle className="w-3 sm:w-4 h-3 sm:h-4" />
                            );
                            labelFull = 'Inactive';
                            labelShort = 'OFF';
                          } else if (embedding) {
                            if (embedding.status === 'failed') {
                              cls =
                                'bg-gradient-to-r from-red-50 to-red-100 text-red-700 border-red-200/60';
                              icon = (
                                <XCircle className="w-3 sm:w-4 h-3 sm:h-4" />
                              );
                              labelFull = 'failed';
                              labelShort = 'failed';
                              title = embedding.error || undefined;
                            } else if (embedding.status === 'processing') {
                              // Processing → Blue
                              cls =
                                'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border-blue-200/60';
                              icon = (
                                <Loader2 className="w-3 sm:w-4 h-3 sm:h-4 animate-spin" />
                              );
                              labelFull = 'processing';
                              labelShort = 'processing';
                            } else {
                              // Success → Green
                              cls =
                                'bg-gradient-to-r from-emerald-50 to-emerald-100 text-emerald-700 border-emerald-200/60';
                              icon = (
                                <CheckCircle className="w-3 sm:w-4 h-3 sm:h-4" />
                              );
                              labelFull = 'successed';
                              labelShort = 'successed';
                            }
                          }

                          return (
                            <div
                              className={`inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium border shadow-sm ${cls}`}
                              title={title}
                            >
                              {icon}
                              <span className="hidden sm:inline">
                                {labelFull}
                              </span>
                              <span className="sm:hidden">{labelShort}</span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Divider - Hidden on mobile */}
                      <div className="hidden sm:block h-6 w-px bg-gray-300"></div>

                      {/* Secondary Info */}
                      <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:gap-6 text-xs sm:text-sm text-gray-600">
                        {/* Token Size */}
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <Hash className="w-3 sm:w-4 h-3 sm:h-4 text-gray-400" />
                          <span className="font-medium">
                            {getContextSize(context.content)}
                          </span>
                          <span className="hidden sm:inline">tokens</span>
                          <span className="sm:hidden">T</span>
                        </div>

                        {/* Updated Date */}
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <Clock className="w-3 sm:w-4 h-3 sm:h-4 text-gray-400" />
                          <span className="hidden lg:inline">
                            Updated {formatDate(context.updated_at)}
                          </span>
                          <span className="lg:hidden">
                            {formatDate(context.updated_at)}
                          </span>
                        </div>

                        {/* Tags */}
                        {context.metadata?.tags &&
                          Array.isArray(context.metadata.tags) &&
                          context.metadata.tags.length > 0 && (
                            <div className="flex items-start gap-1.5 sm:gap-2 w-full sm:w-auto">
                              <Tag className="w-3 sm:w-4 h-3 sm:h-4 text-gray-400 mt-0.5" />
                              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                                {context.metadata.tags
                                  .slice(0, 2)
                                  .map((tag: string, index: number) => (
                                    <span
                                      key={index}
                                      className="
                                inline-flex items-center px-1.5 sm:px-2 py-0.5 sm:py-1
                                bg-gray-100 hover:bg-gray-200
                                text-gray-700 text-xs font-medium
                                rounded border border-gray-200
                                transition-colors duration-150
                                whitespace-nowrap
                              "
                                      title={tag}
                                    >
                                      {tag.length > 8
                                        ? `${tag.slice(0, 8)}...`
                                        : tag}
                                    </span>
                                  ))}
                                {context.metadata.tags.length > 2 && (
                                  <span
                                    className="
                                inline-flex items-center px-1.5 sm:px-2 py-0.5 sm:py-1
                                bg-gray-100 hover:bg-gray-200
                                text-gray-700 text-xs font-bold
                                rounded border border-gray-200
                                transition-colors duration-150
                                cursor-pointer
                              "
                                    title={`${context.metadata.tags.slice(2).join(', ')}`}
                                  >
                                    +{context.metadata.tags.length - 2}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:flex-nowrap">
                    {/* Copy Context ID Button - Leftmost position with emphasized styling */}
                    <motion.button
                      {...ACTION_BUTTON_CONFIG}
                      onClick={handleCopyContextId}
                      disabled={copyButtonState.isLoading || !context?.id}
                      data-testid="copy-context-id-button"
                      className={copyButtonClassName}
                      title={copyButtonTitle}
                      aria-label={copyButtonAriaLabel}
                      aria-pressed={copyButtonAriaPressed}
                      aria-describedby={copyButtonAriaDescribedBy}
                    >
                      <CopyButtonIcon className={copyButtonIconClassName} />
                      <span className="hidden sm:inline">
                        {copyButtonTexts.full}
                      </span>
                      <span className="sm:hidden">{copyButtonTexts.short}</span>
                    </motion.button>

                    {/* Retry Embedding (only when failed) */}
                    {embedding?.status === 'failed' && (
                      <motion.button
                        {...ACTION_BUTTON_CONFIG}
                        onClick={handleRetryEmbedding}
                        className="
                        group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2
                        bg-red-50 hover:bg-red-100
                        text-red-700 hover:text-red-800
                        font-medium text-xs sm:text-sm rounded-lg
                        border border-red-200 hover:border-red-300
                        shadow-sm hover:shadow-md
                        transition-all duration-200
                        min-w-0 flex-shrink-0
                      "
                        title="임베딩 재시도"
                      >
                        <RefreshCw className="w-3 sm:w-4 h-3 sm:h-4" />
                        <span className="hidden sm:inline">임베딩 재시도</span>
                        <span className="sm:hidden">Retry</span>
                      </motion.button>
                    )}
                    <motion.button
                      {...ACTION_BUTTON_CONFIG}
                      onClick={handleEdit}
                      className="
                      group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2
                      bg-gray-100 hover:bg-blue-50
                      text-gray-700 hover:text-blue-600
                      font-medium text-xs sm:text-sm rounded-lg
                      border border-gray-200 hover:border-blue-200
                      shadow-sm hover:shadow-md
                      transition-all duration-200
                      min-w-0 flex-shrink-0
                    "
                      title="Edit context"
                    >
                      <svg
                        className="w-3 sm:w-4 h-3 sm:h-4 group-hover:rotate-12 transition-transform"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      <span className="hidden sm:inline">Update</span>
                      <span className="sm:hidden">Edit</span>
                    </motion.button>

                    <motion.button
                      {...ACTION_BUTTON_CONFIG}
                      onClick={handleDeleteClick}
                      className="
                      group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2
                      bg-gray-100 hover:bg-red-50
                      text-gray-700 hover:text-red-600
                      font-medium text-xs sm:text-sm rounded-lg
                      border border-gray-200 hover:border-red-200
                      shadow-sm hover:shadow-md
                      transition-all duration-200
                      min-w-0 flex-shrink-0
                    "
                      title="Delete context"
                    >
                      <svg
                        className="w-3 sm:w-4 h-3 sm:h-4 group-hover:rotate-12 transition-transform"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      <span className="hidden sm:inline">Delete</span>
                    </motion.button>

                    <motion.button
                      {...ACTION_BUTTON_CONFIG}
                      onClick={() => {
                        fetchContext();
                        fetchMappedProject();
                      }}
                      className="
                      group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2
                      bg-gray-100 hover:bg-gray-200
                      text-gray-700 hover:text-gray-600
                      font-medium text-xs sm:text-sm rounded-lg
                      border border-gray-200 hover:border-gray-300
                      shadow-sm hover:shadow-md
                      transition-all duration-200
                      min-w-0 flex-shrink-0
                    "
                      title="Refresh context"
                    >
                      <RefreshCw className="w-3 sm:w-4 h-3 sm:h-4 group-hover:rotate-180 transition-transform duration-300" />
                      <span className="hidden lg:inline">Refresh</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Enhanced Content Display Section with Content Materialize Animation */}
            <motion.div
              className="
            bg-gradient-to-br from-white to-gray-50/50
            rounded-xl sm:rounded-2xl overflow-hidden
            shadow-[0_8px_30px_rgba(0,0,0,0.08)] sm:shadow-[0_16px_50px_rgba(0,0,0,0.12),0_8px_25px_rgba(5,150,105,0.06)]
            border border-gray-200/60
            backdrop-blur-sm
          "
              {...animationConfig.contentMaterialize}
            >
              {/* Content Header - Mac Window Style */}
              <div
                className="
            relative flex items-center px-4 sm:px-6 lg:px-7 py-2 sm:py-2
            bg-gradient-to-r from-gray-50/80 to-white
            border-b border-gray-200/60
          "
              >
                {/* Mac Traffic Lights with Sequential Animation */}
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-3 h-3 rounded-full bg-red-400 shadow-sm"
                    {...MAC_TRAFFIC_LIGHT_CONFIG.red}
                  />
                  <motion.div
                    className="w-3 h-3 rounded-full bg-yellow-400 shadow-sm"
                    {...MAC_TRAFFIC_LIGHT_CONFIG.yellow}
                  />
                  <motion.div
                    className="w-3 h-3 rounded-full bg-green-400 shadow-sm"
                    {...MAC_TRAFFIC_LIGHT_CONFIG.green}
                  />
                </div>

                {/* Centered Title */}
                <h3
                  className="
              absolute left-1/2 transform -translate-x-1/2
              text-sm font-medium text-gray-700
            "
                >
                  Content Result
                </h3>

                {/* Subtle Action Buttons */}
                <div className="ml-auto flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={handleRawView}
                    disabled={!context?.content}
                    className={`
                  flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                  text-gray-500 hover:text-gray-700
                  text-xs sm:text-sm rounded-md
                  hover:bg-gray-100
                  transition-colors duration-150
                  ${!context?.content ? 'opacity-50 cursor-not-allowed' : ''}
                `}
                    title="Open in new window"
                  >
                    <Eye className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    <span className="hidden md:inline">Raw View</span>
                  </button>

                  <button
                    onClick={handleCopyContent}
                    disabled={!context?.content}
                    className={`
                  flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                  text-gray-500 hover:text-gray-700
                  text-xs sm:text-sm rounded-md
                  hover:bg-gray-100
                  transition-colors duration-150
                  ${!context?.content ? 'opacity-50 cursor-not-allowed' : ''}
                `}
                    title="Copy content to clipboard"
                  >
                    <Copy className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    <span className="hidden md:inline">Copy</span>
                  </button>

                  <button
                    onClick={handleCopyLink}
                    className="
                  flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                  text-gray-500 hover:text-gray-700
                  text-xs sm:text-sm rounded-md
                  hover:bg-gray-100
                  transition-colors duration-150
                "
                    title="Copy page link"
                  >
                    <Link className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    <span className="hidden md:inline">Share Link</span>
                  </button>

                  <button
                    onClick={handleDownloadMD}
                    disabled={!context?.content}
                    className={`
                  flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5
                  text-gray-500 hover:text-gray-700
                  text-xs sm:text-sm rounded-md
                  hover:bg-gray-100
                  transition-colors duration-150
                  ${!context?.content ? 'opacity-50 cursor-not-allowed' : ''}
                `}
                    title="Download as MD file"
                  >
                    <Download className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    <span className="hidden md:inline">Download</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                {/* Subtle Tab UI */}
                <div className="absolute top-2 sm:top-3 lg:top-4 right-2 sm:right-3 lg:right-4 z-10">
                  <div
                    className="
                inline-flex items-center p-0.5 sm:p-1
                bg-gray-100/80 rounded-md sm:rounded-lg
                shadow-sm border border-gray-200/60
              "
                  >
                    <button
                      onClick={() => setActiveTab('preview')}
                      className={`
                    flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 lg:py-2 text-xs sm:text-sm font-medium rounded-md
                    transition-all duration-200
                    ${
                      activeTab === 'preview'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
                    }
                  `}
                    >
                      <FileText className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('code')}
                      className={`
                    flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 lg:py-2 text-xs sm:text-sm font-medium rounded-md
                    transition-all duration-200
                    ${
                      activeTab === 'code'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
                    }
                  `}
                    >
                      <FileCode className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                      <span className="hidden sm:inline">Raw</span>
                    </button>
                  </div>
                </div>

                {/* Content Display Area with Tab Animation */}
                <div>
                  <AnimatePresence mode="wait">
                    {/* Preview Tab Content */}
                    {activeTab === 'preview' && (
                      <motion.div
                        key="preview"
                        {...TAB_TRANSITION_CONFIG.enter}
                        exit={TAB_TRANSITION_CONFIG.exit}
                      >
                        <div
                          className="
                    h-[calc(100vh-220px)] sm:h-[calc(100vh-260px)] lg:h-[calc(100vh-300px)] overflow-y-auto 
                    bg-white
                  "
                          data-testid="context-content-preview"
                        >
                          {isMarkdownContent(context.content) ? (
                            <div className="p-4 sm:p-6 lg:p-8">
                              <MarkdownViewer
                                content={getMarkdownContent(context.content)}
                                height="auto"
                                className="markdown-content"
                              />
                            </div>
                          ) : (
                            <div className="p-8 sm:p-12 lg:p-16 text-center">
                              <div
                                className="
                        w-20 h-20 mx-auto mb-6 rounded-2xl
                        bg-gradient-to-br from-gray-100 to-gray-200
                        flex items-center justify-center
                        shadow-lg transform hover:scale-105
                        transition-all duration-300
                      "
                              >
                                <FileText className="w-10 h-10 text-gray-400" />
                              </div>
                              <h4 className="text-xl font-semibold text-gray-900 mb-3">
                                Not a Markdown Document
                              </h4>
                              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                                This content doesn't appear to be in Markdown
                                format.
                              </p>
                              <button
                                onClick={() => setActiveTab('code')}
                                className="
                          group flex items-center gap-3 px-6 py-3 mx-auto
                          bg-gradient-to-r from-emerald-600 to-emerald-700
                          hover:from-emerald-700 hover:to-emerald-800
                          text-white font-medium rounded-xl
                          shadow-md hover:shadow-lg
                          transform hover:scale-105
                          transition-all duration-300
                        "
                              >
                                <FileCode className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                                View Raw Content
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* Raw Content Tab */}
                    {activeTab === 'code' && (
                      <motion.div
                        key="code"
                        {...TAB_TRANSITION_CONFIG.enter}
                        exit={TAB_TRANSITION_CONFIG.exit}
                      >
                        <div
                          className="
                    h-[calc(100vh-220px)] sm:h-[calc(100vh-260px)] lg:h-[calc(100vh-300px)] overflow-y-auto
                    bg-gray-900
                  "
                          data-testid="context-content-code"
                        >
                          {typeof context.content === 'string' ? (
                            <pre
                              className="
                      w-full bg-gray-900 text-emerald-400
                      p-4 sm:p-6 lg:p-8 font-mono text-xs sm:text-sm leading-relaxed
                      whitespace-pre-wrap overflow-x-auto break-words
                      h-full
                    "
                            >
                              {context.content}
                            </pre>
                          ) : context.content && context.content.text ? (
                            <pre
                              className="
                      w-full bg-gray-900 text-emerald-400
                      p-4 sm:p-6 lg:p-8 font-mono text-xs sm:text-sm leading-relaxed
                      whitespace-pre-wrap overflow-x-auto break-words
                      h-full
                    "
                            >
                              {context.content.text}
                            </pre>
                          ) : (
                            <pre
                              className="
                      w-full bg-gray-900 text-emerald-400
                      p-4 sm:p-6 lg:p-8 font-mono text-xs sm:text-sm leading-relaxed
                      whitespace-pre-wrap overflow-x-auto break-words
                      h-full
                    "
                            >
                              {JSON.stringify(context.content, null, 2)}
                            </pre>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Delete Confirmation Modal */}
          <DeleteConfirmDialog
            isOpen={showDeleteConfirm}
            onClose={handleDeleteCancel}
            onConfirm={handleDeleteConfirm}
            contextName={context?.name}
            isLoading={deleteLoading}
            title="컨텍스트 삭제"
            description="이 작업은 되돌릴 수 없습니다."
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
