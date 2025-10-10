import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Building2, ChevronRight, Plus, Search, FolderOpen } from 'lucide-react';
import { useWorkspaceState } from '../lib/workspaceContext';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { ActionButton } from '../components/ui/action-button';
import { useNavigate } from 'react-router-dom';
import { config } from '../lib/config';
import { toast } from 'sonner';

export function WorkspaceManagePage() {
  const { workspaces, isLoading, error, refresh, setSelectedWorkspaceId, selectedWorkspace } = useWorkspaceState();
  const [workspaceStats, setWorkspaceStats] = useState<Record<string, { project_count: number; context_count: number }>>({});
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  // 워크스페이스 통계 가져오기
  const fetchWorkspaceStats = async () => {
    try {
      const response = await fetch(`${config.apiBaseUrl}/workspaces/stats`);
      if (!response.ok) throw new Error('Failed to fetch workspace stats');
      const data = await response.json();
      setWorkspaceStats(data.stats || {});
    } catch (err) {
      console.error('Error fetching workspace stats:', err);
    }
  };

  useEffect(() => {
    fetchWorkspaceStats();
  }, []);

  // 워크스페이스별 프로젝트 개수 계산
  const getProjectCount = (workspaceId: string) => {
    return workspaceStats[workspaceId]?.project_count || 0;
  };

  // Create dialog state
  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return workspaces;
    return workspaces.filter(w => w.name.toLowerCase().includes(query) || (w.description || '').toLowerCase().includes(query));
  }, [workspaces, q]);

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* Centered content wrapper */}
      <div className="mx-auto w-full max-w-7xl px-4 lg:px-6 pt-24 pb-16">
        {/* Header: compact, focused, centered container */}
        <motion.div
          className="mb-12"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <div className="flex items-center justify-between">
            {/* Title */}
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.05, ease: 'easeOut' }}
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight text-gray-900">Workspaces</h1>
            </motion.div>

            {/* Actions */}
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }}
            >
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search workspaces..."
                  className="pl-9 w-72 h-9 rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <ActionButton
                onClick={() => setOpenCreate(true)}
                icon={Plus}
                iconAnimation="rotate-90"
                colorVariant="blue"
                size="sm"
                hideTextOnMobile
                aria-label="새 워크스페이스 생성"
              >
                New Workspace
              </ActionButton>
            </motion.div>
          </div>
        </motion.div>

        {/* Content: centered grid with constrained width */}
        <motion.div
          data-testid="main-content"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
        >
          {error ? (
            <div className="text-red-600 p-4 bg-red-50 rounded-lg border border-red-200">{error}</div>
          ) : isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="bg-white/90 border-2 border-blue-200 rounded-2xl p-6 w-full animate-pulse shadow-md"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-lg" />
                    <div className="flex-1">
                      <div className="h-5 bg-gray-200 rounded mb-2" />
                      <div className="h-4 bg-gray-100 rounded w-3/4" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((ws, index) => (
                <motion.button
                  key={ws.id}
                  className={`group text-left transition-all duration-300 w-full bg-white/90 border-2 border-blue-200 hover:border-blue-400 hover:bg-gradient-to-br hover:from-blue-50 hover:to-blue-100/80 rounded-2xl p-6 shadow-md hover:shadow-[0_20px_40px_rgba(59,130,246,0.15)] focus:shadow-[0_10px_25px_rgba(59,130,246,0.1)] focus-visible:shadow-[0_10px_25px_rgba(59,130,246,0.1)] hover:scale-[1.02] hover:-rotate-0.5 transform focus:outline-none`}
                  onClick={() => {
                    setSelectedWorkspaceId(ws.id);
                    navigate('/projects');
                  }}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.04 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-blue-100/60 text-blue-600 group-hover:bg-blue-200 group-hover:text-blue-700 transition-all duration-300 group-hover:scale-110">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-semibold text-[17px] text-gray-900 group-hover:text-blue-800 transition-colors duration-300">
                          {ws.name}
                        </div>
                        {ws.description && (
                          <div className="text-sm text-gray-500 mt-1 group-hover:text-blue-600 transition-colors duration-300">{ws.description}</div>
                        )}

                        <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 group-hover:text-blue-600 transition-colors duration-300">
                          <FolderOpen className="w-3 h-3" />
                          <span>{getProjectCount(ws.id)} 프로젝트</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all duration-300" />
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </motion.div>
      </div>
      
      {/* Create Workspace Dialog */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent className="sm:max-w-[500px] bg-white shadow-2xl border-0 rounded-2xl overflow-hidden p-0">
          {/* Enhanced Header */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-blue-50/50 border-b border-blue-100/50"></div>
            <div className="relative flex items-center justify-between p-6">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center shadow-sm">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                    새 워크스페이스
                  </DialogTitle>
                  <p className="text-base text-blue-700 font-medium mt-1">
                    프로젝트를 체계적으로 관리할 새로운 워크스페이스를 생성하세요
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Form Content */}
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  워크스페이스 이름 <span className="text-red-500">*</span>
                </label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="예: Default, Backend, 팀 워크스페이스"
                  className="w-full px-4 py-3 bg-gray-100 border-0 rounded-xl text-gray-900 placeholder-gray-500 transition-all duration-200 outline-none focus:outline-none focus:ring-0 focus:bg-gray-100 focus:border-0 focus:shadow-none hover:bg-gray-110 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ boxShadow: 'none' }}
                  disabled={saving}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  설명 (선택사항)
                </label>
                <Input
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="워크스페이스에 대한 간단한 설명을 입력하세요"
                  className="w-full px-4 py-3 bg-gray-100 border-0 rounded-xl text-gray-900 placeholder-gray-500 transition-all duration-200 outline-none focus:outline-none focus:ring-0 focus:bg-gray-100 focus:border-0 focus:shadow-none hover:bg-gray-110 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ boxShadow: 'none' }}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50/50 border-t border-gray-100 px-6 py-4">
            <div className="flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setOpenCreate(false)}
                disabled={saving}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
              >
                취소
              </Button>
              <Button
                onClick={async () => {
                  if (!name.trim()) {
                    toast.error('워크스페이스 이름을 입력하세요');
                    return;
                  }
                  try {
                    setSaving(true);
                    const res = await fetch(`${config.apiBaseUrl}/workspaces`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined }),
                    });
                    if (!res.ok) {
                      const detail = await res.json().catch(() => ({}));
                      throw new Error(detail?.detail || '워크스페이스 생성에 실패했습니다');
                    }
                    const created = await res.json();
                    toast.success('워크스페이스가 성공적으로 생성되었습니다');
                    setOpenCreate(false);
                    setName('');
                    setDescription('');
                    await refresh();
                    await fetchWorkspaceStats(); // 워크스페이스 통계도 새로고침
                    if (created?.id) setSelectedWorkspaceId(created.id);
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : '워크스페이스 생성에 실패했습니다');
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving || !name.trim()}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    생성 중...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    워크스페이스 생성
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
