import { ReactNode } from 'react';
import { Copy, ExternalLink } from 'lucide-react';

interface ClientCardProps {
  title: string;
  description: string;
  icon?: ReactNode;
  onConnect: () => void;
  connectionStatus?: 'idle' | 'connecting' | 'connected' | 'error';
}

export function ClientCard({
  title,
  description,
  icon,
  onConnect,
  connectionStatus = 'idle'
}: ClientCardProps) {
  
  const handleConnect = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onConnect();
  };

  const getStatusStyles = () => {
    switch (connectionStatus) {
      case 'connecting':
        return {
          cardBg: 'bg-white',
          border: 'border-gray-200',
          shadow: 'shadow-sm',
          buttonBg: 'bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:via-emerald-800 hover:to-emerald-900',
          buttonText: 'text-white font-semibold',
          buttonShadow: 'shadow-[0_4px_20px_rgba(5,150,105,0.3)] hover:shadow-[0_6px_25px_rgba(5,150,105,0.4)]'
        };
      case 'connected':
        return {
          cardBg: 'bg-white',
          border: 'border-gray-200', // 에메랄드 대신 기본 회색 테두리 유지
          shadow: 'shadow-sm',
          buttonBg: 'bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:via-emerald-800 hover:to-emerald-900',
          buttonText: 'text-white font-semibold',
          buttonShadow: 'shadow-[0_4px_20px_rgba(5,150,105,0.3)] hover:shadow-[0_6px_25px_rgba(5,150,105,0.4)]'
        };
      case 'error':
        return {
          cardBg: 'bg-white',
          border: 'border-gray-200', // 에러 시에도 기본 회색 테두리 유지
          shadow: 'shadow-sm',
          buttonBg: 'bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:via-emerald-800 hover:to-emerald-900',
          buttonText: 'text-white font-semibold',
          buttonShadow: 'shadow-[0_4px_20px_rgba(5,150,105,0.3)] hover:shadow-[0_6px_25px_rgba(5,150,105,0.4)]'
        };
      default:
        return {
          cardBg: 'bg-white',
          border: 'border-gray-200',
          shadow: 'shadow-sm',
          buttonBg: 'bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:via-emerald-800 hover:to-emerald-900',
          buttonText: 'text-white font-semibold',
          buttonShadow: 'shadow-[0_4px_20px_rgba(5,150,105,0.3)] hover:shadow-[0_6px_25px_rgba(5,150,105,0.4)]'
        };
    }
  };

  const getButtonText = () => {
    // 상태에 관계없이 일관된 버튼 텍스트 사용
    if (title.includes('FastMCP')) return 'Use with FastMCP Client';
    if (title.includes('OpenAI')) return 'Use with OpenAI SDK';
    if (title.includes('Claude Desktop')) return 'Add to Claude Desktop';
    if (title.includes('Claude Code')) return 'Add to Claude Code';
    if (title.includes('Cursor')) return 'Add to Cursor';
    if (title.includes('Codex')) return 'Add to Codex CLI';
    if (title.includes('Gemini')) return 'Add to Gemini CLI';
    return 'Copy Configuration';
  };

  const getActionDescription = () => {
    switch (connectionStatus) {
      case 'connecting':
        return '연결 중입니다...';
      case 'connected':
        return '연결이 완료되었습니다.';
      case 'error':
        return '연결에 실패했습니다. 다시 시도해주세요.';
      default:
        if (title.includes('Claude Code')) return '복사 명령입니다. 터미널에 붙여 넣으세요.';
        if (title.includes('Cursor')) return '연결 프롬프트로 Cursor를 엽니다.';
        if (title.includes('Codex')) return '복사 명령입니다. 터미널에 붙여 넣으세요.';
        if (title.includes('Gemini')) return '복사 명령입니다. 터미널에 붙여 넣으세요.';
        return '설정을 클립보드에 복사합니다.';
    }
  };

  const styles = getStatusStyles();

  return (
    <div className={`
      group relative
      ${styles.cardBg}
      border ${styles.border}
      rounded-lg
      ${styles.shadow}
      overflow-hidden
    `}>
      {/* 상단 정보 영역 */}
      <div className="p-6">
        {/* 아이콘과 제목 */}
        <div className="flex items-center gap-4 mb-4">
          {icon && (
            <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
              {icon}
            </div>
          )}
          <h3 className="text-lg font-semibold text-gray-900">
            {title}
          </h3>
        </div>
        
        {/* 설명 */}
        <p className="text-xs text-gray-500 leading-relaxed">
          {description}
        </p>
      </div>
      
      {/* 구분선 */}
      <div className="border-t border-gray-200"></div>
      
      {/* 하단 액션 영역 */}
      <div className="p-4">
        <button
          onClick={handleConnect}
          disabled={connectionStatus === 'connecting'}
          className={`
            w-full
            bg-gray-900 hover:bg-gray-800 active:bg-gray-950
            text-white text-sm font-medium
            px-4 py-2.5 rounded-md
            transition-all duration-200
            disabled:opacity-60 disabled:cursor-not-allowed
            flex items-center justify-between
            border border-gray-700 hover:border-gray-600
            hover:shadow-lg hover:scale-[1.02]
            transform
            mb-3
          `}
        >
          <span className="flex items-center gap-2">
            {connectionStatus === 'connecting' && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {getButtonText()}
          </span>
          <div className="flex items-center gap-3">
            <div className="w-px h-4 bg-gray-600"></div>
            {title.includes('Cursor') ? (
              <ExternalLink className="w-4 h-4 flex-shrink-0" />
            ) : (
              <Copy className="w-4 h-4 flex-shrink-0" />
            )}
          </div>
        </button>
        
        {/* 액션 설명 */}
        <p className="text-xs text-gray-500 text-center">
          {getActionDescription()}
        </p>
      </div>
    </div>
  );
}
