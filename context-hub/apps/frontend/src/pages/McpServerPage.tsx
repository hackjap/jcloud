import { useState } from 'react';
import { Copy, Check, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { ClientCards } from '../components/ClientCards';
import { handleClientConnection } from '../utils/deepLink';
import { McpLogo } from '../components/icons/McpLogo';
import { useWorkspaceState } from '../lib/workspaceContext';

// MCP 로고는 재사용 가능한 컴포넌트로 분리됨

// Context Hub 표준 헤더 애니메이션 설정
const HEADER_ANIMATION_CONFIG = {
  // 컨테이너 애니메이션
  container: {
    duration: 0.4,
    ease: [0.4, 0, 0.2, 1] as const,
    initial: { opacity: 0, y: -20 },
    animate: { opacity: 1, y: 0 }
  },
  
  // 타이틀 애니메이션
  title: {
    duration: 0.5,
    delay: 0.1,
    ease: [0.4, 0, 0.2, 1] as const,
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 }
  },
  
  // 필터 애니메이션
  filters: {
    duration: 0.5,
    delay: 0.2,
    ease: [0.4, 0, 0.2, 1] as const,
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 }
  }
};

// 접근성 상수(현재 페이지에서는 연결 토스트 지연만 직접 지정)

// Connection state types
type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';
type ConnectionStates = Record<string, ConnectionState>;

export function McpServerPage() {
  const [copiedServerUrl, setCopiedServerUrl] = useState(false);
  const [copiedWorkspaceId, setCopiedWorkspaceId] = useState(false);
  
  // 워크스페이스 상태 가져오기
  const { selectedWorkspace } = useWorkspaceState();
  
  // MCP 서버 URL을 현재 접속 URL 기반으로 동적 생성
  const mcpServerUrl = `${window.location.origin}/mcp`;

  const handleConnect = async (clientId: string) => {
    // 클립보드 복사는 즉시 완료되므로 로딩 상태 표시하지 않음
    try {
      const result = await handleClientConnection(clientId, { workspaceId: selectedWorkspace?.id });
      
      if (result.success) {
        if (result.action === 'deeplink') {
          if (clientId === 'cursor') {
            toast.success('Cursor IDE가 열렸습니다! 🎉', {
              description: 'Cursor가 실행되었다면 Install 버튼을 통해 MCP 서버를 추가하세요.',
              duration: 14000,
            });
          } else {
            toast.success(result.message, {
              description: `Successfully opened ${result.config?.name}`,
              duration: 3000,
            });
          }
        } else if (result.action === 'clipboard') {
          toast.success(result.message || '명령이 클립보드에 복사되었습니다!', {
            duration: 3000,
          });
        }
      } else {
        toast.error('Connection Failed', {
          description: result.message,
          duration: 4000,
        });
      }
    } catch (error) {
      toast.error('Connection Error', {
        description: 'An unexpected error occurred while connecting',
        duration: 4000,
      });
    }
  };

  // 워크스페이스 ID 복사 함수
  const handleCopyWorkspaceId = async () => {
    if (!selectedWorkspace?.id) return;
    try {
      await navigator.clipboard.writeText(selectedWorkspace.id);
      setCopiedWorkspaceId(true);
      toast.success('워크스페이스 ID가 복사되었습니다!');
      setTimeout(() => setCopiedWorkspaceId(false), 2000);
    } catch (error) {
      toast.error('워크스페이스 ID 복사에 실패했습니다');
    }
  };

  // 서버 URL 복사 함수
  const handleCopyServerUrl = async () => {
    try {
      await navigator.clipboard.writeText(mcpServerUrl);
      setCopiedServerUrl(true);
      toast.success('서버 URL이 복사되었습니다!');
      setTimeout(() => setCopiedServerUrl(false), 2000);
    } catch (error) {
      toast.error('URL 복사에 실패했습니다');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-4 pb-16">
        {/* Context Hub 표준 헤더 - 3단계 계층적 애니메이션 */}
        <motion.div 
          className="mb-3"
          initial={HEADER_ANIMATION_CONFIG.container.initial}
          animate={HEADER_ANIMATION_CONFIG.container.animate}
          transition={{ 
            duration: HEADER_ANIMATION_CONFIG.container.duration, 
            ease: HEADER_ANIMATION_CONFIG.container.ease 
          }}
        >
          <div className="flex items-center justify-between py-2">
            {/* 좌측: 페이지 식별 영역 - 타이틀 애니메이션 */}
            <motion.div 
              className="flex items-center gap-3"
              initial={HEADER_ANIMATION_CONFIG.title.initial}
              animate={HEADER_ANIMATION_CONFIG.title.animate}
              transition={{
                duration: HEADER_ANIMATION_CONFIG.title.duration,
                delay: HEADER_ANIMATION_CONFIG.title.delay,
                ease: HEADER_ANIMATION_CONFIG.title.ease
              }}
            >
              <McpLogo className="w-7 h-7 text-emerald-600" />
              <h1 className="text-4xl font-bold text-gray-900">MCP Server</h1>
            </motion.div>
            
          </div>
          
        </motion.div>

        {/* MCP 서버 URL 복사 영역 */}
        <motion.div 
          className="mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-lg">
              <code className="text-sm text-gray-700 font-mono flex-1">
                {mcpServerUrl}
              </code>
              <button
                onClick={handleCopyServerUrl}
                className="ml-4 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors duration-200"
                aria-label="서버 URL 복사하기"
              >
                {copiedServerUrl ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              MCP 서버 주소입니다. 지원되는 모든 AI 어시스턴트에 연결하는 데 사용하세요.
            </p>
          </div>
        </motion.div>

        {/* 워크스페이스 정보 패널 */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5 text-gray-700" />
              </div>
              <span className="font-medium text-gray-900">현재 워크스페이스</span>
            </div>
            {selectedWorkspace ? (
              <div className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="font-medium text-gray-900">{selectedWorkspace.name}</div>
                  <div className="text-sm text-gray-500 font-mono">workspace-id: {selectedWorkspace.id}</div>
                </div>
                <button
                  onClick={handleCopyWorkspaceId}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors duration-200"
                  aria-label="워크스페이스 ID 복사하기"
                  title="워크스페이스 ID 복사하기"
                >
                  {copiedWorkspaceId ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ) : (
              <div className="bg-amber-50 px-4 py-3 rounded-lg border border-amber-200">
                <div className="text-sm text-amber-700">
                  워크스페이스를 선택해주세요
                </div>
              </div>
            )}
            <p className="text-xs text-gray-400 mt-3">
              MCP 연결시 해당 워크스페이스 정보로 연동됩니다.
            </p>
          </div>
        </motion.div>

        {/* 메인 콘텐츠 - MCP 클라이언트 연결 (미니멀 디자인) */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          <ClientCards 
            onConnect={handleConnect}
            connectionStates={{}}
          />
        </motion.div>
      </div>
    </div>
  );
}
