import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import TemplateSelect from '../TemplateSelect';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (templateId: string) => Promise<void> | void;
  defaultTemplateId?: string | null;
};

export default function TemplateApplyModal({
  open,
  onOpenChange,
  onApply,
  defaultTemplateId = null,
}: Props) {
  const [selected, setSelected] = useState<string | null>(defaultTemplateId);
  const [submitting, setSubmitting] = useState(false);

  const handleApply = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await onApply(selected);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>템플릿 적용</DialogTitle>
          <DialogDescription>적용할 템플릿을 선택해 주세요.</DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <TemplateSelect value={selected} onChange={setSelected} />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            취소
          </Button>
          <Button onClick={handleApply} disabled={!selected || submitting}>
            적용
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

