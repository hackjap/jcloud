import { useState, useEffect, useCallback, useRef } from 'react';
import { ConversionResult } from '../types/documentConversion';
import { shouldHandleGlobalKeyboardEvent } from '../utils/keyboardUtils';
import { DocumentUploader } from '../components/DocumentUploader';
import MarkdownViewer from '../components/MarkdownViewer';
import { Button } from '../components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs';
import {
  Copy,
  Download,
  FileText,
  ArrowRight,
  RefreshCw,
  Bot,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { extractMeaningfulMarkdown } from '../utils/markdownExtract';
import ExtractedContextModal from '../components/ExtractedContextModal';
// import TemplateSelect from '../components/TemplateSelect';
import { TemplateRegistry } from '../utils/templateRegistry';
import { buildApiReadyForTemplate } from '../utils/templatePreprocessors';

// AI 처리 관련 임포트
import {
  AIProcessingOptions,
  AIProcessingState,
  DEFAULT_AI_PROCESSING_OPTIONS,
} from '../types/aiProcessing';
import {
  processDocumentWithAI,
  applyTemplate,
  AIProcessingError,
} from '../utils/aiProcessing';
import { AIProcessingPanel } from '../components/document-processing/AIProcessingPanel';
import { ProcessingProgress } from '../components/document-processing/ProcessingProgress';
import { QualityReport } from '../components/document-processing/QualityReport';
import { TemplateRecommendation } from '../components/document-processing/TemplateRecommendation';
import ConversionResultModal from '../components/document-processing/ConversionResultModal';
import AIProcessingWizard from '../components/document-processing/AIProcessingWizard';
import { contextApi } from '../lib/api';
import AgentRequestModal from '../components/document-processing/AgentRequestModal';
import { useWorkspaceState } from '../lib/workspaceContext';

export function DocumentManagementPage() {
  const { selectedWorkspace } = useWorkspaceState();
  const [conversionResult, setConversionResult] =
    useState<ConversionResult | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const zoomRef = useRef(100);
  const [modalState, setModalState] = useState<{open: boolean; data: any}>({
    open: false,
    data: null,
  });
  const [selectedTemplate] = useState<string | null>(null);

  // 워크플로우 처리 상태
  const [workflowProcessing, setWorkflowProcessing] = useState<any>({
    processingId: null,
    status: null,
    poller: null,
  });

  // AI 처리 관련 상태
  const [aiOptions, setAiOptions] = useState<AIProcessingOptions>(
    DEFAULT_AI_PROCESSING_OPTIONS
  );
  const [aiProcessingState, setAiProcessingState] = useState<AIProcessingState>(
    {
      stage: 'idle',
      progress: 0,
      message: 'AI 처리 준비 완료',
    }
  );
  const [showAiPanel] = useState(false);
  const [aiStartTime, setAiStartTime] = useState<number | null>(null);
  const [aiResults, setAiResults] = useState<any>({});

  // 드래그-팬 기능을 위한 상태
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const panRef = useRef({ x: 0, y: 0 });

  // zoomLevel과 ref 동기화
  useEffect(() => {
    zoomRef.current = zoomLevel;
  }, [zoomLevel]);

  // panOffset과 ref 동기화
  useEffect(() => {
    panRef.current = panOffset;
  }, [panOffset]);

  // 워크플로우 폴링 정리
  useEffect(() => {
    return () => {
      if (workflowProcessing && workflowProcessing.poller) {
        workflowProcessing.poller.destroy();
      }
    };
  }, [workflowProcessing]);

  const handleConversionComplete = (result: ConversionResult) => {
    setConversionResult(result);
    // Do not auto-open the result modal; user opens it via button on the panel
  };

  // 모달 상태
  const [conversionModalOpen, setConversionModalOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [agentModalOpen, setAgentModalOpen] = useState(false);

  // Ctrl + 스크롤 확대/축소 기능
  const handleWheelZoom = useCallback((e: WheelEvent) => {
    // Ctrl (Windows/Linux) 또는 Cmd (Mac) 키가 눌렸는지 확인
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();

      console.log('Zoom event triggered:', {
        deltaY: e.deltaY,
        currentZoom: zoomRef.current,
      });

      // 스크롤 방향에 따라 확대/축소 (deltaY > 0 = 아래로 = 축소, deltaY < 0 = 위로 = 확대)
      const delta = e.deltaY > 0 ? -10 : 10;
      const newZoom = Math.max(50, Math.min(200, zoomRef.current + delta));

      console.log('New zoom level:', newZoom);
      setZoomLevel(newZoom);

      // 마크다운 뷰어에 직접 접근하여 확대/축소 적용
      const markdownViewer = document.querySelector('.markdown-viewer-wrapper');

      if (markdownViewer) {
        const scale = newZoom / 100;

        // CSS 변수를 사용하여 줌과 팬 적용
        const zoomContainer = document.querySelector(
          '.markdown-zoom-container'
        );
        if (zoomContainer) {
          (zoomContainer as HTMLElement).style.setProperty(
            '--zoom-scale',
            (newZoom / 100).toString()
          );

          // 팬 오프셋도 함께 적용
          const currentPan = panRef.current;
          (zoomContainer as HTMLElement).style.setProperty(
            '--pan-x',
            `${currentPan.x}px`
          );
          (zoomContainer as HTMLElement).style.setProperty(
            '--pan-y',
            `${currentPan.y}px`
          );
        }

        // 백업: 개별 스타일 적용
        (markdownViewer as HTMLElement).style.width = '100%';
        (markdownViewer as HTMLElement).style.height = '100%';

        console.log('Applied zoom:', { scale, zoomLevel: newZoom });
      } else {
        console.log('Markdown viewer not found');
      }
    }
  }, []);

  useEffect(() => {
    // 키보드 이벤트도 감지 (Ctrl + / - 키)
    const handleKeyZoom = (e: KeyboardEvent) => {
      // 입력 필드에 포커스가 있으면 줌 키보드 이벤트 무시
      if (!shouldHandleGlobalKeyboardEvent()) return;
      
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === '=' || e.key === '+' || e.key === '-')
      ) {
        e.preventDefault();

        const delta = e.key === '=' || e.key === '+' ? 10 : -10;
        const newZoom = Math.max(50, Math.min(200, zoomRef.current + delta));

        console.log('Keyboard zoom:', { key: e.key, newZoom });
        setZoomLevel(newZoom);

        const markdownViewer = document.querySelector(
          '.markdown-viewer-wrapper'
        );

        if (markdownViewer) {
          const scale = newZoom / 100;

          // CSS 변수를 사용하여 줌과 팬 적용
          const zoomContainer = document.querySelector(
            '.markdown-zoom-container'
          );
          if (zoomContainer) {
            (zoomContainer as HTMLElement).style.setProperty(
              '--zoom-scale',
              (newZoom / 100).toString()
            );

            // 팬 오프셋도 함께 적용
            const currentPan = panRef.current;
            (zoomContainer as HTMLElement).style.setProperty(
              '--pan-x',
              `${currentPan.x}px`
            );
            (zoomContainer as HTMLElement).style.setProperty(
              '--pan-y',
              `${currentPan.y}px`
            );
          }

          // 백업: 개별 스타일 적용
          (markdownViewer as HTMLElement).style.width = '100%';
          (markdownViewer as HTMLElement).style.height = '100%';

          console.log('Keyboard zoom applied:', { scale, zoomLevel: newZoom });
        }
      }
    };

    // 전체 문서에 이벤트 리스너 추가
    document.addEventListener('wheel', handleWheelZoom, { passive: false });
    document.addEventListener('keydown', handleKeyZoom);

    console.log('Zoom event listeners added to document');

    return () => {
      document.removeEventListener('wheel', handleWheelZoom);
      document.removeEventListener('keydown', handleKeyZoom);
      console.log('Zoom event listeners removed from document');
    };
  }, [handleWheelZoom]);

  // 줌 레벨 리셋 기능
  const resetZoom = () => {
    console.log('Resetting zoom to 100%');
    setZoomLevel(100);
    zoomRef.current = 100;

    // 마크다운 뷰어에 직접 접근하여 리셋
    const markdownViewer = document.querySelector('.markdown-viewer-wrapper');

    if (markdownViewer) {
      // CSS 변수를 사용하여 줌과 팬 모두 리셋
      const zoomContainer = document.querySelector('.markdown-zoom-container');
      if (zoomContainer) {
        (zoomContainer as HTMLElement).style.setProperty('--zoom-scale', '1');
        (zoomContainer as HTMLElement).style.setProperty('--pan-x', '0px');
        (zoomContainer as HTMLElement).style.setProperty('--pan-y', '0px');
      }

      (markdownViewer as HTMLElement).style.width = '100%';
      (markdownViewer as HTMLElement).style.height = '100%';

      console.log('Zoom reset applied');
    } else {
      console.log('Markdown viewer not found for reset');
    }

    // 팬 오프셋도 리셋
    setPanOffset({ x: 0, y: 0 });
    panRef.current = { x: 0, y: 0 };
  };

  // 드래그-팬 이벤트 핸들러들
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // 우클릭이나 다른 버튼은 무시
    if (e.button !== 0) return;

    e.preventDefault();
    setIsPanning(true);
    setPanStart({ x: e.clientX, y: e.clientY });

    // 커서 변경
    document.body.style.cursor = 'grabbing';
    console.log('Pan started:', { x: e.clientX, y: e.clientY });
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isPanning) return;

      e.preventDefault();
      const deltaX = e.clientX - panStart.x;
      const deltaY = e.clientY - panStart.y;

      const newOffset = {
        x: panRef.current.x + deltaX,
        y: panRef.current.y + deltaY,
      };

      setPanOffset(newOffset);

      // 팬 오프셋을 CSS 변수로 적용 (콘텐츠만 이동, 레이아웃 고정)
      const zoomContainer = document.querySelector('.markdown-zoom-container');
      if (zoomContainer) {
        (zoomContainer as HTMLElement).style.setProperty(
          '--pan-x',
          `${newOffset.x}px`
        );
        (zoomContainer as HTMLElement).style.setProperty(
          '--pan-y',
          `${newOffset.y}px`
        );
      }

      // 새로운 시작점 설정 (연속적인 드래그를 위해)
      setPanStart({ x: e.clientX, y: e.clientY });

      console.log('Panning:', newOffset);
    },
    [isPanning, panStart, zoomRef]
  );

  const handleMouseUp = useCallback(() => {
    if (!isPanning) return;

    setIsPanning(false);
    document.body.style.cursor = 'default';
    console.log('Pan ended');
  }, [isPanning]);

  // 전역 마우스 이벤트 리스너 등록
  useEffect(() => {
    if (isPanning) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isPanning, handleMouseMove, handleMouseUp]);

  // AI 처리 함수들
  const handleAiProcessing = async (opts?: Partial<AIProcessingOptions>) => {
    if (!conversionResult) return;

    const nextOptions = {
      ...aiOptions,
      enable_analysis: opts?.enable_analysis ?? aiOptions.enable_analysis,
      enable_enhancement:
        opts?.enable_enhancement ?? aiOptions.enable_enhancement,
      enable_recommendation:
        opts?.enable_recommendation ?? aiOptions.enable_recommendation,
    } as AIProcessingOptions;

    const isProcessingEnabled =
      nextOptions.enable_analysis ||
      nextOptions.enable_enhancement ||
      nextOptions.enable_recommendation;
    if (!isProcessingEnabled) {
      toast.error('최소 하나의 AI 기능을 활성화해주세요.');
      return;
    }

    try {
      setWizardOpen(true);
      setAiStartTime(Date.now());
      setAiProcessingState({
        stage: 'analyzing',
        progress: 0,
        message: 'AI 처리를 시작합니다...',
      });

      const result = await processDocumentWithAI(
        conversionResult.markdown,
        conversionResult.original_filename,
        {
          enableAnalysis: nextOptions.enable_analysis,
          enableEnhancement: nextOptions.enable_enhancement,
          enableRecommendation: nextOptions.enable_recommendation,
          analysisOptions: nextOptions.analysis_options,
          enhancementOptions: nextOptions.enhancement_options,
          maxRecommendations:
            nextOptions.recommendation_options.max_recommendations,
        },
        (stage: any, progress: number, message: string) => {
          setAiProcessingState({
            stage: stage as any,
            progress,
            message,
          });
        }
      );

      // 결과 저장
      setAiResults({
        analysis: result.analysis,
        enhancement: result.enhancement,
        recommendations: result.recommendations,
      });

      // 향상된 마크다운이 있으면 교체
      if (result.enhancement?.enhanced_markdown) {
        setConversionResult((prev: any) =>
          prev
            ? {
                ...prev,
                markdown: result.enhancement!.enhanced_markdown,
                enhanced_markdown: result.enhancement!.enhanced_markdown,
                enhancement_result: result.enhancement,
              }
            : null
        );
      }

      // 분석 결과 추가
      if (result.analysis) {
        setConversionResult((prev: any) =>
          prev
            ? {
                ...prev,
                ai_analysis: result.analysis,
              }
            : null
        );
      }

      // 추천 결과 추가
      if (result.recommendations) {
        setConversionResult((prev: any) =>
          prev
            ? {
                ...prev,
                template_recommendations: result.recommendations,
              }
            : null
        );
      }

      setAiProcessingState({
        stage: 'completed',
        progress: 100,
        message: 'AI 처리가 완료되었습니다!',
        analysis: result.analysis,
        enhancement: result.enhancement,
        recommendations: result.recommendations,
      });

      toast.success('AI 처리가 완료되었습니다!');
    } catch (error) {
      console.error('AI processing error:', error);

      setAiProcessingState({
        stage: 'error',
        progress: 0,
        message:
          error instanceof AIProcessingError
            ? error.message
            : '처리 중 오류가 발생했습니다.',
        error: error instanceof Error ? error.message : '알 수 없는 오류',
      });

      toast.error(
        error instanceof AIProcessingError
          ? error.message
          : 'AI 처리 중 오류가 발생했습니다.'
      );
    }
  };

  const handleTemplateApplication = async (
    templateId: string,
    mappingSuggestions?: Record<string, string>
  ): Promise<string> => {
    if (!conversionResult) return '';

    try {
      const currentMarkdown =
        conversionResult.enhanced_markdown || conversionResult.markdown;
      const apiReady = buildApiReadyForTemplate(currentMarkdown, templateId);
      // 디버깅 출력: 보내기 전/보낼 값
      console.log(
        '[Template Debug] 보내기 전 값(original):',
        apiReady.original
      );
      console.log(
        '[Template Debug] 보낼 값(templateSanitized):',
        apiReady.templateSanitized
      );

      const result = await applyTemplate({
        markdown_content: apiReady.templateSanitized,
        template_id: templateId,
        mapping_suggestions: mappingSuggestions,
      });

      // 적용된 마크다운으로 업데이트
      setConversionResult((prev: any) =>
        prev
          ? {
              ...prev,
              markdown: result.applied_markdown,
              enhanced_markdown: result.applied_markdown,
            }
          : null
      );

      toast.success(`${result.template_name} 템플릿이 적용되었습니다!`);
      console.log(
        '[Template Applied Result] markdown:',
        result.applied_markdown
      );
      return result.applied_markdown;
    } catch (error) {
      console.error('Template application error:', error);
      throw error; // TemplateRecommendation 컴포넌트에서 처리
    }
  };

  const resetAiProcessing = () => {
    setAiProcessingState({
      stage: 'idle',
      progress: 0,
      message: 'AI 처리 준비 완료',
    });
    setAiResults({});
    setAiStartTime(null);
  };

  const handleNewConversion = () => {
    setConversionResult(null);
    resetAiProcessing();

    // 워크플로우 폴링 정리 및 상태 초기화
    if (workflowProcessing.poller) {
      workflowProcessing.poller.destroy();
    }
    setWorkflowProcessing({
      processingId: null,
      status: null,
      poller: null,
    });
  };

  const handleSendToAgent = () => {
    setAgentModalOpen(true);
  };

  const handleStartAgentProcessing = async () => {
    console.log('📍 DocumentManagementPage.handleStartAgentProcessing 호출됨');
    console.log('ℹ️ 이 함수는 더이상 sendToAgent를 직접 호출하지 않습니다');
    console.log('ℹ️ AgentRequestModal에서 모든 처리를 담당합니다');

    // AgentRequestModal에서 모든 처리가 완료됨
    // 이 함수는 레거시 호출을 위해 유지하지만 실제 작업은 하지 않음
    return;
  };

  const handleCopyToClipboard = async () => {
    if (conversionResult?.markdown) {
      try {
        await navigator.clipboard.writeText(conversionResult.markdown);
        toast.success('마크다운이 클립보드에 복사되었습니다!');
      } catch (error) {
        toast.error('클립보드 복사에 실패했습니다.');
      }
    }
  };

  const handleDownload = () => {
    if (conversionResult?.markdown) {
      const blob = new Blob([conversionResult.markdown], {
        type: 'text/markdown',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;

      // 파일명 생성 개선: title, original_filename 순으로 fallback
      let filename = 'document';

      if (conversionResult.title && conversionResult.title.trim()) {
        filename = conversionResult.title.trim();
      } else if (conversionResult.original_filename) {
        // 확장자 제거하고 사용
        filename = conversionResult.original_filename.replace(/\.[^/.]+$/, '');
      }

      // 안전한 파일명으로 변환 (특수문자 제거, 공백을 언더스코어로)
      const safeFilename = filename
        .replace(/[<>:"/\\|?*]/g, '') // 파일명에 사용할 수 없는 문자 제거
        .replace(/\s+/g, '_') // 연속 공백을 언더스코어로
        .replace(/_{2,}/g, '_') // 연속 언더스코어를 하나로
        .replace(/^_|_$/g, '') // 시작/끝 언더스코어 제거
        .substring(0, 100); // 최대 길이 제한

      // 최종 파일명이 비어있으면 기본값 사용
      const finalFilename = safeFilename || 'document';

      a.download = `${finalFilename}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('마크다운 파일이 다운로드되었습니다!');
    }
  };

  // 의미 추출(또는 템플릿 매핑) 후 모달로 컨텍스트 저장 템플릿 제공
  const handleExtractAndSave = async () => {
    if (!conversionResult) return;
    try {
      let condensedMarkdown: string;
      let details: Record<string, any> = {};

      if (selectedTemplate) {
        const applied = TemplateRegistry.apply(
          selectedTemplate,
          conversionResult.markdown
        );
        condensedMarkdown = applied.markdown;
        details = { template: applied.metadata, issues: applied.issues };
      } else {
        const res = extractMeaningfulMarkdown(
          conversionResult.markdown,
          conversionResult.title
        );
        condensedMarkdown = res.condensedMarkdown;
        details = res.details;
      }
      setModalState({
        open: true,
        data: {
          title: conversionResult.title,
          condensedMarkdown,
          originalFilename: conversionResult.original_filename,
          processingTime: conversionResult.processing_time,
          extractedDetails: details,
        },
      });
    } catch (e: any) {
      toast.error(e.message || '의미 추출/저장에 실패했습니다');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header - Enhanced */}
        <div className="mb-8">
          <div className="relative">
            {/* Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 rounded-2xl shadow-sm border border-gray-100/50 -z-10"></div>

            <div className="relative px-8 py-6">
              <div className="flex items-center justify-between">
                <div className="space-y-4">
                  {/* Enhanced Title with Left Accent Bar */}
                  <div className="relative animate-[fadeInUp_0.6s_ease-out_0.1s_both] flex items-center gap-4">
                    {/* Left Accent Bar */}
                    <div className="w-2 h-16 bg-gradient-to-b from-gray-600 to-gray-800 rounded-full shadow-sm"></div>
                    <div>
                      <h1 className="text-5xl font-bold text-gray-900 tracking-tight leading-tight">
                        Document Parser
                      </h1>
                      {/* Subtle bottom accent line */}
                      <div className="mt-2 h-0.5 w-20 bg-gradient-to-r from-gray-600 to-transparent rounded-full opacity-60"></div>
                    </div>
                  </div>

                  {/* Enhanced Description */}
                  <div className="flex items-center gap-3 animate-[fadeInUp_0.6s_ease-out_0.2s_both]">
                    <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center shadow-sm">
                      <svg
                        className="w-3 h-3 text-blue-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-600 text-base font-medium">
                      업로드한 문서를 마크다운으로 변환하고 AI 템플릿을
                      적용하세요
                    </p>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-sm text-gray-600">정상</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 메인 콘텐츠 - 50:50 분할 뷰 */}
        <div className="bg-white rounded-lg border shadow-sm">
          <div className="h-[calc(100vh-240px)] flex">
            {/* 왼쪽: 파일 업로드 */}
            <div className="w-1/2 border-r border-gray-200 bg-gray-50">
              <div className="h-full flex flex-col">
                <div className="px-6 py-4 border-b border-gray-200 bg-white">
                  <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-blue-600" />
                    문서 업로드
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    변환할 문서를 선택하거나 드래그해서 놓으세요
                  </p>
                </div>

                <div className="flex-1 px-4 md:px-6 py-4 overflow-y-auto flex flex-col">
                  {conversionResult ? (
                    <div className="flex-1 min-h-0 flex flex-col space-y-6">
                      {/* 변환 완료 상태 */}
                      <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText className="h-8 w-8 text-green-600" />
                          </div>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">
                            변환 완료!
                          </h3>
                          <p className="text-sm text-gray-600 mb-4">
                            {conversionResult.original_filename} 파일이
                            마크다운으로 변환되었습니다.
                          </p>

                          {/* 파일 정보 */}
                          <div className="bg-white rounded-lg border p-4 mb-6 text-left">
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div>
                                <span className="text-gray-500">파일명:</span>
                                <div className="font-medium text-gray-900">
                                  {conversionResult.original_filename}
                                </div>
                              </div>
                              <div>
                                <span className="text-gray-500">제목:</span>
                                <div className="font-medium text-gray-900">
                                  {conversionResult.title}
                                </div>
                              </div>
                              <div>
                                <span className="text-gray-500">크기:</span>
                                <div className="font-medium text-gray-900">
                                  {(conversionResult.file_size / 1024).toFixed(
                                    1
                                  )}{' '}
                                  KB
                                </div>
                              </div>
                              <div>
                                <span className="text-gray-500">
                                  처리 시간:
                                </span>
                                <div className="font-medium text-gray-900">
                                  {conversionResult.processing_time?.toFixed(2)}
                                  초
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 액션 버튼 */}
                          <div className="space-y-3">
                            <div className="flex gap-2">
                              <Button
                                onClick={handleCopyToClipboard}
                                variant="outline"
                                className="flex-1 flex items-center justify-center gap-2"
                              >
                                <Copy className="h-4 w-4" />
                                복사
                              </Button>
                              <Button
                                onClick={handleDownload}
                                variant="outline"
                                className="flex-1 flex items-center justify-center gap-2"
                              >
                                <Download className="h-4 w-4" />
                                다운로드
                              </Button>
                            </div>

                            {/* AI 템플릿 변환 버튼 */}
                            <Button
                              onClick={handleSendToAgent}
                              className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700"
                              variant="default"
                            >
                              <Bot className="h-4 w-4" />
                              AI 템플릿 변환
                            </Button>

                            {/* 의미 추출/템플릿 변환/컨텍스트 추가는 통합 모달 탭으로 제공 */}
                            <Button
                              onClick={handleNewConversion}
                              className="w-full flex items-center justify-center gap-2"
                              variant="default"
                            >
                              <RefreshCw className="h-4 w-4" />새 파일 변환
                            </Button>
                          </div>

                          {/* AI 처리 패널 */}
                          {showAiPanel && (
                            <div className="mt-6 border-t border-gray-200 pt-6">
                              <AIProcessingPanel
                                onOptionsChange={setAiOptions}
                                disabled={
                                  aiProcessingState.stage === 'analyzing' ||
                                  aiProcessingState.stage === 'enhancing' ||
                                  aiProcessingState.stage === 'recommending'
                                }
                              />
                            </div>
                          )}

                          {/* AI 처리 진행 상태 */}
                          {aiProcessingState.stage !== 'idle' && (
                            <div className="mt-6 border-t border-gray-200 pt-6">
                              <ProcessingProgress
                                stage={aiProcessingState.stage}
                                progress={aiProcessingState.progress}
                                message={aiProcessingState.message}
                                startTime={aiStartTime || undefined}
                                enabledStages={{
                                  analysis: aiOptions.enable_analysis,
                                  enhancement: aiOptions.enable_enhancement,
                                  recommendation:
                                    aiOptions.enable_recommendation,
                                }}
                              />
                            </div>
                          )}

                          {/* AI 분석 결과 */}
                          {(aiResults.analysis || aiResults.enhancement) && (
                            <div className="mt-6 border-t border-gray-200 pt-6">
                              <QualityReport
                                analysis={aiResults.analysis}
                                enhancement={aiResults.enhancement}
                              />
                            </div>
                          )}

                          {/* 템플릿 추천 */}
                          {aiResults.recommendations && (
                            <div className="mt-6 border-t border-gray-200 pt-6">
                              <TemplateRecommendation
                                recommendations={aiResults.recommendations}
                                onApplyTemplate={async (
                                  templateId: string,
                                  mappingSuggestions?: Record<string, string>
                                ) => {
                                  await handleTemplateApplication(
                                    templateId,
                                    mappingSuggestions
                                  );
                                }}
                                isApplying={false}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <DocumentUploader
                        onConversionComplete={handleConversionComplete}
                        className="h-full"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 오른쪽: 변환 결과 */}
            <div className="w-1/2 bg-white">
              <div className="h-full flex flex-col">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                    <ArrowRight className="h-5 w-5 mr-2 text-blue-600" />
                    변환 결과
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    왼쪽에서 문서를 업로드하면 마크다운으로 변환된 결과를
                    실시간으로 확인할 수 있습니다.
                  </p>
                </div>

                <div className="flex-1 overflow-hidden document-parser-result px-4 md:px-6 py-4">
                  {conversionResult ? (
                    <Tabs
                      defaultValue="preview"
                      className="h-full flex flex-col"
                    >
                      <div className="px-6 pt-4">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="preview">미리보기</TabsTrigger>
                          <TabsTrigger value="markdown">마크다운</TabsTrigger>
                        </TabsList>
                      </div>
                      <TabsContent
                        value="preview"
                        className="flex-1 px-6 pb-6 mt-4 overflow-hidden"
                      >
                        <div className="h-full border rounded-lg overflow-hidden">
                          {/* 안내 메시지 - 고정 높이 */}
                          <div className="h-14 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 flex items-center">
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center space-x-3">
                                <span className="text-sm font-medium text-gray-700">
                                  📖 미리보기
                                </span>
                                <span className="text-xs px-2 py-1 bg-white rounded-md border border-gray-200 text-gray-600">
                                  {zoomLevel}%
                                </span>
                                <button
                                  onClick={resetZoom}
                                  className={`text-xs px-2 py-1 rounded transition-colors ${
                                    zoomLevel !== 100
                                      ? 'bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer'
                                      : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                  }`}
                                  disabled={zoomLevel === 100}
                                >
                                  리셋
                                </button>
                              </div>
                              <div className="text-xs text-gray-600 flex items-center space-x-2">
                                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 shadow-sm">
                                  <span className="font-mono text-xs">
                                    Ctrl + 스크롤
                                  </span>
                                </span>
                                <span className="text-gray-500">또는</span>
                                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 shadow-sm">
                                  <span className="font-mono text-xs">
                                    Ctrl + (+,-)
                                  </span>
                                </span>
                                <span>확대/축소</span>
                                <span className="text-gray-500 mx-1">•</span>
                                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 shadow-sm">
                                  <span className="font-mono text-xs">
                                    드래그
                                  </span>
                                </span>
                                <span>이동</span>
                              </div>
                            </div>
                          </div>
                          <div
                            className="flex-1 overflow-auto markdown-zoom-container"
                            style={{
                              height:
                                'calc(100% - 56px)' /* 고정 헤더 높이 (h-14 = 56px) */,
                              cursor: isPanning ? 'grabbing' : 'grab',
                            }}
                            onMouseDown={handleMouseDown}
                          >
                            <MarkdownViewer
                              content={
                                buildApiReadyForTemplate(
                                  conversionResult.markdown,
                                  selectedTemplate || 'transaction-spec'
                                ).templateSanitized
                              }
                              className="w-full h-full"
                              height="100%"
                            />
                          </div>
                        </div>
                      </TabsContent>
                      <TabsContent
                        value="markdown"
                        className="flex-1 px-6 pb-6 mt-4 overflow-hidden"
                      >
                        <div className="h-full border rounded-lg overflow-hidden bg-gray-50">
                          <pre className="h-full p-4 text-sm overflow-auto whitespace-pre-wrap">
                            <code>
                              {
                                buildApiReadyForTemplate(
                                  conversionResult.markdown,
                                  selectedTemplate || 'transaction-spec'
                                ).templateSanitized
                              }
                            </code>
                          </pre>
                        </div>
                      </TabsContent>
                    </Tabs>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                          변환 결과가 여기에 표시됩니다
                        </h3>
                        <p className="text-sm text-gray-600 mb-4">
                          왼쪽에서 문서를 업로드하면 마크다운으로 변환된 결과를
                          실시간으로 확인할 수 있습니다.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-2">
                            주요 기능
                          </h4>
                          <ul className="text-sm text-gray-600 space-y-1">
                            <li>• PDF, Word, PowerPoint, Excel 문서 변환</li>
                            <li>
                              • 이미지 OCR 텍스트 추출 (Tesseract kor+eng)
                            </li>
                            <li>• 마크다운 미리보기 및 원본 코드 보기</li>
                            <li>• 변환된 파일 다운로드 및 클립보드 복사</li>
                            <li>• 문서 메타데이터 정보 표시</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Extracted Context Save Modal */}
      <ExtractedContextModal
        open={modalState.open}
        onOpenChange={(open: boolean) => setModalState(prev => ({ ...prev, open }))}
        initial={modalState.data}
        onSaved={() => {
          toast.success('✅ 컨텍스트가 성공적으로 저장되었습니다!');
        }}
      />

      {/* 변환 완료 통합 작업 모달 (AI/Context/Template 탭) */}
      <ConversionResultModal
        open={conversionModalOpen && !!conversionResult}
        onOpenChange={setConversionModalOpen}
        result={
          conversionResult
            ? {
                title: conversionResult.title,
                markdown: conversionResult.markdown,
                original_filename: conversionResult.original_filename,
                processing_time: conversionResult.processing_time,
              }
            : null
        }
        defaultOptions={{
          analysis: true,
          enhancement: false,
          recommendation: true,
        }}
        onStartAI={opts =>
          handleAiProcessing({
            enable_analysis: opts.enableAnalysis,
            enable_enhancement: opts.enableEnhancement,
            enable_recommendation: opts.enableRecommendation,
          } as any)
        }
        onCreateContext={async ({ name, description, content }) => {
          if (!content) return;
          try {
            const payload = {
              name,
              description,
              context_type: 'document',
              content: {
                content_type: 'markdown',
                raw_content: content,
                text: content,
              },
              is_active: true,
              workspace_id: selectedWorkspace?.id, // 워크스페이스 ID 전달
              metadata: {
                source: 'uploader',
                original_filename: conversionResult?.original_filename,
                title: conversionResult?.title,
              },
            } as any;
            const created = await contextApi.createContext(payload);
            toast.success(`컨텍스트가 생성되었습니다: ${created.name}`);
          } catch (e: any) {
            toast.error(e?.message || '컨텍스트 생성에 실패했습니다');
          }
        }}
        onApplyTemplate={async (templateId: string) => {
          const applied = await handleTemplateApplication(templateId);
          return applied;
        }}
        defaultTemplateId={selectedTemplate}
        onExtractAndSave={handleExtractAndSave}
      />

      {/* 단계별 진행 모달 */}
      <AIProcessingWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        stage={aiProcessingState.stage}
        progress={aiProcessingState.progress}
        message={aiProcessingState.message}
      />

      {/* AI 에이전트 요청 모달 */}
      {conversionResult && (
        <AgentRequestModal
          open={agentModalOpen}
          onOpenChange={setAgentModalOpen}
          filename={conversionResult.original_filename}
          title={conversionResult.title}
          markdown={
            buildApiReadyForTemplate(
              conversionResult.markdown,
              selectedTemplate || 'transaction-spec'
            ).templateSanitized
          }
          onStartProcessing={handleStartAgentProcessing}
          onAddToContext={(content: string) => {
            // 처리된 마크다운을 결과로 설정 (AgentRequestModal에서 ExtractedContextModal 처리)
            const contextName = conversionResult.title + ' (AI 처리 완료)';

            setConversionResult((prev: any) =>
              prev
                ? {
                    ...prev,
                    markdown: content,
                    title: contextName,
                  }
                : null
            );
          }}
        />
      )}
    </div>
  );
}
