import React from 'react';
import { LucideIcon, FileText, Search, Plus, AlertCircle, Sparkles, ArrowRight, Brain } from 'lucide-react';
import { Button } from './ui/button';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionButton?: {
    text: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'destructive';
  };
  className?: string;
}

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  actionButton,
  className = "" 
}: EmptyStateProps) {
  return (
    <motion.div 
      className={`text-center py-20 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
    >
      {/* Context Hub 시그니처 카드 컨테이너 */}
      <div className="
        relative max-w-2xl mx-auto
        bg-gradient-to-br from-white via-white to-gray-50/50
        border border-gray-200/60
        rounded-3xl p-12
        shadow-[0_20px_60px_rgba(0,0,0,0.08)]
        backdrop-blur-sm
      ">
        {/* 내부 글로우 효과 */}
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-3xl opacity-5" />
        
        <div className="relative">
          {/* 시그니처 아이콘 컨테이너 */}
          <motion.div 
            className="
              w-24 h-24 rounded-2xl mx-auto mb-8
              bg-gradient-to-br from-emerald-600 to-emerald-700
              flex items-center justify-center
              shadow-[0_8px_30px_rgba(5,150,105,0.3)]
              relative overflow-hidden
            "
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* 셔머 효과 */}
            <div className="
              absolute inset-0 
              bg-gradient-to-r from-transparent via-white/20 to-transparent
              translate-x-[-100%] animate-[shimmer_2s_ease-in-out_infinite]
            " />
            
            <Icon className="w-12 h-12 text-white relative z-10" />
          </motion.div>
          
          {/* 제목 */}
          <motion.h3 
            className="text-3xl font-bold text-gray-900 mb-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {title}
          </motion.h3>
          
          {/* 설명 */}
          <motion.p 
            className="text-lg text-gray-600 mb-10 max-w-lg mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            {description}
          </motion.p>
          
          {/* 액션 버튼 */}
          {actionButton && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
            >
              <Button
                onClick={actionButton.onClick}
                className="
                  group relative overflow-hidden
                  bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700
                  hover:from-emerald-700 hover:via-emerald-700 hover:to-emerald-800
                  text-white font-semibold
                  px-8 py-4 rounded-2xl text-lg
                  shadow-[0_8px_30px_rgba(5,150,105,0.4)]
                  hover:shadow-[0_12px_40px_rgba(5,150,105,0.5)]
                  transform hover:scale-[1.02] hover:-rotate-1
                  transition-all duration-300
                  border border-emerald-500/20
                  before:absolute before:inset-0 
                  before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
                  before:translate-x-[-100%] hover:before:translate-x-[100%]
                  before:transition-transform before:duration-700
                "
              >
                <span className="relative z-10 flex items-center gap-3">
                  <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                  {actionButton.text}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                </span>
              </Button>
            </motion.div>
          )}
        </div>
      </div>

      {/* 장식 요소들 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-20 h-20 bg-emerald-200/20 rounded-full blur-xl" />
        <div className="absolute bottom-20 right-10 w-32 h-32 bg-blue-200/20 rounded-full blur-xl" />
        <div className="absolute top-40 right-20 w-16 h-16 bg-purple-200/20 rounded-full blur-xl" />
      </div>
    </motion.div>
  );
}

// 컨텍스트별 헬퍼 컴포넌트들
export const EmptyContexts = ({ onCreateContext }: { onCreateContext?: () => void }) => {
  const navigate = useNavigate();
  
  const handleCreateContext = () => {
    if (onCreateContext) {
      onCreateContext();
    } else {
      navigate('/upload');
    }
  };

  return (
    <EmptyState
      icon={Brain}
      title="컨텍스트 허브를 시작해보세요"
      description="아직 등록된 컨텍스트가 없습니다. AI와 협업할 때 필요한 지식과 문서를 업로드하여 Context Hub의 힘을 경험해보세요."
      actionButton={{
        text: "첫 번째 컨텍스트 만들기",
        onClick: handleCreateContext
      }}
    />
  );
};

export const NoSearchResults = ({ searchQuery }: { searchQuery: string }) => (
  <EmptyState
    icon={Search}
    title="검색 결과를 찾을 수 없습니다."
    description={`"${searchQuery}"에 대한 검색 결과가 없습니다. 다른 키워드로 시도해보시거나 필터를 조정해보세요.`}
  />
);

export const EmptyProjectContexts = ({ 
  projectName, 
  onCreateContext 
}: { 
  projectName: string;
  onCreateContext?: () => void;
}) => {
  const navigate = useNavigate();
  
  const handleCreateContext = () => {
    if (onCreateContext) {
      onCreateContext();
    } else {
      navigate('/upload');
    }
  };

  return (
    <EmptyState
      icon={Brain}
      title={`${projectName}에 컨텍스트가 없습니다`}
      description="이 프로젝트에는 아직 연결된 컨텍스트가 없습니다. 프로젝트와 관련된 문서나 지식을 추가하여 AI 협업을 시작해보세요."
      actionButton={{
        text: "컨텍스트 추가하기",
        onClick: handleCreateContext
      }}
    />
  );
};

export const EmptyFilteredContexts = ({ 
  hasActiveFilters,
  onClearFilters
}: { 
  hasActiveFilters: boolean;
  onClearFilters?: () => void;
}) => {
  if (hasActiveFilters) {
    return (
      <EmptyState
        icon={Search}
        title="필터 조건에 맞는 컨텍스트가 없습니다."
        description="현재 설정된 필터 조건에 해당하는 컨텍스트를 찾을 수 없습니다. 필터를 조정하거나 초기화해보세요."
        actionButton={onClearFilters ? {
          text: "필터 초기화",
          onClick: onClearFilters,
          variant: "outline" as const
        } : undefined}
      />
    );
  }

  return (
    <EmptyState
      icon={Brain}
      title="컨텍스트를 준비 중입니다."
      description="잠시만 기다려주세요. 컨텍스트 목록을 불러오고 있습니다."
    />
  );
};

export const ErrorState = ({ onRetry }: { onRetry?: () => void }) => (
  <EmptyState
    icon={AlertCircle}
    title="문제가 발생했습니다."
    description="컨텍스트를 불러오는 중 오류가 발생했습니다. 네트워크 연결을 확인하고 다시 시도해주세요."
    actionButton={onRetry ? {
      text: "다시 시도",
      onClick: onRetry,
      variant: "outline" as const
    } : undefined}
  />
); 