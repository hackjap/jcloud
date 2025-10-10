import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stage: string;
  progress: number;
  message: string;
  onCancel?: () => void;
};

export function AIProcessingWizard({
  open,
  onOpenChange,
  stage,
  progress,
  message,
  onCancel,
}: Props) {
  const stageLabel: Record<string, string> = {
    analyzing: '문서 분석 중',
    enhancing: '품질 향상 중',
    recommending: '템플릿 추천 중',
    completed: '완료',
    error: '오류',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>AI 처리 진행</DialogTitle>
          <DialogDescription>
            단계별로 처리 상황을 안내합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            현재 단계: {stageLabel[stage] || stage}
          </div>
          <Progress value={progress} />
          <div className="text-sm text-gray-600">{message}</div>
        </div>

        <DialogFooter>
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              취소
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AIProcessingWizard;

