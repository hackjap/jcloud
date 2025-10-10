/**
 * 단계별 진행 상태 표시 컴포넌트
 */

import React from 'react';
import { Upload, Cog, CheckCircle, Clock } from 'lucide-react';
import { cn } from './utils';

type Stage = 'uploading' | 'processing' | 'completing' | 'completed';

interface StageIndicatorProps {
  currentStage: Stage;
  className?: string;
}

const stages = [
  {
    key: 'uploading' as const,
    label: '업로드 중',
    icon: Upload,
    description: '파일을 서버로 전송하고 있습니다',
  },
  {
    key: 'processing' as const,
    label: '변환 중',
    icon: Cog,
    description: '문서를 마크다운으로 변환하고 있습니다',
  },
  {
    key: 'completing' as const,
    label: '완료 중',
    icon: Clock,
    description: '변환 결과를 준비하고 있습니다',
  },
  {
    key: 'completed' as const,
    label: '완료',
    icon: CheckCircle,
    description: '변환이 성공적으로 완료되었습니다',
  },
];

export const StageIndicator: React.FC<StageIndicatorProps> = ({
  currentStage,
  className,
}) => {
  const currentStageIndex = stages.findIndex(
    stage => stage.key === currentStage
  );
  const currentStageInfo = stages[currentStageIndex];

  return (
    <div className={cn('space-y-4', className)}>
      {/* 현재 단계 표시 */}
      <div className="flex items-center justify-center space-x-3">
        <div
          className={cn(
            'flex items-center justify-center w-8 h-8 rounded-full transition-colors',
            currentStage === 'completed'
              ? 'bg-green-100 text-green-600'
              : 'bg-blue-100 text-blue-600'
          )}
        >
          <currentStageInfo.icon className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-medium text-gray-900">
            {currentStageInfo.label}
          </h3>
          <p className="text-sm text-gray-600">
            {currentStageInfo.description}
          </p>
        </div>
      </div>

      {/* 진행 상태 바 */}
      <div className="flex items-center space-x-2">
        {stages.map((stage, index) => (
          <React.Fragment key={stage.key}>
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                index <= currentStageIndex
                  ? index === currentStageIndex
                    ? currentStage === 'completed'
                      ? 'bg-green-500 text-white'
                      : 'bg-blue-500 text-white'
                    : 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-400'
              )}
            >
              <stage.icon className="w-4 h-4" />
            </div>

            {index < stages.length - 1 && (
              <div
                className={cn(
                  'flex-1 h-1 rounded-full transition-colors',
                  index < currentStageIndex
                    ? 'bg-green-500'
                    : index === currentStageIndex &&
                        currentStage !== 'uploading'
                      ? 'bg-blue-500'
                      : 'bg-gray-200'
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
