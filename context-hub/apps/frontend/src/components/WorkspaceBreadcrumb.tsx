import { ChevronDown, Building2, FolderOpen, Plus } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import { useWorkspaceState } from '../lib/workspaceContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { config } from '../lib/config';

export const WorkspaceBreadcrumb: React.FC = () => {
  const { workspaces, selectedWorkspace, setSelectedWorkspaceId, isLoading } = useWorkspaceState();
  const navigate = useNavigate();

  const currentName = selectedWorkspace?.name || 'Workspace';
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [previewWorkspaceId, setPreviewWorkspaceId] = useState<string | null>(selectedWorkspace?.id || null);
  const [previewProjects, setPreviewProjects] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // 드롭다운을 부드럽게 닫기 위한 함수
  const closeDropdownGracefully = () => {
    setTimeout(() => {
      setDropdownOpen(false);
    }, 150); // 애니메이션이 보이도록 150ms 지연
  };

  useEffect(() => {
    setPreviewWorkspaceId(selectedWorkspace?.id || null);
  }, [selectedWorkspace?.id]);

  useEffect(() => {
    const load = async () => {
      if (!previewWorkspaceId) {
        setPreviewProjects([]);
        return;
      }
      try {
        setLoadingProjects(true);
        const res = await fetch(`${config.apiBaseUrl}/workspaces/${previewWorkspaceId}/projects`);
        if (!res.ok) throw new Error('Failed to load workspace projects');
        const list = await res.json();
        setPreviewProjects(list);
      } catch (_) {
        setPreviewProjects([]);
      } finally {
        setLoadingProjects(false);
      }
    };
    load();
  }, [previewWorkspaceId]);

  // Simple Skeleton box for subtle shimmer-like loading state
  const SkeletonBox = ({ className = '' }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-200/80 rounded ${className}`} />
  );

  const WorkspaceRowSkeleton = () => (
    <div className="w-full flex items-center gap-2 px-3 py-2">
      <SkeletonBox className="w-5 h-5 rounded-full" />
      <SkeletonBox className="h-4 w-36" />
    </div>
  );

  const ProjectRowSkeleton = () => (
    <div className="w-full flex items-center gap-3 px-4 py-2">
      <SkeletonBox className="w-5 h-5 rounded" />
      <SkeletonBox className="h-4 w-40" />
    </div>
  );

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
      <DropdownMenuTrigger
        className="h-9 rounded-2xl px-3 pr-2 bg-white text-gray-800 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 outline-none data-[state=open]:bg-gray-50 data-[state=open]:border-primary-300 data-[state=open]:shadow-sm"
        aria-label="Select workspace"
      >
          {isLoading ? (
            <span className="inline-flex items-center gap-2">
              <SkeletonBox className="w-7 h-7 rounded-full" />
              <SkeletonBox className="h-4 w-24 rounded-md" />
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shadow-sm">
                <Building2 className="w-3.5 h-3.5" />
              </span>
              <span className="text-sm font-medium tracking-wide">{currentName}</span>
              <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : 'rotate-0'}`} />
            </span>
          )}
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="start" 
        sideOffset={8} 
        className="w-[560px] p-0 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.15)] border-gray-200/80 backdrop-blur-sm"
      >
        <div className="grid grid-cols-[220px_1fr]">
          {/* Left: Workspaces */}
          <div className="bg-white border-r border-gray-200">
            <div className="px-3 py-2 text-xs text-gray-500">워크스페이스</div>
            <div className="max-h-80 overflow-y-auto">
              {isLoading ? (
                <div className="py-1">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <WorkspaceRowSkeleton key={i} />
                  ))}
                </div>
              ) : workspaces.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500">워크스페이스가 없습니다</div>
              ) : (
                workspaces.map(ws => (
                  <button
                    key={ws.id}
                    onMouseEnter={() => setPreviewWorkspaceId(ws.id)}
                    onClick={() => {
                      // Always switch workspace and go to its Projects page
                      setSelectedWorkspaceId(ws.id);
                      navigate('/projects');
                      closeDropdownGracefully();
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 hover:translate-x-1 transition-all duration-200 ${
                      ws.id === (previewWorkspaceId || selectedWorkspace?.id) ? 'bg-gray-100' : ''
                    }`}
                  >
                    <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-gray-200 text-gray-700">
                      <Building2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{ws.name}</span>
                  </button>
                ))
              )}
            </div>
            <div className="border-t border-gray-200">
              <button
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-600 hover:bg-gray-50"
                onClick={() => {
                  navigate('/workspace-management');
                  closeDropdownGracefully();
                }}
              >
                <Plus className="w-4 h-4" /> 워크스페이스 관리
              </button>
            </div>
          </div>

          {/* Right: Projects of preview workspace */}
          <div className="bg-white">
            <div className="px-4 py-2 text-xs text-gray-500">
              {Array.isArray(workspaces) ? workspaces.find(w => w.id === (previewWorkspaceId || selectedWorkspace?.id))?.name || 'Workspace' : 'Workspace'} 의 projects
            </div>
            <div className="max-h-80 overflow-y-auto">
              {loadingProjects ? (
                <div className="py-1">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProjectRowSkeleton key={i} />
                  ))}
                </div>
              ) : previewProjects.length === 0 ? (
                <div className="px-4 py-2 text-sm text-gray-500">프로젝트가 없습니다</div>
              ) : (
                previewProjects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => {
                      // 워크스페이스 설정 후 프로젝트 화면으로 이동
                      if (previewWorkspaceId) setSelectedWorkspaceId(previewWorkspaceId);
                      navigate('/projects');
                      closeDropdownGracefully();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    <span className="inline-flex w-5 h-5 items-center justify-center text-gray-600">
                      <FolderOpen className="w-4 h-4" />
                    </span>
                    <span className="truncate">{p.name}</span>
                  </button>
                ))
              )}
            </div>
            <div className="border-t border-gray-200">
              <button
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-blue-600 hover:bg-gray-50"
                onClick={() => {
                  if (previewWorkspaceId) setSelectedWorkspaceId(previewWorkspaceId);
                  navigate('/projects');
                  closeDropdownGracefully();
                }}
              >
                <Plus className="w-4 h-4" /> 프로젝트 관리
              </button>
            </div>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
