import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { toast } from 'react-hot-toast';
import { TemplateRegistry } from '../../utils/templateRegistry';
import {
  Bot,
  Settings,
  BarChart3,
  CheckCircle,
  FileText,
  Zap,
  Clock,
  AlertCircle,
  Loader2,
  Copy,
  Download,
  Layout,
  Search,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { 
  sendToAgent, 
  getProcessingStatus, 
  ProcessingStatusPoller 
} from '../../utils/workflowProcessing';
import { ProcessingStatusResponse, ProcessingStatus } from '../../types/workflowProcessing';
import ExtractedContextModal from '../ExtractedContextModal';

// Types
export interface ProcessingOptions {
  selectedTemplate: string;
  customPrompt?: string;
  enableAIAnalysis: boolean;
  enableContentEnhancement: boolean;
  enableStructureOptimization: boolean;
  enableSummaryGeneration: boolean;
  priority: 'normal' | 'high' | 'urgent';
  outputFormat: 'enhanced_markdown' | 'structured_json' | 'both';
}

interface AgentRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filename?: string;
  title?: string;
  markdown?: string;
  onStartProcessing?: () => void;
  onAddToContext?: (content: string) => void;
}

export function AgentRequestModal({
  open,
  onOpenChange,
  filename = '',
  title = '',
  markdown = '',
  onStartProcessing,
  onAddToContext,
}: AgentRequestModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1); // 최대 도달했던 단계 추적
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatusResponse | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [statusPoller, setStatusPoller] = useState<ProcessingStatusPoller | null>(null);
  const [requestInProgress, setRequestInProgress] = useState(false);
  
  // ExtractedContextModal 상태
  const [contextModalOpen, setContextModalOpen] = useState(false);
  const [contextModalData, setContextModalData] = useState<{
    title: string;
    condensedMarkdown: string;
    originalFilename?: string;
    processingTime?: number;
    extractedDetails?: Record<string, any>;
  } | null>(null);
  
  // 중복 요청 방지를 위한 ref
  const processingRef = useRef<boolean>(false);
  
  // 템플릿 및 옵션 상태
  const [options, setOptions] = useState<ProcessingOptions>({
    selectedTemplate: '',
    customPrompt: '',
    enableAIAnalysis: true,
    enableContentEnhancement: false,
    enableStructureOptimization: true,
    enableSummaryGeneration: true,
    priority: 'normal',
    outputFormat: 'enhanced_markdown',
  });
  
  // UI 상태
  const [templateSectionExpanded, setTemplateSectionExpanded] = useState(true);
  const [advancedSectionExpanded, setAdvancedSectionExpanded] = useState(false);

  // 사용 가능한 템플릿 목록
  const availableTemplates = TemplateRegistry.list().map(template => ({
    id: template.id,
    name: template.name,
    description: template.description,
    tags: template.tags || ['문서', '변환', 'AI'],
    required: template.required || ['마크다운'],
  }));

  // 단계별 정보
  const steps = [
    {
      id: 1,
      title: '템플릿 선택',
      description: '처리할 문서 템플릿을 선택합니다.',
      status: currentStep === 1 ? 'current' : maxReachedStep > 1 ? 'completed' : 'pending',
    },
    {
      id: 2,
      title: '추가 옵션 설정',
      description: '선택된 템플릿에 맞는 상세 옵션을 설정합니다.',
      status: currentStep === 2 ? 'current' : maxReachedStep > 2 ? 'completed' : 'pending',
    },
    {
      id: 3,
      title: '변환 진행 상황',
      description: 'AI가 문서를 템플릿에 맞게 변환하고 있습니다.',
      status: currentStep === 3 ? 'current' : maxReachedStep > 3 ? 'completed' : 'pending',
    },
    {
      id: 4,
      title: '변환 결과',
      description: '템플릿 변환이 완료되었습니다. 결과를 확인하세요.',
      status: currentStep === 4 ? 'current' : maxReachedStep > 4 ? 'completed' : 'pending',
    },
  ];

  // 모달이 닫힐 때 상태 초기화
  useEffect(() => {
    if (!open) {
      setCurrentStep(1);
      setMaxReachedStep(1);
      setProcessingId(null);
      setProcessingStatus(null);
      setIsStarting(false);
      setRequestInProgress(false);
      setContextModalOpen(false);
      setContextModalData(null);
      processingRef.current = false; // ref 초기화
      if (statusPoller) {
        statusPoller.destroy();
        setStatusPoller(null);
      }
    }
  }, [open, statusPoller]);

  // 템플릿 선택 핸들러
  const handleTemplateSelect = (templateId: string) => {
    setOptions(prev => ({ ...prev, selectedTemplate: templateId }));
  };

  // AI 처리 시작
  const handleStartProcessing = async () => {
    const callId = `call-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    console.log(`🚀 handleStartProcessing 호출 시작: ${callId}`);
    
    if (!options.selectedTemplate) {
      console.log(`⚠️ ${callId}: 템플릿 미선택`);
      toast.error('템플릿을 선택해주세요.');
      return;
    }

    // 이미 처리 중이면 중복 실행 방지 (다중 방어)
    if (isStarting || requestInProgress || processingRef.current) {
      console.warn(`🚫 ${callId}: 이미 처리 중입니다. 중복 요청 무시.`, { 
        isStarting, 
        requestInProgress, 
        processingRef: processingRef.current 
      });
      toast.error('이미 처리가 진행 중입니다. 잠시만 기다려주세요.');
      return;
    }

    // 즉시 모든 상태 잠금 (가장 먼저)
    console.log(`🔒 ${callId}: 상태 잠금 시작`);
    processingRef.current = true;
    setIsStarting(true);
    setRequestInProgress(true);

    // 처리 진행 중인 요청이 있는지 추가 체크
    if (processingId && processingStatus?.status === 'processing') {
      console.warn(`🚫 ${callId}: 기존 처리 요청이 아직 진행 중입니다.`);
      toast.error('이전 요청이 아직 처리 중입니다. 완료 후 다시 시도해주세요.');
      // 상태 잠금 해제
      processingRef.current = false;
      setIsStarting(false);
      setRequestInProgress(false);
      return;
    }

    console.log(`🟢 ${callId}: 처리 시작 준비 완료`);
    
    try {
      console.log(`📤 ${callId}: sendToAgent 호출 시작`);
      const response = await sendToAgent({
        filename,
        title,
        markdown,
        timestamp: new Date().toISOString(),
      });

      console.log(`🚀 ${callId}: Processing ID 생성:`, response.processing_id);
      
      // 중복 요청인지 확인
      if (response.is_duplicate) {
        console.log(`🔄 ${callId}: 중복 요청 - 기존 처리 ID 사용: ${response.processing_id}`);
        toast.info('🔄 동일한 요청이 이미 처리 중입니다. 기존 처리 상태를 확인합니다.');
      }
      
      // 1단계: state 업데이트 (미리)
      setProcessingId(response.processing_id);
      
      // 2단계: 폴링 설정 및 콜백 등록
      const poller = new ProcessingStatusPoller(response.processing_id);
      poller.onStatusChange((status) => {
        console.log('🔄 UI 상태 업데이트:', {
          processing_id: response.processing_id,
          status: status.status,
          hasResult: !!status.result_data,
          timestamp: new Date().toLocaleTimeString()
        });
        
        setProcessingStatus(status);
        
        if (status.status === 'completed') {
          // 처리 완료 시 즉시 4단계로 이동
          console.log('✅ 처리 완료 - 4단계로 이동');
          toast.success('🎉 AI 처리가 완료되었습니다! 결과를 확인하세요.');
          
          // 즉시 4단계로 이동 (더 빠른 응답)
          console.log('🎯 4단계 이동 실행');
          setCurrentStep(4);
          setMaxReachedStep(prev => Math.max(prev, 4));
        } else if (status.status === 'failed') {
          console.log('❌ 처리 실패:', status.error_message);
          toast.error(`❌ 처리 중 오류가 발생했습니다: ${status.error_message}`);
        } else if (status.status === 'timeout') {
          console.log('⏰ 처리 타임아웃');
          toast.error('⏰ 처리 시간이 초과되었습니다. 다시 시도해주세요.');
        }
      });
      
      setStatusPoller(poller);
      
      // 3단계: 3단계로 전환 및 폴링 시작 (동시에)
      console.log('🔄 3단계로 전환 및 폴링 시작');
      setCurrentStep(3);
      setMaxReachedStep(prev => Math.max(prev, 3));
      
      // 즉시 폴링 시작 (더 빠른 응답)
      console.log('🔄 폴링 시작');
      poller.start();
      
      if (onStartProcessing) {
        onStartProcessing();
      }
    } catch (error) {
      console.error(`❌ ${callId}: 처리 시작 오류:`, error);
      
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      toast.error(`n8n 연결 실패: ${errorMessage}`);
    } finally {
      // 요청 완료 또는 실패 후 상태 초기화
      console.log(`📜 ${callId}: 상태 초기화`);
      processingRef.current = false; // ref 초기화 (가장 빠른 업데이트)
      setIsStarting(false);
      setRequestInProgress(false);
    }
  };

  // 상태별 아이콘
  const getStatusIcon = (status: ProcessingStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'processing':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed':
      case 'timeout':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  // 상태별 색상
  const getStatusColor = (status: ProcessingStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
      case 'timeout':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // 결과 데이터 가져오기
  const getResultData = () => {
    return processingStatus?.result_data;
  };

  // processed content만 추출
  const getProcessedContent = () => {
    const resultData = getResultData();
    if (!resultData) return '';

    // processed_content가 직접 있는 경우
    if (resultData.processed_content) {
      return resultData.processed_content;
    }

    // body.processed_content가 있는 경우 (n8n 중첩 구조)
    if (resultData.body?.processed_content) {
      return resultData.body.processed_content;
    }

    // content 필드가 있는 경우
    if (resultData.content) {
      return resultData.content;
    }

    // body.content가 있는 경우
    if (resultData.body?.content) {
      return resultData.body.content;
    }

    // 문자열인 경우 그대로 반환
    if (typeof resultData === 'string') {
      return resultData;
    }

    return '';
  };

  // processed content 기반으로 통계 정보 추출
  const extractResultSummary = (): { summary?: string, wordCount?: number, sections?: number } => {
    const processedContent = getProcessedContent();
    
    if (!processedContent) {
      return {
        summary: '처리 결과가 없습니다',
        wordCount: 0,
        sections: 0
      };
    }
    
    const summary = processedContent.length > 100 
      ? processedContent.substring(0, 100) + '...' 
      : processedContent;
    
    const wordCount = processedContent.split(/\s+/).filter(word => word.length > 0).length;
    const sections = (processedContent.match(/^#+\s/gm) || []).length;
    
    return { summary, wordCount, sections };
  };

  // processed content 유효성 검사
  const isValidProcessedContent = (): boolean => {
    const processedContent = getProcessedContent();
    return !!processedContent && processedContent.trim().length > 0;
  };

  // 안전한 문자열 변환
  const safeStringify = (obj: any): string => {
    if (typeof obj === 'string') return obj;
    if (obj === null || obj === undefined) return '';
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  };

  // JSON을 마크다운으로 변환하는 함수
  const convertToMarkdown = (data: any): string => {
    if (typeof data === 'string') {
      // 이미 마크다운이거나 텍스트인 경우
      return data;
    }

    if (!data || typeof data !== 'object') {
      return String(data);
    }

    // JSON 객체를 마크다운으로 변환
    let markdown = '';
    
    try {
      // 객체의 키-값을 마크다운 형태로 변환
      Object.entries(data).forEach(([key, value]) => {
        // 키를 제목으로 변환
        const formattedKey = key
          .replace(/_/g, ' ')
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, str => str.toUpperCase())
          .trim();

        markdown += `## ${formattedKey}\n\n`;

        if (typeof value === 'string') {
          markdown += `${value}\n\n`;
        } else if (Array.isArray(value)) {
          value.forEach(item => {
            if (typeof item === 'string') {
              markdown += `- ${item}\n`;
            } else {
              markdown += `- ${JSON.stringify(item)}\n`;
            }
          });
          markdown += '\n';
        } else if (typeof value === 'object' && value !== null) {
          // 중첩된 객체는 코드 블록으로 표시
          markdown += '```json\n';
          markdown += JSON.stringify(value, null, 2);
          markdown += '\n```\n\n';
        } else {
          markdown += `${value}\n\n`;
        }
      });

      return markdown || '처리 결과가 비어있습니다.';
    } catch (error) {
      // 변환 실패시 원본 JSON 반환
      return '```json\n' + safeStringify(data) + '\n```';
    }
  };

  // 클립보드 복사
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('클립보드에 복사되었습니다!');
  };

  // 결과 다운로드
  const downloadResult = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="!w-[80vw] !h-[80vh] !max-w-none p-0 gap-0 border-0 bg-transparent shadow-none" 
        style={{ width: '80vw', height: '80vh', maxWidth: 'none' }}
      >
        <div className="bg-white rounded-2xl shadow-2xl h-full w-full flex overflow-hidden">
          {/* 왼쪽 사이드바 - 단계별 진행 패널 */}
          <div className="w-80 flex-shrink-0">
            <div className="bg-gradient-to-b from-purple-50 to-blue-50 rounded-l-2xl p-6 h-full border border-purple-100 flex flex-col">
              <DialogHeader className="mb-6">
                <DialogTitle className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-purple-600" />
                  AI 템플릿 변환 요청
                </DialogTitle>
              </DialogHeader>
              
              {/* 단계별 진행 표시 */}
              <div className="space-y-4">
                {steps.map((step, index) => {
                  const Icon = step.id === 1 ? Layout : step.id === 2 ? BarChart3 : CheckCircle;
                  const isCompleted = step.status === 'completed';
                  const isCurrent = step.status === 'current';
                  const isPending = step.status === 'pending';
                  
                  return (
                    <div key={step.id} className="relative">
                      {/* 연결선 */}
                      {index < steps.length - 1 && (
                        <div className={`absolute left-5 top-12 w-0.5 h-8 ${
                          isCompleted ? 'bg-green-400' : 'bg-gray-200'
                        }`} />
                      )}
                      
                      {/* 단계 아이템 */}
                      <div 
                        className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                          isCurrent 
                            ? 'bg-white shadow-md border-2 border-purple-300' 
                            : isCompleted 
                            ? 'bg-green-50 border-2 border-green-200' 
                            : 'bg-white/50 border border-gray-200 hover:bg-white/80'
                        }`}
                        onClick={() => {
                          // 최대 도달한 단계까지만 이동 가능
                          // 이미 진행된 단계들의 정보는 모두 보존
                          if (step.id <= maxReachedStep) {
                            setCurrentStep(step.id);
                          }
                        }}
                      >
                        {/* 아이콘 */}
                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                          isCurrent 
                            ? 'bg-purple-100 text-purple-600' 
                            : isCompleted 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-gray-100 text-gray-400'
                        }`}>
                          {isCompleted ? (
                            <CheckCircle className="h-5 w-5" />
                          ) : (
                            <Icon className="h-5 w-5" />
                          )}
                        </div>
                        
                        {/* 텍스트 */}
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-medium ${
                            isCurrent ? 'text-purple-900' : isCompleted ? 'text-green-900' : 'text-gray-600'
                          }`}>
                            {step.title}
                          </h4>
                          <p className={`text-sm mt-1 ${
                            isCurrent ? 'text-purple-600' : isCompleted ? 'text-green-600' : 'text-gray-500'
                          }`}>
                            {step.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 오른쪽 메인 콘텐츠 */}
          <div className="flex-1 overflow-y-auto">
            {/* 문서 정보 - 상단 고정 */}
            <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-tr-2xl p-6 mb-6 border border-gray-200 sticky top-0 z-10">
              <div className="flex items-start gap-4">
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 text-lg">{title || filename}</h3>
                  <p className="text-gray-600 mt-1">{filename}</p>
                  <div className="flex flex-wrap gap-6 mt-3 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-gray-700">마크다운 길이: {markdown.length.toLocaleString()}자</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">라인 수: {markdown.split('\n').length.toLocaleString()}줄</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <span className="text-gray-700">예상 처리 시간: 2-5분</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 단계별 콘텐츠 */}
            <div className="space-y-6 p-6 pt-0">
              {/* 1단계: 템플릿 선택 */}
              {currentStep === 1 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-gray-200">
                    <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                      <Layout className="h-6 w-6 text-purple-600" />
                      템플릿 및 처리 옵션 설정
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      문서 유형에 맞는 템플릿을 선택하고 세부 옵션을 설정하세요
                    </p>
                  </div>

                  {/* 1. 템플릿 선택 섹션 */}
                  <div className={`border-b transition-colors duration-200 ${
                    options.selectedTemplate && !templateSectionExpanded
                      ? 'border-green-200 bg-gradient-to-r from-green-50 to-emerald-50'
                      : 'border-gray-200'
                  }`}>
                    <button
                      onClick={() => {
                        setTemplateSectionExpanded(!templateSectionExpanded);
                        if (!templateSectionExpanded && advancedSectionExpanded) {
                          setAdvancedSectionExpanded(false);
                        }
                      }}
                      className={`w-full flex items-center justify-between p-6 transition-all duration-200 ${
                        options.selectedTemplate && !templateSectionExpanded
                          ? 'hover:bg-green-100/50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                          options.selectedTemplate 
                            ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md' 
                            : templateSectionExpanded 
                            ? 'bg-purple-100 text-purple-600'
                            : 'bg-gray-100 text-gray-400'
                        }`}>
                          {options.selectedTemplate ? (
                            <CheckCircle className="h-4 w-4" />
                          ) : (
                            <Search className="h-4 w-4" />
                          )}
                        </div>
                        <div className="text-left">
                          <h3 className={`font-semibold transition-colors duration-200 ${
                            options.selectedTemplate && !templateSectionExpanded
                              ? 'text-green-900'
                              : 'text-gray-900'
                          }`}>
                            1. 문서 템플릿 선택
                          </h3>
                          <p className={`text-sm transition-colors duration-200 ${
                            options.selectedTemplate && !templateSectionExpanded
                              ? 'text-green-700'
                              : 'text-gray-600'
                          }`}>
                            {options.selectedTemplate 
                              ? `✅ ${availableTemplates.find(t => t.id === options.selectedTemplate)?.name}` 
                              : "처리할 문서 유형을 선택하세요"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {/* 선택 완료 배지 */}
                        {options.selectedTemplate && !templateSectionExpanded && (
                          <div className="px-2 py-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-medium rounded-full shadow-sm">
                            완료
                          </div>
                        )}
                        <div className={`transition-colors duration-200 ${
                          options.selectedTemplate && !templateSectionExpanded
                            ? 'text-green-500'
                            : 'text-gray-400'
                        }`}>
                          {templateSectionExpanded ? (
                            <ChevronDown className="h-5 w-5" />
                          ) : (
                            <ChevronRight className="h-5 w-5" />
                          )}
                        </div>
                      </div>
                    </button>

                    {/* 템플릿 선택 콘텐츠 */}
                    <div className={`transition-all duration-300 ease-in-out ${
                      templateSectionExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
                    }`}>
                      <div className="px-6 pb-6 space-y-4">
                        {/* 템플릿 선택 그리드 */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                          {availableTemplates.map((template) => {
                            const isSelected = options.selectedTemplate === template.id;
                            return (
                              <div
                                key={template.id}
                                className={`relative p-4 border rounded-xl cursor-pointer transition-all duration-200 hover:shadow-lg transform hover:-translate-y-1 ${
                                  isSelected
                                    ? 'border-purple-400 bg-gradient-to-br from-purple-50 to-blue-50 shadow-lg ring-2 ring-purple-200'
                                    : 'border-gray-200 bg-white hover:border-purple-200 hover:bg-purple-50/30'
                                }`}
                                onClick={() => handleTemplateSelect(template.id)}
                              >
                                <div className="flex items-start gap-3">
                                  {/* 라디오 버튼 스타일 인디케이터 */}
                                  <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center transition-all duration-200 ${
                                    isSelected 
                                      ? 'border-purple-500 bg-purple-500' 
                                      : 'border-gray-300 bg-white group-hover:border-purple-300'
                                  }`}>
                                    {isSelected && (
                                      <div className="w-2 h-2 bg-white rounded-full"></div>
                                    )}
                                  </div>
                                  
                                  <div className="flex-1">
                                    <h4 className={`font-medium transition-colors ${
                                      isSelected ? 'text-purple-900' : 'text-gray-900'
                                    }`}>
                                      {template.name}
                                    </h4>
                                    <p className={`text-sm mt-1 transition-colors ${
                                      isSelected ? 'text-purple-700' : 'text-gray-600'
                                    }`}>
                                      {template.description}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. 고급 옵션 섹션 */}
                  <div className="p-6">
                    <div className="flex flex-col items-center space-y-4">
                      <Button 
                        onClick={() => {
                          if (options.selectedTemplate) {
                            setCurrentStep(2);
                            setMaxReachedStep(prev => Math.max(prev, 2));
                          }
                        }}
                        disabled={!options.selectedTemplate}
                        className="px-8 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        다음 단계: 추가 옵션 설정
                      </Button>
                      
                      {/* 상태 메시지 */}
                      {!options.selectedTemplate ? (
                        <p className="text-sm text-amber-600 text-center">
                          다음 단계로 진행하려면 템플릿을 선택해 주세요.
                        </p>
                      ) : (
                        <div className="text-center">
                          <p className="text-sm text-green-600 font-medium">
                            ✓ {availableTemplates.find(t => t.id === options.selectedTemplate)?.name} 선택됨
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            추가 옵션을 설정해주세요
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 2단계: 추가 옵션 설정 */}
              {currentStep === 2 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-gray-200">
                    <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                      <Settings className="h-6 w-6 text-purple-600" />
                      추가 옵션 설정
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      선택된 템플릿에 맞는 상세 옵션을 설정하여 처리 품질을 향상시키세요
                    </p>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* 선택된 템플릿 표시 */}
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 border border-purple-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <FileText className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-purple-900">
                            {availableTemplates.find(t => t.id === options.selectedTemplate)?.name}
                          </h3>
                          <p className="text-sm text-purple-700">
                            {availableTemplates.find(t => t.id === options.selectedTemplate)?.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 템플릿별 맞춤 옵션 */}
                    {options.selectedTemplate === 'transaction-spec' && (
                      <div className="space-y-4">
                        <h3 className="font-medium text-gray-900">거래 처리 기술서 전용 옵션</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">거래 흐름도 생성</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">오류 코드 자동 분류</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">데이터 모델 검증</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">성능 기준 추출</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {options.selectedTemplate === 'product-requirements-doc' && (
                      <div className="space-y-4">
                        <h3 className="font-medium text-gray-900">PRD 전용 옵션</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">사용자 스토리 구조화</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">우선순위 매트릭스 생성</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">수용 기준 검증</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">로드맵 타임라인 생성</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {options.selectedTemplate === 'technical-requirements-doc' && (
                      <div className="space-y-4">
                        <h3 className="font-medium text-gray-900">TRD 전용 옵션</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">아키텍처 다이어그램 분석</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">기술 스택 호환성 검증</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" defaultChecked />
                            <span className="text-sm">성능 지표 정의</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" />
                            <span className="text-sm">보안 요구사항 추출</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* 공통 처리 옵션 */}
                    <div className="space-y-4">
                      <h3 className="font-medium text-gray-900">공통 처리 옵션</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <label className="flex items-center space-x-2">
                          <input 
                            type="checkbox" 
                            className="rounded" 
                            checked={options.enableContentEnhancement}
                            onChange={(e) => setOptions(prev => ({
                              ...prev, 
                              enableContentEnhancement: e.target.checked
                            }))}
                          />
                          <span className="text-sm">내용 품질 향상</span>
                        </label>
                        <label className="flex items-center space-x-2">
                          <input 
                            type="checkbox" 
                            className="rounded" 
                            checked={options.enableStructureOptimization}
                            onChange={(e) => setOptions(prev => ({
                              ...prev, 
                              enableStructureOptimization: e.target.checked
                            }))}
                          />
                          <span className="text-sm">구조 최적화</span>
                        </label>
                        <label className="flex items-center space-x-2">
                          <input 
                            type="checkbox" 
                            className="rounded" 
                            checked={options.enableSummaryGeneration}
                            onChange={(e) => setOptions(prev => ({
                              ...prev, 
                              enableSummaryGeneration: e.target.checked
                            }))}
                          />
                          <span className="text-sm">요약 생성</span>
                        </label>
                        <label className="flex items-center space-x-2">
                          <input 
                            type="checkbox" 
                            className="rounded" 
                            checked={options.enableAIAnalysis}
                            onChange={(e) => setOptions(prev => ({
                              ...prev, 
                              enableAIAnalysis: e.target.checked
                            }))}
                          />
                          <span className="text-sm">AI 심화 분석</span>
                        </label>
                      </div>
                    </div>

                    {/* 처리 시작 버튼 */}
                    <div className="flex flex-col items-center space-y-4 pt-4 border-t border-gray-200">
                      <Button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleStartProcessing();
                        }}
                        disabled={
                          isStarting || 
                          requestInProgress || 
                          !options.selectedTemplate || 
                          processingRef.current ||
                          (processingId && processingStatus?.status === 'processing')
                        }
                        className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isStarting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            처리 시작 중...
                          </>
                        ) : (
                          <>
                            <Zap className="h-4 w-4 mr-2" />
                            AI 템플릿 변환 시작
                          </>
                        )}
                      </Button>
                      
                      <div className="text-center">
                        <p className="text-sm text-green-600 font-medium">
                          ✓ 모든 설정이 완료되었습니다
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          예상 처리 시간: 2-5분
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3단계: 진행 상황 */}
              {currentStep === 3 && (
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                    변환 진행 상황
                  </h2>

                  {processingStatus ? (
                    <div className="space-y-6">
                      {/* 현재 상태 */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(processingStatus.status)}
                          <div>
                            <div className="font-medium">현재 상태</div>
                            <div className="text-sm text-gray-600">
                              {new Date(processingStatus.created_at).toLocaleString()}부터 처리 중
                            </div>
                          </div>
                        </div>
                        <Badge className={getStatusColor(processingStatus.status)}>
                          {processingStatus.status}
                        </Badge>
                      </div>

                      {/* 단계별 진행 상황 */}
                      <div className="space-y-4">
                        {/* 현재 단계 표시 */}
                        <div className="space-y-3">
                          {processingStatus.status === 'pending' && (
                            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                              <Clock className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                              <h3 className="font-medium text-yellow-900">초기화 중</h3>
                              <p className="text-sm text-yellow-700">n8n 워크플로우 연결을 준비하고 있습니다</p>
                            </div>
                          )}
                          
                          {processingStatus.status === 'processing' && (
                            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                              <Loader2 className="h-8 w-8 text-blue-600 mx-auto mb-2 animate-spin" />
                              <h3 className="font-medium text-blue-900">템플릿 변환 중</h3>
                              <p className="text-sm text-blue-700">AI가 문서를 선택된 템플릿에 맞게 변환하고 있습니다</p>
                            </div>
                          )}
                          
                          {processingStatus.status === 'completed' && (
                            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                              <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                              <h3 className="font-medium text-green-900">최종 작업 중</h3>
                              <p className="text-sm text-green-700">템플릿 변환이 완료되어 결과를 준비하고 있습니다</p>
                            </div>
                          )}
                        </div>

                        {/* 처리 단계별 체크리스트 */}
                        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg p-4 space-y-3">
                          <h4 className="font-medium text-gray-900 flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            처리 단계
                          </h4>
                          <div className="space-y-2">
                            <div className={`flex items-center gap-2 text-sm ${
                              processingStatus.status !== 'pending' ? 'text-green-600' : 'text-gray-500'
                            }`}>
                              {processingStatus.status !== 'pending' ? (
                                <CheckCircle className="h-4 w-4" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                              <span>1. 초기화 및 연결 설정</span>
                            </div>
                            <div className={`flex items-center gap-2 text-sm ${
                              processingStatus.status === 'processing' || processingStatus.status === 'completed' 
                                ? 'text-blue-600' 
                                : 'text-gray-400'
                            }`}>
                              {processingStatus.status === 'completed' ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : processingStatus.status === 'processing' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                              <span>2. 템플릿 분석 및 변환</span>
                            </div>
                            <div className={`flex items-center gap-2 text-sm ${
                              processingStatus.status === 'completed' ? 'text-green-600' : 'text-gray-400'
                            }`}>
                              {processingStatus.status === 'completed' ? (
                                <CheckCircle className="h-4 w-4" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                              <span>3. 최종 변환 결과 생성</span>
                            </div>
                          </div>
                        </div>


                      </div>

                      {/* 에러 표시 */}
                      {processingStatus.error_message && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                            <div>
                              <h4 className="font-medium text-red-900">처리 중 오류 발생</h4>
                              <p className="text-sm text-red-700 mt-1">{processingStatus.error_message}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 완료시 결과 확인 버튼 */}
                      {processingStatus.status === 'completed' && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 border border-green-200 mt-6">
                          <div className="text-center space-y-4">
                            <div className="flex items-center justify-center gap-2">
                              <CheckCircle className="h-6 w-6 text-green-600" />
                              <h3 className="text-lg font-semibold text-green-800">템플릿 변환이 완료되었습니다!</h3>
                            </div>
                            <p className="text-green-700 text-sm">
                              AI가 문서를 선택된 템플릿 형식으로 성공적으로 변환했습니다. 결과를 확인해보세요.
                            </p>
                            {/* 4단계로 이동하는 버튼 추가 */}
                            <Button
                              onClick={() => {
                                setCurrentStep(4);
                                setMaxReachedStep(prev => Math.max(prev, 4));
                              }}
                              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              변환 결과 확인
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
                      <p className="text-gray-600">처리 상태를 불러오는 중...</p>
                    </div>
                  )}
                </div>
              )}

              {/* 4단계: 처리 결과 */}
              {currentStep === 4 && (
                <div className="flex flex-col h-full">
                  {/* 헤더 */}
                  <div className="bg-white rounded-t-xl p-6 border border-b-0 border-gray-200 shadow-sm">
                    <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                      <CheckCircle className="h-6 w-6 text-green-600" />
                      변환 결과
                    </h2>
                  </div>

                  {(() => {
                    if (!isValidProcessedContent()) {
                      return (
                        <div className="flex-1 bg-white rounded-b-xl border border-t-0 border-gray-200 shadow-sm">
                          <div className="text-center py-12">
                            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600 text-lg mb-2">변환 결과 대기 중</p>
                            <p className="text-sm text-gray-500">AI 템플릿 변환이 완료되면 결과가 여기에 표시됩니다.</p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <>
                        {/* 메인 컨텐츠 영역 - 스크롤 가능 */}
                        <div className="flex-1 bg-white border-l border-r border-gray-200 shadow-sm overflow-hidden">
                          <div className="h-full flex flex-col p-6">
                            {/* 처리 완료 배너 */}
                            <div className="bg-gradient-to-r from-green-50 via-emerald-50 to-green-50 p-6 rounded-xl border border-green-200 shadow-sm mb-6">
                              <div className="flex items-center justify-center gap-3 mb-3">
                                <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full shadow-lg">
                                  <CheckCircle className="h-6 w-6 text-white" />
                                </div>
                                <div className="text-center">
                                  <h3 className="text-xl font-bold text-green-800">🎉 변환 완료!</h3>
                                  <p className="text-green-700 text-sm">AI가 문서를 템플릿 형식으로 성공적으로 변환했습니다</p>
                                </div>
                              </div>
                              
                              {/* 처리 통계 - 개선된 정보 */}
                              {processingStatus && (() => {
                                const resultSummary = extractResultSummary();
                                return (
                                  <div className="grid grid-cols-3 gap-3 mt-4">
                                    <div className="text-center p-3 bg-white/60 rounded-lg">
                                      <div className="text-sm text-green-600 font-medium">선택된 템플릿</div>
                                      <div className="text-xs text-green-800 mt-1 font-medium">
                                        {availableTemplates.find(t => t.id === options.selectedTemplate)?.name || '알 수 없음'}
                                      </div>
                                    </div>
                                    <div className="text-center p-3 bg-white/60 rounded-lg">
                                      <div className="text-sm text-green-600 font-medium">변환된 내용</div>
                                      <div className="text-xs text-green-800 mt-1">
                                        {resultSummary.sections ? `${resultSummary.sections}개 섹션` : '변환된 콘텐츠'}
                                      </div>
                                    </div>
                                    <div className="text-center p-3 bg-white/60 rounded-lg">
                                      <div className="text-sm text-green-600 font-medium">데이터 크기</div>
                                      <div className="text-xs text-green-800 mt-1">
                                        {resultSummary.wordCount ? `약 ${resultSummary.wordCount}단어` : '변환 완료'}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>

                            {/* 상단 액션 버튼들 */}
                            <div className="flex justify-end gap-2 mb-4">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyToClipboard(getProcessedContent())}
                                className="border-blue-200 text-blue-700 hover:bg-blue-50"
                              >
                                <Copy className="h-4 w-4 mr-2" />
                                복사
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadResult(
                                  getProcessedContent(),
                                  `${filename}_ai_result_${Date.now()}.md`
                                )}
                                className="border-purple-200 text-purple-700 hover:bg-purple-50"
                              >
                                <Download className="h-4 w-4 mr-2" />
                                저장
                              </Button>
                              {onAddToContext && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const processedContent = getProcessedContent();
                                    const contextName = title + ' (AI 템플릿 변환 완료)';
                                    const contextDescription = `${filename} 파일의 AI 템플릿 변환 결과`;
                                    
                                    // ExtractedContextModal 데이터 설정
                                    setContextModalData({
                                      title: contextName,
                                      condensedMarkdown: processedContent,
                                      originalFilename: filename,
                                      extractedDetails: {
                                        source: 'ai_template_conversion',
                                        processing_timestamp: new Date().toISOString(),
                                      },
                                    });
                                    
                                    // ExtractedContextModal 열기
                                    setContextModalOpen(true);
                                  }}
                                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-medium"
                                >
                                  <FileText className="h-4 w-4 mr-2" />
                                  스마트 저장 (컨텍스트 생성)
                                </Button>
                              )}
                            </div>

                            {/* 마크다운 결과 콘텐츠 - 스크롤 가능 */}
                            <div className="flex-1 bg-gradient-to-br from-gray-50 to-slate-50 rounded-lg border border-gray-200 overflow-hidden min-h-0">
                              <div className="h-full overflow-y-auto">
                                <div className="prose prose-sm max-w-none p-6">
                                  <div className="whitespace-pre-wrap leading-relaxed text-gray-800 select-all">
                                    {getProcessedContent().split('\n').map((line, index) => {
                                      // 마크다운 형식을 HTML로 간단 변환
                                      if (line.startsWith('## ')) {
                                        return (
                                          <h2 key={index} className="text-lg font-semibold text-gray-900 mt-6 mb-3 border-b border-gray-200 pb-2">
                                            {line.substring(3)}
                                          </h2>
                                        );
                                      }
                                      if (line.startsWith('# ')) {
                                        return (
                                          <h1 key={index} className="text-xl font-bold text-gray-900 mt-8 mb-4">
                                            {line.substring(2)}
                                          </h1>
                                        );
                                      }
                                      if (line.startsWith('- ')) {
                                        return (
                                          <div key={index} className="ml-4 mb-1 text-gray-700">
                                            • {line.substring(2)}
                                          </div>
                                        );
                                      }
                                      if (line.startsWith('```')) {
                                        return (
                                          <div key={index} className="bg-gray-800 text-green-400 p-3 rounded mt-2 font-mono text-sm">
                                            <div className="text-gray-400 mb-1">{line.substring(3) || '코드 블록:'}</div>
                                          </div>
                                        );
                                      }
                                      if (line.trim() === '') {
                                        return <br key={index} />;
                                      }
                                      // 일반 텍스트
                                      return (
                                        <p key={index} className="mb-2 text-gray-700 leading-relaxed">
                                          {line}
                                        </p>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 하단 고정 버튼 영역 */}
                        <div className="bg-white rounded-b-xl border border-t-0 border-gray-200 shadow-sm p-6">
                          <div className="flex justify-center gap-3">
                            <Button
                              onClick={() => {
                                // 새로운 처리 시작
                                setCurrentStep(1);
                                setMaxReachedStep(1);
                                setProcessingId(null);
                                setProcessingStatus(null);
                                if (statusPoller) {
                                  statusPoller.destroy();
                                  setStatusPoller(null);
                                }
                              }}
                              variant="outline"
                              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            >
                              <Zap className="h-4 w-4 mr-2" />
                              다른 옵션으로 재처리
                            </Button>
                            <Button
                              onClick={() => onOpenChange(false)}
                              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                            >
                              완료
                            </Button>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
      
      {/* ExtractedContextModal - 내장형 */}
      {contextModalData && (
        <ExtractedContextModal
          open={contextModalOpen}
          onOpenChange={setContextModalOpen}
          initial={contextModalData}
          onSaved={(savedContext) => {
            // 컨텍스트 저장 완료 후
            toast.success('✅ 컨텍스트가 성공적으로 저장되었습니다!');
            
            // ExtractedContextModal 닫기
            setContextModalOpen(false);
            setContextModalData(null);
            
            // DocumentManagementPage의 onAddToContext 콜백 호출 (선택사항)
            if (onAddToContext && contextModalData.condensedMarkdown) {
              onAddToContext(contextModalData.condensedMarkdown);
            }
          }}
        />
      )}
    </Dialog>
  );
}

export default AgentRequestModal;