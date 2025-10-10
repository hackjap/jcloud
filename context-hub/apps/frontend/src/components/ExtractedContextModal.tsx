import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { FileText, Save, X, FolderOpen, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { contextApi } from '../lib/api';
import { config } from '../lib/config';
import { useWorkspaceState } from '../lib/workspaceContext';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: {
    title: string;
    condensedMarkdown: string;
    originalFilename?: string;
    processingTime?: number;
    extractedDetails?: Record<string, any>;
  } | null;
  onSaved?: (result: { contextId: string; projectId?: string }) => void;
};

export default function ExtractedContextModal({
  open,
  onOpenChange,
  initial,
  onSaved,
}: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [markdown, setMarkdown] = useState('');
  
  // 프로젝트 및 버전 관련 상태
  const [projects, setProjects] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('none');
  const [version, setVersion] = useState('v1.0.0');
  const [loadingProjects, setLoadingProjects] = useState(false);
  const { selectedWorkspace } = useWorkspaceState();

  useEffect(() => {
    if (initial) {
      setName(initial.title || 'AI 처리 결과');
      setDescription(initial.extractedDetails?.description || 'AI 에이전트 처리 결과');
      setMarkdown(initial.condensedMarkdown || '');
    }
  }, [initial]);

  // 프로젝트 목록 로드
  useEffect(() => {
    if (open) {
      loadProjects();
    }
  }, [open, selectedWorkspace?.id]);

  const loadProjects = async () => {
    setLoadingProjects(true);
    try {
      const url = selectedWorkspace?.id
        ? `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/projects`
        : `${config.apiBaseUrl}/projects`;
      const response = await fetch(url);
      if (response.ok) {
        const projectsData = await response.json();
        setProjects(projectsData);
        
        // 기본 프로젝트가 있다면 선택, 없으면 "none"
        if (projectsData.length > 0) {
          setSelectedProjectId(projectsData[0].id);
        } else {
          setSelectedProjectId('none');
        }
      }
    } catch (error) {
      console.error('프로젝트 목록 로드 실패:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  const canSave = useMemo(() => !!name && !!markdown, [name, markdown]);

  const handleSave = async () => {
    if (!initial) return;
    try {
      setSaving(true);
      const created = await contextApi.createContext({
        name,
        description,
        context_type: 'document',
        content: {
          content_type: 'markdown',
          raw_content: markdown,
          text: markdown,
        },
        version,
        is_active: true,
        workspace_id: selectedWorkspace?.id, // 워크스페이스 ID 전달
        metadata: {
          source: initial.extractedDetails?.source || 'ai_agent_processing',
          original_filename: initial.originalFilename,
          processing_time: initial.processingTime,
          processing_timestamp: initial.extractedDetails?.processing_timestamp || new Date().toISOString(),
        },
      });

      // 프로젝트가 선택되었다면 연결
      let projectId: string | undefined;
      if (selectedProjectId && selectedProjectId !== 'none') {
        try {
          const response = await fetch(
            `${config.apiBaseUrl}/projects/${selectedProjectId}/contexts/${created.id}`,
            { method: 'POST' }
          );
          if (response.ok || response.status === 409) {
            // 성공 또는 이미 연결됨 (409)은 모두 성공으로 처리
            projectId = selectedProjectId;
          }
        } catch (error) {
          console.warn('프로젝트 연결 실패:', error);
          // 프로젝트 연결 실패해도 컨텍스트 생성은 성공으로 처리
        }
      }

      onSaved?.({ contextId: created.id, projectId });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || '컨텍스트 저장에 실패했습니다');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="!w-[70vw] !h-[70vh] !max-w-none p-0 gap-0 border-0 bg-transparent shadow-none" 
        style={{ width: '70vw', height: '70vh', maxWidth: 'none' }}
      >
        <div className="bg-white rounded-2xl shadow-2xl h-full w-full flex flex-col overflow-hidden">
          {/* 헤더 */}
          <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-t-2xl p-6 border border-emerald-100 flex-shrink-0">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-600" />
                스마트 저장 - 컨텍스트 생성
              </DialogTitle>
              <p className="text-sm text-emerald-700 mt-1">
                AI 처리 결과를 확인하고 컨텍스트로 저장하세요
              </p>
            </DialogHeader>
          </div>

          {/* 메인 콘텐츠 */}
          <div className="flex-1 overflow-hidden flex">
            {/* 왼쪽 - 설정 */}
            <div className="w-80 flex-shrink-0 bg-gray-50 border-r border-gray-200 p-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium text-gray-900">
                    컨텍스트 이름
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="mt-1"
                    placeholder="컨텍스트 이름을 입력하세요"
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-sm font-medium text-gray-900">
                    설명
                  </Label>
                  <Textarea
                    id="description"
                    rows={3}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="mt-1"
                    placeholder="컨텍스트에 대한 간단한 설명을 입력하세요"
                  />
                </div>

                {/* 프로젝트 선택 */}
                <div className="bg-white rounded-lg border p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <FolderOpen className="h-4 w-4 text-emerald-600" />
                    <h4 className="text-sm font-medium text-gray-900">프로젝트 선택</h4>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="project" className="text-xs text-gray-600">
                      컨텍스트를 연결할 프로젝트를 선택하세요
                    </Label>
                    <Select 
                      value={selectedProjectId} 
                      onValueChange={setSelectedProjectId}
                      disabled={loadingProjects}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue 
                          placeholder={loadingProjects ? "로딩 중..." : "프로젝트 선택"} 
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">프로젝트 없음</SelectItem>
                        {projects.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{project.name}</span>
                              {project.description && (
                                <span className="text-xs text-gray-500 truncate">
                                  {project.description}
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* 버전 지정 */}
                <div className="bg-white rounded-lg border p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-emerald-600" />
                    <h4 className="text-sm font-medium text-gray-900">버전 지정</h4>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="version" className="text-xs text-gray-600">
                      컨텍스트 버전을 지정하세요
                    </Label>
                    <Input
                      id="version"
                      value={version}
                      onChange={e => setVersion(e.target.value)}
                      placeholder="예: v1.0.0"
                      className="text-sm"
                    />
                    <div className="text-xs text-gray-500">
                      권장 형식: v1.0.0, v2.1.3 등
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 오른쪽 - 마크다운 편집 */}
            <div className="flex-1 flex flex-col">
              <div className="p-4 border-b border-gray-200 bg-white">
                <Label className="text-sm font-medium text-gray-900">
                  마크다운 내용 (편집 가능)
                </Label>
              </div>
              <div className="flex-1 p-4">
                <Textarea
                  value={markdown}
                  onChange={e => setMarkdown(e.target.value)}
                  className="w-full h-full resize-none font-mono text-sm border-0 shadow-none focus:ring-0 bg-gray-50"
                  placeholder="마크다운 내용이 여기에 표시됩니다..."
                />
              </div>
            </div>
          </div>

          {/* 하단 버튼 */}
          <div className="flex-shrink-0 bg-white rounded-b-2xl border-t border-gray-200 p-6">
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                취소
              </Button>
              <Button 
                onClick={handleSave} 
                disabled={!canSave || saving}
                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {saving ? '저장 중...' : '컨텍스트 저장'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
