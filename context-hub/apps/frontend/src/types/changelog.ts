// Changelog 관련 타입 정의

export type ChangeType = 'added' | 'changed' | 'fixed' | 'removed' | 'security' | 'deprecated' | 'breaking' | 'misc' | 'improved';

export interface ChangeItem {
  type: ChangeType;
  text: string;
  issue?: string;
  author?: string;
  labels?: string[];
}

export interface ChangeSection {
  title: string;
  type: ChangeType;
  items: ChangeItem[];
  raw_content?: string;  // 섹션의 원본 마크다운 콘텐츠
  level?: number;  // 헤더 레벨 (3=###, 4=####)
  subsections?: ChangeSection[];  // 하위 섹션들
}

export interface ChangelogVersion {
  id: string;
  date?: string;
  channel?: 'stable' | 'beta' | 'alpha' | 'rc';
  summary?: string;
  commit?: string;
  compareUrl?: string;
  entries: ChangeItem[];
  sections?: ChangeSection[];
  sourceFile: string;
}

export interface ChangelogFilters {
  q?: string;
  type?: ChangeType;
  channel?: 'stable' | 'beta' | 'alpha' | 'rc';
}

export interface ChangelogDiff {
  added: ChangeItem[];
  removed: ChangeItem[];
  changed: {
    from: ChangeItem;
    to: ChangeItem;
  }[];
}

export interface ChangelogDiffRequest {
  oldVersion: string;
  newVersion: string;
}

// 변경 타입별 설정
export const ChangeTypeConfig: Record<ChangeType, {
  label: string;
  color: string;
  bgColor: string;
  icon: string;
}> = {
  added: {
    label: '새로 추가',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 border-emerald-200',
    icon: '✨'
  },
  changed: {
    label: '변경',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50 border-blue-200',
    icon: '🔄'
  },
  fixed: {
    label: '수정',
    color: 'text-green-700',
    bgColor: 'bg-green-50 border-green-200',
    icon: '🐛'
  },
  removed: {
    label: '제거',
    color: 'text-red-700',
    bgColor: 'bg-red-50 border-red-200',
    icon: '🗑️'
  },
  security: {
    label: '보안',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50 border-orange-200',
    icon: '🔒'
  },
  deprecated: {
    label: '지원 중단',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50 border-yellow-200',
    icon: '⚠️'
  },
  breaking: {
    label: '주요 변경',
    color: 'text-red-700',
    bgColor: 'bg-red-50 border-red-200',
    icon: '💥'
  },
  misc: {
    label: '기타',
    color: 'text-gray-700',
    bgColor: 'bg-gray-50 border-gray-200',
    icon: '📝'
  },
  improved: {
    label: '개선',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50 border-blue-200',
    icon: '📈'
  }
};

// 채널별 설정
export const ChannelConfig: Record<string, {
  label: string;
  color: string;
  bgColor: string;
}> = {
  stable: {
    label: 'Stable',
    color: 'text-green-700',
    bgColor: 'bg-green-100'
  },
  beta: {
    label: 'Beta',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100'
  },
  alpha: {
    label: 'Alpha',
    color: 'text-purple-700',
    bgColor: 'bg-purple-100'
  },
  rc: {
    label: 'RC',
    color: 'text-orange-700',
    bgColor: 'bg-orange-100'
  }
};