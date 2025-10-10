/**
 * AI 처리 진행 상태 표시 컴포넌트
 */

// React import removed - not needed for JSX
import { Card, CardContent } from '../ui/card';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import {
  Bot,
  FileText,
  Sparkles,
  Zap,
  CheckCircle,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import { AIProcessingStage } from '../../types/aiProcessing';
import { formatProcessingTime } from '../../utils/aiProcessing';

interface ProcessingProgressProps {
  stage: AIProcessingStage;
  progress: number;
  message: string;
  startTime?: number;
  estimatedTimeRemaining?: number;
  enabledStages?: {
    analysis: boolean;
    enhancement: boolean;
    recommendation: boolean;
  };
  className?: string;
}

export function ProcessingProgress({
  stage,
  progress,
  message,
  startTime,
  estimatedTimeRemaining,
  enabledStages = { analysis: true, enhancement: false, recommendation: true },
  className = '',
}: ProcessingProgressProps) {
  const elapsedTime = startTime ? (Date.now() - startTime) / 1000 : 0;

  // 단계별 정보 정의
  const stageInfo = {
    idle: {
      icon: Bot,
      label: '대기 중',
      color: 'text-gray-500',
      bgColor: 'bg-gray-100',
      description: 'AI 처리를 시작할 준비가 되었습니다.',
    },
    analyzing: {
      icon: FileText,
      label: '문서 분석',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      description: '문서 구조와 내용을 분석하고 있습니다.',
    },
    enhancing: {
      icon: Sparkles,
      label: '품질 향상',
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      description: '마크다운 품질을 향상시키고 있습니다.',
    },
    recommending: {
      icon: Zap,
      label: '템플릿 추천',
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      description: '적합한 템플릿을 추천하고 있습니다.',
    },
    applying: {
      icon: CheckCircle,
      label: '템플릿 적용',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      description: '선택한 템플릿을 적용하고 있습니다.',
    },
    completed: {
      icon: CheckCircle,
      label: '완료',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      description: 'AI 처리가 성공적으로 완료되었습니다.',
    },
    error: {
      icon: AlertCircle,
      label: '오류',
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      description: '처리 중 오류가 발생했습니다.',
    },
  };

  const currentStageInfo = stageInfo[stage];
  const IconComponent = currentStageInfo.icon;

  // 활성화된 단계들만 필터링
  const activeStages: string[] = [];
  if (enabledStages.analysis) activeStages.push('analyzing');
  if (enabledStages.enhancement) activeStages.push('enhancing');
  if (enabledStages.recommendation) activeStages.push('recommending');

  // 각 단계별 진행률 계산
  const getStageProgress = (stageName: string): number => {
    const currentStageIndex = activeStages.indexOf(stage);
    const stageIndex = activeStages.indexOf(stageName);
    
    if (stage === 'completed') return 100;
    if (stage === 'error') return stageIndex <= currentStageIndex ? 100 : 0;
    
    if (stageIndex < currentStageIndex) return 100;
    if (stageIndex === currentStageIndex) return progress;
    return 0;
  };

  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <div className="space-y-6">
          {/* 현재 단계 헤더 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-3 rounded-full ${currentStageInfo.bgColor}`}>
                {stage === 'analyzing' || stage === 'enhancing' || stage === 'recommending' || stage === 'applying' ? (
                  <Loader2 className={`h-6 w-6 ${currentStageInfo.color} animate-spin`} />
                ) : (
                  <IconComponent className={`h-6 w-6 ${currentStageInfo.color}`} />
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{currentStageInfo.label}</h3>
                <p className="text-sm text-gray-600">{message}</p>
              </div>
            </div>
            <Badge
              variant={stage === 'completed' ? 'default' : stage === 'error' ? 'destructive' : 'secondary'}
              className={
                stage === 'completed'
                  ? 'bg-green-100 text-green-700'
                  : stage === 'error'
                  ? ''
                  : 'bg-blue-100 text-blue-700'
              }
            >
              {stage === 'completed' ? '완료' : stage === 'error' ? '오류' : '진행 중'}
            </Badge>
          </div>

          {/* 단계별 진행 상황 - 개선된 버전 */}
          {activeStages.length > 0 && (
            <div className="space-y-4">
              <h4 className="text-base font-medium text-gray-800">처리 단계</h4>
              <div className="space-y-3">
                {activeStages.map((stageName, index) => {
                  const stageConfig = stageInfo[stageName as AIProcessingStage];
                  const StageIcon = stageConfig.icon;
                  const stageProgress = getStageProgress(stageName);
                  
                  let status: 'pending' | 'active' | 'completed' | 'error' = 'pending';
                  
                  if (stage === 'error') {
                    status = activeStages.indexOf(stage) >= index ? 'error' : 'pending';
                  } else if (stage === 'completed') {
                    status = 'completed';
                  } else if (stage === stageName) {
                    status = 'active';
                  } else if (activeStages.indexOf(stage) > activeStages.indexOf(stageName)) {
                    status = 'completed';
                  }

                  return (
                    <div 
                      key={stageName} 
                      className={`rounded-xl border-2 p-4 transition-all duration-300 ${
                        status === 'active' 
                          ? `border-blue-300 bg-blue-50` 
                          : status === 'completed' 
                          ? 'border-green-300 bg-green-50' 
                          : status === 'error'
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      {/* 단계 헤더 */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-full ${
                            status === 'active' ? 'bg-blue-100' :
                            status === 'completed' ? 'bg-green-100' : 
                            status === 'error' ? 'bg-red-100' : 'bg-gray-100'
                          }`}>
                            {status === 'completed' ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : status === 'active' ? (
                              <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                            ) : status === 'error' ? (
                              <AlertCircle className="h-5 w-5 text-red-600" />
                            ) : (
                              <StageIcon className="h-5 w-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <h5 className={`font-medium ${
                              status === 'completed'
                                ? 'text-green-700'
                                : status === 'active'
                                ? 'text-blue-700'
                                : status === 'error'
                                ? 'text-red-700'
                                : 'text-gray-500'
                            }`}>
                              {stageConfig.label}
                            </h5>
                            <p className={`text-sm ${
                              status === 'completed'
                                ? 'text-green-600'
                                : status === 'active'
                                ? 'text-blue-600'
                                : status === 'error'
                                ? 'text-red-600'
                                : 'text-gray-500'
                            }`}>
                              {status === 'active' && stage === stageName ? message : stageConfig.description}
                            </p>
                          </div>
                        </div>
                        <div className={`text-sm font-medium ${
                          status === 'completed'
                            ? 'text-green-700'
                            : status === 'active'
                            ? 'text-blue-700'
                            : status === 'error'
                            ? 'text-red-700'
                            : 'text-gray-500'
                        }`}>
                          {Math.round(stageProgress)}%
                        </div>
                      </div>

                      {/* 단계별 진행률 바 */}
                      <div className="space-y-1">
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                          <div 
                            className={`h-2.5 rounded-full transition-all duration-500 ${
                              status === 'completed' 
                                ? 'bg-green-500' 
                                : status === 'active'
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                                : status === 'error'
                                ? 'bg-red-500'
                                : 'bg-gray-300'
                            }`}
                            style={{ width: `${stageProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 시간 정보 */}
          {(elapsedTime > 0 || estimatedTimeRemaining) && (
            <div className="flex items-center justify-between text-sm text-gray-500 pt-4 border-t border-gray-100">
              {elapsedTime > 0 && (
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>경과: {formatProcessingTime(elapsedTime)}</span>
                </div>
              )}
              {estimatedTimeRemaining && estimatedTimeRemaining > 0 && stage !== 'completed' && stage !== 'error' && (
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>예상 남은 시간: {formatProcessingTime(estimatedTimeRemaining)}</span>
                </div>
              )}
            </div>
          )}

          {/* 상세 설명 */}
          <div className="text-sm text-gray-600 bg-gray-50 p-4 rounded-lg border">
            {currentStageInfo.description}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ProcessingProgress;