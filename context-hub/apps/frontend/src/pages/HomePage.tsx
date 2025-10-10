import { useState, useEffect } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { Button } from '../components/ui/button';

import { HeroSection } from '../components/HeroSection';
import { ScrollIndicator } from '../components/ScrollIndicator';
import { ContextTable } from '../components/ContextTable';
import { CreateProjectModal } from '../components/CreateProjectModal';
import { useProjects } from '../hooks/useProjects';
import { useScrollSnap } from '../hooks/useScrollSnap';
import { UseCasesSection } from '../components/UseCasesSection';
import { useWorkspaceState } from '../lib/workspaceContext';

export function HomePage() {
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [totalContexts, setTotalContexts] = useState<number>(0);
  const { projects, loading: loadingProjects, refetch } = useProjects();
  const scrollContainerRef = useScrollSnap({ threshold: 100, debounceMs: 200 });
  const { selectedWorkspace } = useWorkspaceState();

  // 워크스페이스 변경 시 프로젝트 선택 초기화
  useEffect(() => {
    setSelectedProject('all');
  }, [selectedWorkspace?.id]);

  // 프로젝트 목록 로드 후 선택된 프로젝트 유효성 검사
  useEffect(() => {
    if (!loadingProjects && projects.length > 0) {
      // 선택된 프로젝트가 존재하지 않는 경우 'all'로 변경
      if (selectedProject !== 'all') {
        const projectExists = projects.some(
          project => project.id === selectedProject
        );
        if (!projectExists) {
          setSelectedProject('all');
        }
      }
    }
  }, [projects, loadingProjects, selectedProject]);

  // 선택된 프로젝트가 보이도록 스크롤 조정
  useEffect(() => {
    if (selectedProject && selectedProject !== 'all') {
      const container = document.getElementById('project-tabs-scroll');
      const selectedButton = document.querySelector(
        `[data-home-project-id="${selectedProject}"]`
      );

      if (container && selectedButton) {
        const containerRect = container.getBoundingClientRect();
        const buttonRect = selectedButton.getBoundingClientRect();

        // 버튼이 컨테이너 밖에 있으면 스크롤
        if (
          buttonRect.left < containerRect.left ||
          buttonRect.right > containerRect.right
        ) {
          selectedButton.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'center',
          });
        }
      }
    }
  }, [selectedProject, projects]);

  return (
    <main ref={scrollContainerRef} className="landing-page-scroll-container">
      <section className="landing-page-section is-hero">
        <HeroSection />
      </section>
      <section className="landing-page-section bg-white relative">
        <div className="container mx-auto max-w-7xl px-8 py-6 md:py-8 h-full flex flex-col" data-context-section>
          {/* 섹션 제목 */}
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              등록된 컨텍스트 둘러보기
            </h2>
            <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto">
              프로젝트별로 정리된 문서들을 탐색해보세요
            </p>
          </div>

        {/* 프로젝트 탭 - 스크롤 가능한 디자인 */}
        <div className="flex flex-col space-y-5">
          {/* 프로젝트 필터 - 스크롤 컨테이너 */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-4 max-w-full">
              {/* 좌측 스크롤 버튼 */}
              <button
                onClick={() => {
                  const container = document.getElementById('project-tabs-scroll');
                  if (container) {
                    container.scrollBy({ left: -300, behavior: 'smooth' });
                  }
                }}
                className="hidden lg:flex flex-shrink-0 w-10 h-10 rounded-full bg-white border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 items-center justify-center text-gray-400 hover:text-emerald-600 transition-all duration-200 shadow-sm"
                aria-label="이전 프로젝트들 보기"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* 스크롤 가능한 프로젝트 탭 영역 */}
              <div
                id="project-tabs-scroll"
                className="flex items-center gap-3 overflow-x-auto scrollbar-hide scroll-smooth max-w-4xl"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
                onWheel={e => {
                  // 마우스 휠로 가로 스크롤
                  if (e.deltaY !== 0) {
                    e.preventDefault();
                    e.currentTarget.scrollBy({
                      left: e.deltaY > 0 ? 150 : -150,
                      behavior: 'smooth',
                    });
                  }
                }}
              >
                <button
                  onClick={() => setSelectedProject('all')}
                  className={`flex-shrink-0 px-10 py-4 rounded-full text-lg font-medium transition-all duration-300 ${
                    selectedProject === 'all'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-emerald-300 hover:text-emerald-600 shadow-sm'
                  }`}
                >
                  ALL
                </button>

                {loadingProjects ? (
                  <div className="flex items-center space-x-3 px-10 py-4 flex-shrink-0">
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-lg text-gray-500">Loading...</span>
                  </div>
                ) : (
                  projects.map(project => (
                    <button
                      key={project.id}
                      onClick={() => setSelectedProject(project.id)}
                      data-home-project-id={project.id}
                      className={`flex-shrink-0 px-10 py-4 rounded-full text-lg font-medium transition-all duration-300 whitespace-nowrap ${
                        selectedProject === project.id
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                          : 'bg-white text-gray-600 border border-gray-200 hover:border-emerald-300 hover:text-emerald-600 shadow-sm'
                      }`}
                    >
                      {project.name.toUpperCase()}
                    </button>
                  ))
                )}
              </div>

              {/* 우측 스크롤 버튼 */}
              <button
                onClick={() => {
                  const container = document.getElementById('project-tabs-scroll');
                  if (container) {
                    container.scrollBy({ left: 300, behavior: 'smooth' });
                  }
                }}
                className="hidden lg:flex flex-shrink-0 w-10 h-10 rounded-full bg-white border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 items-center justify-center text-gray-400 hover:text-emerald-600 transition-all duration-200 shadow-sm"
                aria-label="다음 프로젝트들 보기"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <ContextTable 
              selectedProject={selectedProject} 
              onContextCountChange={setTotalContexts}
            />
          </div>
        </div>
        </div>
        <ScrollIndicator />
      </section>
      <UseCasesSection />
    </main>
  );
}
