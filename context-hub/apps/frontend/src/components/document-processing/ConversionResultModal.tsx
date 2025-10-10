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
import { TemplateRegistry } from '../../utils/templateRegistry';
import { buildApiReadyForTemplate } from '../../utils/templatePreprocessors';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Label } from '../ui/label';
import ExtractedContextModal from '../ExtractedContextModal';
import { Switch as Toggle } from '../ui/switch';
import { sanitizeMarkdownClient } from '../../utils/markdownSanitizer';

export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: {
    title: string;
    markdown: string;
    original_filename?: string;
    processing_time?: number;
  } | null;
  defaultOptions?: {
    analysis?: boolean;
    enhancement?: boolean;
    recommendation?: boolean;
  };
  onStartAI: (options: {
    enableAnalysis: boolean;
    enableEnhancement: boolean;
    enableRecommendation: boolean;
  }) => void;
  onCreateContext?: (context: {
    name: string;
    description?: string;
    content: string;
  }) => void;
  onApplyTemplate?: (templateId: string) => Promise<string>;
  defaultTemplateId?: string | null;
  onExtractAndSave?: () => void;
};

export function ConversionResultModal({
  open,
  onOpenChange,
  result,
  defaultOptions,
  onStartAI,
  onCreateContext,
  onApplyTemplate,
  defaultTemplateId,
  onExtractAndSave,
}: Props) {
  const [activeTab, setActiveTab] = useState<'ai' | 'context' | 'template'>(
    'ai'
  );
  const [enableAnalysis, setEnableAnalysis] = useState<boolean>(
    defaultOptions?.analysis ?? true
  );
  const [openEditor, setOpenEditor] = useState(false);
  const [autoSanitize, setAutoSanitize] = useState(true);
  const [enableEnhancement, setEnableEnhancement] = useState<boolean>(
    defaultOptions?.enhancement ?? false
  );
  const [enableRecommendation, setEnableRecommendation] = useState<boolean>(
    defaultOptions?.recommendation ?? true
  );
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(
    defaultTemplateId ?? null
  );
  const [templatePreview, setTemplatePreview] = useState<string | null>(null);
  const [templateIssues, setTemplateIssues] = useState<string[]>([]);
  const [debugPayload, setDebugPayload] = useState<any | null>(null);
  const [applying, setApplying] = useState(false);

  if (!result) return null;

  const handleStart = () => {
    onStartAI({
      enableAnalysis,
      enableEnhancement,
      enableRecommendation,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <Tabs
          defaultValue="ai"
          className="space-y-4"
          onValueChange={v => setActiveTab(v as any)}
        >
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="ai">AI 기능</TabsTrigger>
            <TabsTrigger value="context">컨텍스트로 추가</TabsTrigger>
            <TabsTrigger value="template">템플릿 변환</TabsTrigger>
          </TabsList>

          <DialogHeader>
            <DialogTitle>변환 완료</DialogTitle>
            <DialogDescription>
              기본 마크다운 변환이 완료되었습니다. 원하는 작업을 선택해 주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border p-3 bg-gray-50">
            <div className="text-sm text-gray-600">
              <div className="font-medium text-gray-900">{result.title}</div>
              <div className="mt-1 flex gap-4 text-xs text-gray-500">
                {result.original_filename && (
                  <span>파일명: {result.original_filename}</span>
                )}
                {typeof result.processing_time === 'number' && (
                  <span>변환 시간: {result.processing_time.toFixed(2)}초</span>
                )}
              </div>
            </div>
          </div>

          {/* 기본 기능(복사/다운로드)은 변환 완료 패널에서 제공하므로 모달에서는 제외 */}

          <TabsContent value="ai" className="space-y-3">
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium text-gray-900">
                  문서 분석
                </div>
                <div className="text-xs text-gray-600">
                  문서 구조/타입/품질을 분석합니다.
                </div>
              </div>
              <Switch
                checked={enableAnalysis}
                onCheckedChange={setEnableAnalysis}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium text-gray-900">
                  품질 향상
                </div>
                <div className="text-xs text-gray-600">
                  마크다운을 정리하고 가독성을 개선합니다.
                </div>
              </div>
              <Switch
                checked={enableEnhancement}
                onCheckedChange={setEnableEnhancement}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium text-gray-900">
                  템플릿 추천
                </div>
                <div className="text-xs text-gray-600">
                  문서에 적합한 템플릿을 추천합니다.
                </div>
              </div>
              <Switch
                checked={enableRecommendation}
                onCheckedChange={setEnableRecommendation}
              />
            </div>
          </TabsContent>

          <TabsContent value="context">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="ctx-name" className="text-xs">
                    이름
                  </Label>
                  <input
                    id="ctx-name"
                    className="w-full border rounded px-2 py-1 text-sm"
                    defaultValue={result.title}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ctx-desc" className="text-xs">
                    설명(선택)
                  </Label>
                  <input
                    id="ctx-desc"
                    className="w-full border rounded px-2 py-1 text-sm"
                    placeholder="간단한 설명"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-600">
                현재 파일의 마크다운 본문이 컨텍스트 내용으로 저장됩니다.
              </div>
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    자동 정제
                  </div>
                  <div className="text-xs text-gray-600">
                    저장 전에 NaN/null 등 불필요한 데이터를 제거합니다. 원본
                    미리보기는 변경되지 않습니다.
                  </div>
                </div>
                <Toggle
                  checked={autoSanitize}
                  onCheckedChange={setAutoSanitize}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpenEditor(true)}>
                  내용 편집 열기
                </Button>
                {onExtractAndSave && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false);
                      onExtractAndSave();
                    }}
                  >
                    AI 의미 추출 편집 열기
                  </Button>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="template" className="space-y-3">
            <div className="rounded-md border p-3 space-y-3">
              <div className="text-sm font-medium text-gray-900">
                템플릿 선택
              </div>
              <TemplateSelect
                value={selectedTemplate}
                onChange={setSelectedTemplate as any}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (!selectedTemplate) return;
                    const apiReady = buildApiReadyForTemplate(
                      result.markdown,
                      selectedTemplate
                    );
                    setDebugPayload(apiReady);
                    const res = TemplateRegistry.apply(
                      selectedTemplate,
                      apiReady.templateSanitized
                    );
                    setTemplatePreview(res.markdown);
                    setTemplateIssues(res.issues);
                  }}
                  disabled={!selectedTemplate}
                >
                  미리보기 생성
                </Button>
                <Button
                  onClick={async () => {
                    if (!selectedTemplate || !onApplyTemplate || applying)
                      return;
                    setApplying(true);
                    try {
                      setTemplateIssues([]);
                      const apiReady = buildApiReadyForTemplate(
                        result.markdown,
                        selectedTemplate
                      );
                      setDebugPayload(apiReady);
                      const applied: any = await (onApplyTemplate as any)(
                        selectedTemplate
                      );
                      console.log(
                        '[Template Applied Result] size:',
                        applied?.length
                      );
                      if (applied) setTemplatePreview(applied);
                    } finally {
                      setApplying(false);
                    }
                  }}
                  disabled={!selectedTemplate || applying}
                >
                  {applying ? '적용 중...' : '템플릿 적용'}
                </Button>
              </div>
              {templateIssues.length > 0 && (
                <div className="text-xs text-amber-600">
                  {templateIssues.map((i, idx) => (
                    <div key={idx}>• {i}</div>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-md border overflow-hidden">
              <div className="px-3 py-2 text-xs text-gray-600 border-b bg-gray-50">
                결과값 (템플릿 적용 후)
              </div>
              <div className="h-56 overflow-auto p-3 text-sm whitespace-pre-wrap">
                {templatePreview ?? result.markdown}
              </div>
            </div>
            {debugPayload && (
              <div className="rounded-md border overflow-hidden">
                <div className="px-3 py-2 text-xs text-gray-600 border-b bg-gray-50">
                  보내기 전 값 / 결과값
                </div>
                <div className="grid grid-cols-2 gap-0 text-xs">
                  <div className="p-3 border-r">
                    <div className="font-medium mb-1">
                      보내기 전 값 (전처리된)
                    </div>
                    <div className="h-40 overflow-auto whitespace-pre-wrap">
                      {debugPayload.templateSanitized}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="font-medium mb-1">결과값 (applied)</div>
                    <div className="h-64 overflow-auto whitespace-pre-wrap">
                      {templatePreview ?? result.markdown}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          {activeTab === 'ai' && (
            <Button onClick={handleStart}>AI 처리 시작</Button>
          )}
          {activeTab === 'context' && (
            <Button
              onClick={() => {
                const name =
                  (
                    document.getElementById('ctx-name') as HTMLInputElement
                  )?.value?.trim() || result.title;
                const description = (
                  document.getElementById('ctx-desc') as HTMLInputElement
                )?.value?.trim();
                onOpenChange(false);
                const content = autoSanitize
                  ? sanitizeMarkdownClient(result.markdown)
                  : result.markdown;
                onCreateContext?.({ name, description, content });
              }}
            >
              컨텍스트로 바로 추가하기
            </Button>
          )}
          {activeTab === 'template' && (
            <Button
              onClick={async () => {
                if (!selectedTemplate || !onApplyTemplate) return;
                await onApplyTemplate(selectedTemplate);
                onOpenChange(false);
              }}
              disabled={!selectedTemplate}
            >
              템플릿 적용
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
      <ExtractedContextModal
        open={openEditor}
        onOpenChange={setOpenEditor}
        initial={{
          title:
            (
              document.getElementById('ctx-name') as HTMLInputElement
            )?.value?.trim() || result.title,
          condensedMarkdown: result.markdown,
          originalFilename: result.original_filename,
          processingTime: result.processing_time,
          extractedDetails: {
            initialDescription:
              (
                document.getElementById('ctx-desc') as HTMLInputElement
              )?.value?.trim() || '',
          },
        }}
      />
    </Dialog>
  );
}

export default ConversionResultModal;
