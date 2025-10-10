import { ClientCard } from './ClientCard';
import { ImageWithFallback } from './figma/ImageWithFallback';
import cursorLogo from '../assets/images/cursor_logo.png';
import claudeCodeLogo from '../assets/images/claude-code.png';
import codexLogo from '../assets/images/codex_logo.png';
import geminiLogo from '../assets/images/gemini_logo.jpeg';

export interface ClientInfo {
  id: string;
  title: string;
  description: string;
  iconSrc: string;
  connectionUrl?: string;
}

export const CLIENT_CONFIGS: ClientInfo[] = [
  {
    id: 'cursor',
    title: 'Cursor',
    description: 'AI 기반 코드 편집기와 도구 지원이 내장되어 있습니다. 클릭 시 바로 연결됩니다.',
    iconSrc: cursorLogo,
    connectionUrl: 'cursor://mcp-server/context-hub'
  },
  {
    id: 'claude-code',
    title: 'Claude Code',
    description: '명령줄에서 도구에 액세스하세요. 단 하나의 명령으로 빠르게 설정하세요.',
    iconSrc: claudeCodeLogo,
    connectionUrl: 'claude-code://mcp-server/context-hub'
  },
  {
    id: 'codex-cli',
    title: 'Codex CLI',
    description: '명령줄에서 도구에 액세스하세요. 단 하나의 명령으로 빠르게 설정하세요.',
    iconSrc: codexLogo,
    connectionUrl: 'codex://cli'
  },
  {
    id: 'gemini-cli',
    title: 'Gemini CLI',
    description: '명령줄에서 도구에 액세스하세요. 단 하나의 명령으로 빠르게 설정하세요.',
    iconSrc: geminiLogo,
    connectionUrl: 'gemini://cli'
  }
];

interface ClientCardsProps {
  onConnect: (clientId: string) => void;
  connectionStates?: Record<string, 'idle' | 'connecting' | 'connected' | 'error'>;
}

export function ClientCards({ onConnect, connectionStates = {} }: ClientCardsProps) {
  console.log('ClientCards rendered with onConnect:', typeof onConnect);
  console.log('CLIENT_CONFIGS:', CLIENT_CONFIGS);
  console.log('connectionStates:', connectionStates);
  
  return (
    <>
      {CLIENT_CONFIGS.map((client) => {
        const handleClientConnect = () => {
          console.log(`ClientCards: Creating handler for ${client.id}`);
          console.log(`ClientCards: Calling onConnect with ${client.id}`);
          onConnect(client.id);
        };
        
        return (
          <ClientCard
            key={client.id}
            title={client.title}
            description={client.description}
            icon={
              <ImageWithFallback 
                src={client.iconSrc} 
                alt={`${client.title} logo`}
                className="w-full h-full object-cover"
              />
            }
            onConnect={handleClientConnect}
            connectionStatus={connectionStates[client.id] || 'idle'}
          />
        );
      })}
    </>
  );
}