import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Edit2, Trash2, MoreVertical, Brain, Calendar } from 'lucide-react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { EditProjectModal } from './EditProjectModal';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import type { Project } from '../lib/api';

interface ProjectCardProps {
  project: Project;
  onUpdated: () => void;
  onDeleted: () => void;
}

// 동적 정렬 그리드 애니메이션 설정
const ANIMATION_CONFIG = {
  duration: 0.3,
  hoverDuration: 0.08
};

// 날짜 포맷팅 함수 (컨텍스트 카드와 동일한 로직)
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return '1 day';
  if (diffDays < 7) return `${diffDays} days`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks`;
  return `${Math.floor(diffDays / 30)} months`;
};


export function ProjectCard({ project, onUpdated, onDeleted }: ProjectCardProps) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // 실제 컨텍스트 개수 또는 fallback 값 사용
  const contextCount = useMemo(() => {
    // API에서 가져온 실제 컨텍스트 개수가 있으면 사용
    if (project.contextCount !== undefined) {
      return project.contextCount;
    }
    
    // 로딩 중이거나 데이터가 없는 경우 프로젝트 ID 기반 고정값 사용 (fallback)
    const hash = project.id.split('-').reduce((acc, chunk) => {
      return acc + parseInt(chunk.slice(0, 8), 16);
    }, 0);
    
    return (hash % 15) + 1;
  }, [project.id, project.contextCount]);

  const handleCardClick = () => {
    // 드롭다운이 열려있을 때는 카드 클릭을 무시
    if (dropdownOpen) {
      return;
    }
    
    // 컨텍스트 페이지로 이동하면서 프로젝트 필터 설정
    navigate(`/contexts?project=${project.id}`);
  };

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleDropdownOpenChange = (open: boolean) => {
    setDropdownOpen(open);
  };

  const closeDropdown = () => {
    setDropdownOpen(false);
  };

  return (
    <>
      <motion.div
        initial="hidden"
        animate="visible"
        exit="exit"
        whileHover="hover"
        variants={{
          hidden: {
            opacity: 0
          },
          visible: {
            opacity: 1,
            transition: {
              duration: ANIMATION_CONFIG.duration,
              ease: [0.23, 1, 0.32, 1]
            }
          },
          exit: {
            opacity: 0,
            transition: {
              duration: ANIMATION_CONFIG.duration * 0.5,
              ease: "easeIn"
            }
          },
          hover: {
            scale: 1.02,
            y: -4,
            rotate: -1,
            transition: {
              duration: ANIMATION_CONFIG.hoverDuration,
              ease: "easeOut"
            }
          }
        }}
        className="group relative bg-gradient-to-br from-emerald-50/80 to-emerald-100/40 rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(5,150,105,0.12)] border border-emerald-200/30 backdrop-blur-sm cursor-pointer transition-all duration-300"
        onClick={handleCardClick}
      >
        {/* Inner glow effect */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-600/5 to-emerald-700/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="relative flex flex-col h-full z-10">
          {/* Hamburger Menu - positioned at very top right */}
          <div className={`absolute -top-1 -right-1 transform transition-all duration-150 ease-out z-20 ${
            dropdownOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}>
            <DropdownMenu open={dropdownOpen} onOpenChange={handleDropdownOpenChange}>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleMenuClick}
                  className="h-8 w-8 p-0 bg-transparent hover:bg-transparent border-0 rounded-full"
                >
                  <MoreVertical className="w-4 h-4 text-gray-600 hover:text-gray-800 transition-colors duration-150" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-44 bg-white shadow-[0_8px_30px_rgba(5,150,105,0.12)] border border-emerald-200/30 rounded-2xl p-2 backdrop-blur-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenuItem
                  className="cursor-pointer rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 focus:bg-emerald-50 focus:text-emerald-700 focus-visible:bg-emerald-50 focus-visible:text-emerald-700 focus:outline-none focus-visible:outline-none transition-all duration-150"
                  onSelect={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    closeDropdown();
                    setEditOpen(true);
                  }}
                  data-testid="project-edit-menu"
                >
                  <Edit2 className="w-4 h-4 mr-3" />
                  수정
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 focus:bg-red-50 focus:text-red-700 focus-visible:bg-red-50 focus-visible:text-red-700 focus:outline-none focus-visible:outline-none transition-all duration-150"
                  onSelect={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    closeDropdown();
                    setDeleteOpen(true);
                  }}
                  data-testid="project-delete-menu"
                >
                  <Trash2 className="w-4 h-4 mr-3" />
                  삭제
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Content */}
          <div className="flex flex-col h-full">
            {/* Project Name */}
            <h3 className="font-semibold text-gray-900 group-hover:text-emerald-700 transition-all duration-300 line-clamp-2 mb-1">
              {project.name}
            </h3>
            
            {/* Project Description - flexible space */}
            <div className="flex-1 mb-3">
              {project.description ? (
                <p className="text-xs text-gray-500 group-hover:text-gray-600 transition-all duration-300 line-clamp-3 leading-relaxed">
                  {project.description}
                </p>
              ) : (
                <p className="text-xs text-gray-400 italic group-hover:text-gray-500 transition-all duration-300">
                  프로젝트 설명이 없습니다.
                </p>
              )}
            </div>

            {/* Tags - hover to show all tags */}
            <div className="mb-3 relative">
              {(() => {
                // 실제 DB에 저장된 태그만 표시
                const tags = project.tags || [];
                
                // 태그가 있는 경우에만 표시
                if (tags.length === 0) {
                  return null;
                }
                
                // 한 줄 표시를 위한 태그 개수 계산 (더 보수적으로)
                const calculateOptimalTagCount = (tags: string[]) => {
                  if (tags.length <= 2) return tags.length;
                  
                  // 평균 태그 길이 계산
                  const avgLength = tags.reduce((sum, tag) => sum + tag.length, 0) / tags.length;
                  
                  // 한 줄 유지를 위해 더 보수적인 개수 결정
                  if (avgLength <= 3) return Math.min(4, tags.length);      // 매우 짧은 태그: 4개
                  if (avgLength <= 6) return Math.min(3, tags.length);      // 짧은 태그: 3개  
                  if (avgLength <= 10) return Math.min(2, tags.length);     // 보통 태그: 2개
                  return Math.min(2, tags.length);                          // 긴 태그: 2개
                };
                
                const visibleCount = calculateOptimalTagCount(tags);
                const hasHiddenTags = tags.length > visibleCount;
                
                return (
                  <>
                    {/* 기본 상태: 한 줄 제한 */}
                    <div className="group-hover:hidden flex gap-1.5 items-center justify-start overflow-hidden">
                      {tags.slice(0, visibleCount).map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center text-xs px-2 py-1 rounded-full font-medium transition-all duration-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 max-w-[120px] truncate flex-shrink-0"
                          title={tag}
                        >
                          {tag}
                        </span>
                      ))}
                      {hasHiddenTags && (
                        <span
                          className="inline-flex items-center text-xs px-2 py-1 rounded-full font-medium transition-all duration-300 bg-gray-100 text-gray-600 hover:bg-gray-200 flex-shrink-0"
                          title={`그 외 ${tags.length - visibleCount}개 태그: ${tags.slice(visibleCount).join(', ')}`}
                        >
                          +{tags.length - visibleCount}
                        </span>
                      )}
                    </div>
                    
                    {/* 호버 상태: 모든 태그 표시 */}
                    <div className="hidden group-hover:flex flex-wrap gap-1.5 items-center justify-start transition-all duration-300">
                      {tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center text-xs px-2 py-1 rounded-full font-medium transition-all duration-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 shadow-sm max-w-[120px] truncate"
                          title={tag}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Footer - similar to context card */}
            <div className="flex items-center justify-between pt-3 mt-auto border-t border-emerald-200/30">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Calendar className="w-3 h-3" />
                <span>Created {formatDate(project.created_at)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="
                  bg-gradient-to-r from-emerald-500 to-emerald-600
                  text-white text-xs font-semibold
                  px-2.5 py-1 rounded-full
                  shadow-sm
                  group-hover:shadow-md group-hover:scale-105
                  transition-all duration-300
                  flex items-center gap-1
                ">
                  <Brain className="w-3 h-3" />
                  <span>{contextCount}</span>
                  {project.contextCount === undefined && (
                    <div className="w-1 h-1 bg-white/60 rounded-full animate-pulse" 
                         title="컨텍스트 개수 로딩 중..." />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      {/* Modals rendered once per card to allow controlled open and to ensure dropdown closes */}
      <EditProjectModal
        project={project}
        onSuccess={() => {
          setEditOpen(false);
          onUpdated();
        }}
        onModalOpen={closeDropdown}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <DeleteProjectDialog
        project={project}
        onSuccess={() => {
          setDeleteOpen(false);
          onDeleted();
        }}
        onModalOpen={closeDropdown}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}