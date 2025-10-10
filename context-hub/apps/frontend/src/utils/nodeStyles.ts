import { 
  FileText, 
  Code, 
  BookOpen, 
  Database, 
  Settings, 
  Users, 
  Shield, 
  Zap,
  Globe,
  LucideIcon 
} from 'lucide-react';

export interface NodeStyleTheme {
  background: string;
  border: string;
  text: string;
  shadow: string;
  hoverShadow: string;
  selectedShadow: string;
  icon: LucideIcon;
  gradient?: string;
}

/**
 * 컨텍스트 타입별 노드 스타일 테마 정의
 */
export const NODE_STYLE_THEMES: Record<string, NodeStyleTheme> = {
  // API 문서 - 인디고/보라 계열
  api: {
    background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
    border: '#4338ca',
    text: '#f0f9ff',
    shadow: '0 4px 12px rgba(79, 70, 229, 0.3), 0 0 0 1px rgba(139, 92, 246, 0.2)',
    hoverShadow: '0 8px 20px rgba(79, 70, 229, 0.4), 0 0 0 1px rgba(139, 92, 246, 0.3)',
    selectedShadow: '0 8px 25px rgba(79, 70, 229, 0.5), 0 0 0 2px rgba(139, 92, 246, 0.4)',
    icon: Code,
    gradient: 'api-gradient'
  },

  // 가이드 문서 - 에메랄드/티얼 계열
  guide: {
    background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
    border: '#047857',
    text: '#f0fdfa',
    shadow: '0 4px 12px rgba(5, 150, 105, 0.3), 0 0 0 1px rgba(13, 148, 136, 0.2)',
    hoverShadow: '0 8px 20px rgba(5, 150, 105, 0.4), 0 0 0 1px rgba(13, 148, 136, 0.3)',
    selectedShadow: '0 8px 25px rgba(5, 150, 105, 0.5), 0 0 0 2px rgba(13, 148, 136, 0.4)',
    icon: BookOpen,
    gradient: 'guide-gradient'
  },

  // 스키마/데이터베이스 - 앰버/오렌지 계열
  schema: {
    background: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
    border: '#c2410c',
    text: '#fffbeb',
    shadow: '0 4px 12px rgba(217, 119, 6, 0.3), 0 0 0 1px rgba(234, 88, 12, 0.2)',
    hoverShadow: '0 8px 20px rgba(217, 119, 6, 0.4), 0 0 0 1px rgba(234, 88, 12, 0.3)',
    selectedShadow: '0 8px 25px rgba(217, 119, 6, 0.5), 0 0 0 2px rgba(234, 88, 12, 0.4)',
    icon: Database,
    gradient: 'schema-gradient'
  },

  // 일반 문서 - 슬레이트/그레이 계열
  document: {
    background: 'linear-gradient(135deg, #475569 0%, #64748b 100%)',
    border: '#334155',
    text: '#f8fafc',
    shadow: '0 4px 12px rgba(71, 85, 105, 0.3), 0 0 0 1px rgba(100, 116, 139, 0.2)',
    hoverShadow: '0 8px 20px rgba(71, 85, 105, 0.4), 0 0 0 1px rgba(100, 116, 139, 0.3)',
    selectedShadow: '0 8px 25px rgba(71, 85, 105, 0.5), 0 0 0 2px rgba(100, 116, 139, 0.4)',
    icon: FileText,
    gradient: 'document-gradient'
  },

  // 설정/구성 - 퍼플/바이올렛 계열
  config: {
    background: 'linear-gradient(135deg, #7c2d12 0%, #a21caf 100%)',
    border: '#86198f',
    text: '#fdf4ff',
    shadow: '0 4px 12px rgba(124, 45, 18, 0.3), 0 0 0 1px rgba(162, 28, 175, 0.2)',
    hoverShadow: '0 8px 20px rgba(124, 45, 18, 0.4), 0 0 0 1px rgba(162, 28, 175, 0.3)',
    selectedShadow: '0 8px 25px rgba(124, 45, 18, 0.5), 0 0 0 2px rgba(162, 28, 175, 0.4)',
    icon: Settings,
    gradient: 'config-gradient'
  },

  // 팀/조직 - 로즈/핑크 계열
  team: {
    background: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)',
    border: '#be123c',
    text: '#fff1f2',
    shadow: '0 4px 12px rgba(225, 29, 72, 0.3), 0 0 0 1px rgba(244, 63, 94, 0.2)',
    hoverShadow: '0 8px 20px rgba(225, 29, 72, 0.4), 0 0 0 1px rgba(244, 63, 94, 0.3)',
    selectedShadow: '0 8px 25px rgba(225, 29, 72, 0.5), 0 0 0 2px rgba(244, 63, 94, 0.4)',
    icon: Users,
    gradient: 'team-gradient'
  },

  // 보안 - 레드/크림슨 계열
  security: {
    background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
    border: '#7f1d1d',
    text: '#fef2f2',
    shadow: '0 4px 12px rgba(220, 38, 38, 0.3), 0 0 0 1px rgba(153, 27, 27, 0.2)',
    hoverShadow: '0 8px 20px rgba(220, 38, 38, 0.4), 0 0 0 1px rgba(153, 27, 27, 0.3)',
    selectedShadow: '0 8px 25px rgba(220, 38, 38, 0.5), 0 0 0 2px rgba(153, 27, 27, 0.4)',
    icon: Shield,
    gradient: 'security-gradient'
  },

  // 성능/최적화 - 옐로우/라임 계열
  performance: {
    background: 'linear-gradient(135deg, #eab308 0%, #84cc16 100%)',
    border: '#65a30d',
    text: '#365314',
    shadow: '0 4px 12px rgba(234, 179, 8, 0.3), 0 0 0 1px rgba(132, 204, 22, 0.2)',
    hoverShadow: '0 8px 20px rgba(234, 179, 8, 0.4), 0 0 0 1px rgba(132, 204, 22, 0.3)',
    selectedShadow: '0 8px 25px rgba(234, 179, 8, 0.5), 0 0 0 2px rgba(132, 204, 22, 0.4)',
    icon: Zap,
    gradient: 'performance-gradient'
  },

  // 네트워크/웹 - 사이언/블루 계열
  network: {
    background: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
    border: '#0369a1',
    text: '#f0f9ff',
    shadow: '0 4px 12px rgba(8, 145, 178, 0.3), 0 0 0 1px rgba(2, 132, 199, 0.2)',
    hoverShadow: '0 8px 20px rgba(8, 145, 178, 0.4), 0 0 0 1px rgba(2, 132, 199, 0.3)',
    selectedShadow: '0 8px 25px rgba(8, 145, 178, 0.5), 0 0 0 2px rgba(2, 132, 199, 0.4)',
    icon: Globe,
    gradient: 'network-gradient'
  },

  // 기본/Default - 중성 그레이
  default: {
    background: 'linear-gradient(135deg, #6b7280 0%, #9ca3af 100%)',
    border: '#4b5563',
    text: '#f9fafb',
    shadow: '0 4px 12px rgba(107, 114, 128, 0.3), 0 0 0 1px rgba(156, 163, 175, 0.2)',
    hoverShadow: '0 8px 20px rgba(107, 114, 128, 0.4), 0 0 0 1px rgba(156, 163, 175, 0.3)',
    selectedShadow: '0 8px 25px rgba(107, 114, 128, 0.5), 0 0 0 2px rgba(156, 163, 175, 0.4)',
    icon: FileText,
    gradient: 'default-gradient'
  }
};

/**
 * 컨텍스트 타입에 따른 스타일 테마 반환
 */
export const getNodeStyleTheme = (contextType: string): NodeStyleTheme => {
  return NODE_STYLE_THEMES[contextType] || NODE_STYLE_THEMES.default;
};

/**
 * 노드 상태별 스타일 계산
 */
export const getNodeStateStyle = (
  theme: NodeStyleTheme, 
  isSelected: boolean, 
  isHovered: boolean
) => {
  return {
    background: theme.background,
    border: `2px solid ${theme.border}`,
    color: theme.text,
    boxShadow: isSelected 
      ? theme.selectedShadow
      : isHovered 
        ? theme.hoverShadow
        : theme.shadow,
    transition: 'all 0.2s ease-in-out',
  };
};

/**
 * 노드 크기별 스타일 변형
 */
export const NODE_SIZES = {
  small: {
    width: '40px',
    height: '40px',
    iconSize: 'w-3 h-3',
    fontSize: 'text-xs',
    borderRadius: 'rounded-full'
  },
  medium: {
    width: '44px',
    height: '44px',
    iconSize: 'w-4 h-4',
    fontSize: 'text-xs',
    borderRadius: 'rounded-full'
  },
  large: {
    width: '52px',
    height: '52px',
    iconSize: 'w-5 h-5',
    fontSize: 'text-sm',
    borderRadius: 'rounded-xl'
  },
  center: {
    minWidth: '120px',
    padding: '12px 20px',
    iconSize: 'w-5 h-5',
    fontSize: 'text-base',
    borderRadius: 'rounded-xl'
  }
};

/**
 * 활성/비활성 상태 스타일
 */
export const getNodeActivityStyle = (isActive: boolean) => {
  if (!isActive) {
    return {
      opacity: '0.6',
      filter: 'grayscale(0.3)',
      transform: 'scale(0.95)'
    };
  }
  return {};
};

/**
 * CSS 그라데이션 정의를 생성
 */
export const generateGradientDefinitions = () => {
  return Object.entries(NODE_STYLE_THEMES).map(([type, theme]) => {
    if (!theme.gradient) return null;
    
    return `
      .${theme.gradient} {
        background: ${theme.background};
      }
    `;
  }).filter(Boolean).join('\n');
};

/**
 * 노드 타입에 따른 라벨 스타일 반환
 */
export const getNodeLabelStyle = (contextType: string, size: keyof typeof NODE_SIZES = 'medium') => {
  const theme = getNodeStyleTheme(contextType);
  const sizeConfig = NODE_SIZES[size];
  
  return {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(8px)',
    border: `1px solid ${theme.border}20`,
    color: '#374151',
    fontSize: sizeConfig.fontSize,
    padding: '4px 8px',
    borderRadius: '6px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    maxWidth: '120px',
    textAlign: 'center' as const,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden' as const,
    textOverflow: 'ellipsis' as const
  };
};