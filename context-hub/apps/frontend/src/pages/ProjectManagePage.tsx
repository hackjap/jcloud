import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderOpen, Plus, Search, SortAsc, SortDesc, AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import { FilterButton } from '../components/ui/filter-button';
import { ActionButton } from '../components/ui/action-button';
import { useProjects } from '../hooks/useProjects';
import { ProjectCard } from '../components/ProjectCard';
import { CreateProjectModal } from '../components/CreateProjectModal';

// 동적 정렬 그리드 애니메이션 설정
const ANIMATION_CONFIG = {
  duration: 0.3,
  staggerDelay: 0.03,
  containerDelay: 0.05,
  hoverDuration: 0.15
};


export function ProjectManagePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const { projects, loading, error, refetch } = useProjects({
    sortOptions: {
      sortBy: 'created_at', // 프로젝트 생성순 정렬
      sortOrder: sortOrder
    }
  });



  // 검색 필터링
  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (project.description && project.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleProjectCreated = () => {
    refetch();
  };

  const handleProjectUpdated = () => {
    refetch();
    // toast는 다이얼로그에서 처리되므로 여기서는 제거
  };

  const handleProjectDeleted = () => {
    refetch();
    // toast는 다이얼로그에서 처리되므로 여기서는 제거
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-6">
        <motion.div 
          className="
            bg-gradient-to-br from-white to-gray-50/50
            border border-gray-200/60
            rounded-3xl p-12
            shadow-[0_10px_40px_rgba(0,0,0,0.06)]
            hover:shadow-[0_15px_50px_rgba(0,0,0,0.1)]
            max-w-lg w-full
            text-center
            backdrop-blur-sm
            transition-all duration-500
          "
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <div className="relative">
            {/* 내부 글로우 효과 */}
            <div className="absolute -inset-2 bg-gradient-to-r from-red-500/10 to-orange-500/10 rounded-3xl opacity-50" />
            
            <div className="relative">
              {/* 아이콘 영역 */}
              <motion.div 
                className="
                  w-20 h-20 mx-auto mb-6
                  bg-gradient-to-br from-red-500 to-red-600
                  rounded-2xl
                  flex items-center justify-center
                  shadow-[0_8px_30px_rgba(239,68,68,0.25)]
                "
                animate={{ 
                  rotate: [0, -3, 3, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <AlertTriangle className="w-10 h-10 text-white" />
              </motion.div>

              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                시스템 오류가 발생했습니다
              </h2>
              
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                {error}
              </p>
              
              <motion.button
                onClick={refetch}
                className="
                  group relative overflow-hidden
                  bg-gradient-to-r from-primary-600 via-primary-600 to-primary-700
                  hover:from-primary-700 hover:via-primary-700 hover:to-primary-800
                  text-white font-semibold
                  px-8 py-4 rounded-xl
                  shadow-[0_4px_20px_rgba(5,150,105,0.3)]
                  hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)]
                  transform hover:scale-[1.02]
                  transition-all duration-300
                  border border-primary-500/20
                  before:absolute before:inset-0 
                  before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
                  before:translate-x-[-100%] hover:before:translate-x-[100%]
                  before:transition-transform before:duration-700
                "
                whileTap={{ scale: 0.98 }}
              >
                <span className="relative z-10 flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                  다시 시도
                </span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-4">
        {/* 헤더 섹션 */}
        <motion.div 
          className="mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="flex items-center justify-between py-2">
            {/* 제목 */}
            <motion.div 
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
            >
              <FolderOpen className="w-7 h-7 text-emerald-600" />
              <h1 className="text-4xl font-bold text-gray-900">Projects</h1>
            </motion.div>

            {/* 액션 영역 */}
            <motion.div 
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            >
              {/* 검색 필터 */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 h-8 w-64 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-0 focus:border-gray-300 transition-colors duration-150 placeholder:text-gray-400"
                />
              </div>

              {/* 정렬 필터 */}
              <FilterButton
                disabled={loading}
                onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                aria-label={`정렬 순서: ${sortOrder === 'desc' ? '최신순' : '오래된순'}`}
                variant="toggle"
              >
                {sortOrder === 'desc' ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
                <span>{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
              </FilterButton>

              {/* 프로젝트 생성 버튼 - Context Hub 시그니처 스타일 */}
              <CreateProjectModal
                trigger={
                  <ActionButton
                    onClick={() => {}}
                    icon={Plus}
                    iconAnimation="rotate-90"
                    hideTextOnMobile
                    aria-label="새 프로젝트 추가"
                  >
                    New Project
                  </ActionButton>
                }
                onSuccess={handleProjectCreated}
              />
            </motion.div>
          </div>
        </motion.div>

        {/* 메인 콘텐츠 */}
        <motion.div 
          className="relative"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
        >
          {loading ? (
            // 로딩 스켈레톤
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-2xl p-6 animate-pulse"
                >
                  <div className="h-6 bg-gray-300 rounded mb-2" />
                  <div className="h-4 bg-gray-200 rounded mb-4" />
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    <div className="h-5 w-16 bg-gray-200 rounded" />
                    <div className="h-5 w-12 bg-gray-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            // 빈 상태
            <div className="flex items-center justify-center py-20">
              {searchQuery ? (
                <motion.div 
                  className="
                    bg-gradient-to-br from-white to-gray-50/50
                    border border-gray-200/60
                    rounded-3xl p-12
                    shadow-[0_8px_30px_rgba(0,0,0,0.04)]
                    hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)]
                    max-w-xl w-full
                    text-center
                    backdrop-blur-sm
                    transition-all duration-500
                    hover:scale-[1.01]
                  "
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                >
                  <div className="relative">
                    {/* 내부 글로우 효과 */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-primary-600/5 to-primary-700/5 rounded-3xl" />
                    
                    <div className="relative">
                      {/* 검색 아이콘 영역 */}
                      <motion.div 
                        className="
                          w-20 h-20 mx-auto mb-6
                          bg-gradient-to-br from-gray-100 to-gray-200
                          rounded-2xl
                          flex items-center justify-center
                          shadow-inner
                        "
                        animate={{ 
                          scale: [1, 1.05, 1],
                          rotate: [0, -2, 2, 0]
                        }}
                        transition={{ 
                          duration: 3,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      >
                        <Search className="w-10 h-10 text-gray-400" />
                      </motion.div>

                      <h3 className="text-2xl font-bold text-gray-900 mb-4">
                        검색 결과가 없습니다
                      </h3>
                      
                      <p className="text-lg text-gray-500 mb-6 leading-relaxed">
                        <span className="
                          inline-block px-3 py-1 
                          bg-gradient-to-r from-primary-100 to-primary-50
                          text-primary-700 font-medium
                          rounded-xl border border-primary-200/50
                          shadow-sm
                        ">
                          "{searchQuery}"
                        </span>
                        와 일치하는 프로젝트가 없습니다.
                      </p>
                      
                      <motion.button
                        onClick={() => setSearchQuery('')}
                        className="
                          group relative overflow-hidden
                          bg-gradient-to-r from-gray-600 via-gray-600 to-gray-700
                          hover:from-primary-600 hover:via-primary-600 hover:to-primary-700
                          text-white font-semibold
                          px-8 py-3 rounded-xl
                          shadow-[0_4px_20px_rgba(0,0,0,0.15)]
                          hover:shadow-[0_6px_25px_rgba(5,150,105,0.25)]
                          transform hover:scale-[1.02]
                          transition-all duration-300
                          border border-gray-500/20
                          hover:border-primary-500/20
                          before:absolute before:inset-0 
                          before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
                          before:translate-x-[-100%] hover:before:translate-x-[100%]
                          before:transition-transform before:duration-700
                        "
                        whileTap={{ scale: 0.98 }}
                      >
                        <span className="relative z-10 flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                          검색 초기화
                        </span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  className="
                    bg-gradient-to-br from-gray-50 to-white
                    border border-gray-100/50
                    rounded-3xl p-16
                    shadow-[0_10px_40px_rgba(0,0,0,0.03)]
                    hover:shadow-[0_15px_50px_rgba(0,0,0,0.06)]
                    max-w-2xl w-full
                    text-center
                    backdrop-blur-sm
                    transition-all duration-500
                    hover:scale-[1.01]
                  "
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                >
                  <div className="relative">
                    {/* 내부 글로우 효과 */}
                    <div className="absolute -inset-2 bg-gradient-to-r from-primary-600/3 to-primary-700/3 rounded-3xl" />
                    
                    <div className="relative">
                      {/* 아이콘 영역 */}
                      <motion.div 
                        className="
                          w-28 h-28 mx-auto mb-8
                          bg-gradient-to-br from-emerald-500 to-emerald-600
                          rounded-3xl
                          flex items-center justify-center
                          shadow-[0_12px_40px_rgba(16,185,129,0.3)]
                          relative
                          overflow-hidden
                          ring-4 ring-emerald-100/20
                        "
                        animate={{ 
                          scale: [1, 1.05, 1],
                          rotate: [0, -1, 1, 0]
                        }}
                        transition={{ 
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      >
                        {/* 내부 광택 효과 */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent rounded-3xl" />
                        
                        {/* Sparkle 효과 */}
                        <motion.div
                          className="absolute top-2 right-2 w-3 h-3 bg-white rounded-full opacity-80"
                          animate={{
                            opacity: [0.4, 1, 0.4],
                            scale: [0.8, 1.3, 0.8]
                          }}
                          transition={{
                            duration: 2,
                            repeat: Infinity,
                            delay: 0.5
                          }}
                        />
                        <motion.div
                          className="absolute bottom-4 left-3 w-2 h-2 bg-white rounded-full opacity-60"
                          animate={{
                            opacity: [0.3, 0.9, 0.3],
                            scale: [0.5, 1.2, 0.5]
                          }}
                          transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            delay: 1
                          }}
                        />
                        
                        <FolderOpen className="w-14 h-14 text-white drop-shadow-lg relative z-10" />
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                      >
                        <h3 className="text-4xl font-bold text-gray-900 mb-6">
                          <span className="text-primary-600">Context Hub</span>와 함께
                          <br />
                          <span>첫 번째 프로젝트를 시작하세요</span>
                        </h3>
                        
                        <p className="text-xl text-gray-600 mb-10 leading-relaxed max-w-lg mx-auto">
                          AI 협업을 위한 지능형 지식 베이스를 구축하고, 
                          프로젝트별로 체계적으로 관리해보세요.
                        </p>
                      </motion.div>
                      
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.5 }}
                      >
                        <CreateProjectModal
                          trigger={
                            <motion.button
                              className="
                                group relative overflow-hidden
                                bg-gradient-to-r from-primary-600 via-primary-600 to-primary-700
                                hover:from-primary-700 hover:via-primary-700 hover:to-primary-800
                                text-white font-bold text-lg
                                px-12 py-5 rounded-2xl
                                shadow-[0_8px_30px_rgba(5,150,105,0.3)]
                                hover:shadow-[0_12px_40px_rgba(5,150,105,0.4)]
                                transform hover:scale-[1.02] hover:-rotate-1
                                transition-all duration-400
                                border border-primary-500/20
                                before:absolute before:inset-0 
                                before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent
                                before:translate-x-[-100%] hover:before:translate-x-[100%]
                                before:transition-transform before:duration-800
                              "
                              whileTap={{ scale: 0.98 }}
                              onClick={() => {}}
                              aria-label="새 프로젝트 생성"
                            >
                              <span className="relative z-10 flex items-center gap-4">
                                <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" />
                                첫 번째 프로젝트 만들기
                                <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
                              </span>
                            </motion.button>
                          }
                          onSuccess={handleProjectCreated}
                        />
                        
                        <motion.p 
                          className="text-sm text-gray-400 mt-6"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 1 }}
                        >
                          프로젝트를 생성하면 관련 컨텍스트를 체계적으로 관리할 수 있습니다
                        </motion.p>
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          ) : (
            // 프로젝트 그리드
            <AnimatePresence mode="wait">
              <motion.div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: ANIMATION_CONFIG.duration,
                      delay: 0.1,
                      staggerChildren: ANIMATION_CONFIG.staggerDelay,
                      delayChildren: ANIMATION_CONFIG.containerDelay + 0.1
                    }
                  },
                  exit: {
                    opacity: 0,
                    y: -10,
                    transition: {
                      duration: ANIMATION_CONFIG.duration * 0.5,
                      staggerChildren: ANIMATION_CONFIG.staggerDelay,
                      staggerDirection: -1
                    }
                  }
                }}
              >
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onUpdated={handleProjectUpdated}
                    onDeleted={handleProjectDeleted}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </motion.div>

      </div>
    </div>
  );
}