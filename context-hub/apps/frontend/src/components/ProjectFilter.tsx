import React from 'react';
import { Check, Filter, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Project } from '../types';

// 프로젝트별 고유 색상 생성 함수 (랜덤처럼 보이되, id 기반으로 안정적 분배)
const getProjectColor = (projectId: string): string => {
  // 해시 계산
  let hash = 0;
  for (let i = 0; i < projectId.length; i++) {
    hash = projectId.charCodeAt(i) + ((hash << 5) - hash);
  }
  // 골든 앵글(137.508°) 이용해 색상 고르게 분산
  const hue = (Math.abs(hash) * 137.508) % 360;
  const saturation = 65; // 생동감 있는 채도
  const lightness = 50; // 가독성 좋은 명도
  return `hsl(${hue}deg ${saturation}% ${lightness}%)`;
};

interface ProjectFilterProps {
  projects: Project[];
  selectedProjectIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
}

export function ProjectFilter({
  projects,
  selectedProjectIds,
  onSelectionChange,
}: ProjectFilterProps) {
  const [open, setOpen] = React.useState(false);

  // None 버킷이 존재하면 최상단에 노출되도록 정렬
  const hasNoneBucket = projects.some(p => p.id === 'none');
  const normalizedProjects = hasNoneBucket
    ? [
        ...projects.filter(p => p.id === 'none'),
        ...projects.filter(p => p.id !== 'none'),
      ]
    : projects;

  const handleSelectAll = () => {
    if (selectedProjectIds.length === normalizedProjects.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(normalizedProjects.map(p => p.id));
    }
  };

  const handleSelectProject = (projectId: string) => {
    if (selectedProjectIds.includes(projectId)) {
      onSelectionChange(selectedProjectIds.filter(id => id !== projectId));
    } else {
      onSelectionChange([...selectedProjectIds, projectId]);
    }
  };

  const selectedCount = selectedProjectIds.length;
  const totalCount = normalizedProjects.length;
  const hasActiveFilters = selectedCount > 0 && selectedCount < totalCount;

  // 선택된 프로젝트 수에 따른 동적 너비 계산
  const getButtonWidth = () => {
    if (!hasActiveFilters && selectedCount !== totalCount) return 'auto';
    if (selectedCount === 1) return 'min-w-[140px]';
    if (selectedCount === 2) return 'min-w-[200px]';
    if (selectedCount >= 3) return 'min-w-[180px]';
    return 'min-w-[120px]';
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={`gap-2 border-slate-200 hover:bg-slate-50 relative ${getButtonWidth()} ${
            hasActiveFilters
              ? 'border-blue-300 bg-blue-50 hover:bg-blue-100'
              : ''
          }`}
        >
          <Filter
            className={`w-4 h-4 ${hasActiveFilters ? 'text-blue-600' : ''}`}
          />
          <span className={hasActiveFilters ? 'text-blue-700 font-medium' : ''}>
            Projects
          </span>

          {/* 선택된 프로젝트명 색상 배지로 표시 */}
          {hasActiveFilters && (
            <div className="flex items-center gap-1 ml-2 flex-1 min-w-0">
              {selectedCount === 1 ? (
                // 1개 선택시: 프로젝트명 전체 표시
                (() => {
                  const project = projects.find(
                    p => p.id === selectedProjectIds[0]
                  );
                  const projectColor = getProjectColor(selectedProjectIds[0]);
                  return (
                    <Badge
                      variant="secondary"
                      className="h-5 px-2 text-xs font-medium text-white max-w-[140px] truncate"
                      style={{
                        backgroundColor: projectColor,
                        borderColor: projectColor,
                      }}
                      title={project?.name}
                    >
                      {project?.name}
                    </Badge>
                  );
                })()
              ) : selectedCount === 2 ? (
                // 2개 선택시: 두 개의 색상 배지
                projects
                  .filter(p => selectedProjectIds.includes(p.id))
                  .map(project => {
                    const projectColor = getProjectColor(project.id);
                    return (
                      <Badge
                        key={project.id}
                        variant="secondary"
                        className="h-5 px-1.5 text-xs font-medium text-white max-w-[80px] truncate"
                        style={{
                          backgroundColor: projectColor,
                          borderColor: projectColor,
                        }}
                        title={project.name}
                      >
                        {project.name}
                      </Badge>
                    );
                  })
              ) : (
                // 3개 이상: 첫 번째 프로젝트 배지 + 개수 배지
                <>
                  {(() => {
                    const project = projects.find(
                      p => p.id === selectedProjectIds[0]
                    );
                    const projectColor = getProjectColor(selectedProjectIds[0]);
                    return (
                      <Badge
                        variant="secondary"
                        className="h-5 px-1.5 text-xs font-medium text-white max-w-[100px] truncate"
                        style={{
                          backgroundColor: projectColor,
                          borderColor: projectColor,
                        }}
                        title={project?.name}
                      >
                        {project?.name}
                      </Badge>
                    );
                  })()}
                  <Badge
                    variant="secondary"
                    className="h-5 px-1.5 text-xs bg-slate-500 text-white"
                  >
                    +{selectedCount - 1}
                  </Badge>
                </>
              )}
            </div>
          )}

          {/* 전체 선택 상태 표시 */}
          {selectedCount === totalCount && (
            <Badge
              variant="secondary"
              className="ml-1 h-5 px-1.5 text-xs bg-green-100 text-green-800"
            >
              All
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[300px] p-0 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
        align="start"
      >
        <Command className="bg-white dark:bg-slate-800">
          <div className="border-b border-slate-200 dark:border-slate-600 px-3 py-2">
            <CommandInput
              placeholder="Search projects..."
              className="bg-transparent border-0 outline-none ring-0 focus:ring-0 focus:ring-offset-0 p-0 h-auto text-sm placeholder:text-slate-500"
            />
          </div>
          <CommandList className="bg-white dark:bg-slate-800 max-h-80">
            <CommandEmpty>No projects found.</CommandEmpty>
            <CommandGroup className="px-2 py-2">
              <CommandItem
                onSelect={handleSelectAll}
                className="hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <div className="flex items-center w-full">
                  <div className="flex items-center gap-3 flex-1">
                    {/* All 옵션 전용 아이콘 */}
                    <div className="flex items-center justify-center w-5 h-5">
                      {selectedCount === 0 ? (
                        <Circle
                          className="w-4 h-4 text-blue-500 fill-blue-500"
                          style={{ opacity: 0.8 }}
                        />
                      ) : selectedCount === totalCount ? (
                        <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      ) : (
                        <div className="w-4 h-4 bg-orange-400 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {selectedCount === 0
                        ? 'All Projects'
                        : selectedCount === totalCount
                          ? 'All Selected'
                          : 'Partial Selection'}
                    </span>
                  </div>
                  <Badge
                    variant={selectedCount === 0 ? 'default' : 'outline'}
                    className={`text-xs ${selectedCount === 0 ? 'bg-blue-500 text-white' : ''}`}
                  >
                    {totalCount}
                  </Badge>
                </div>
              </CommandItem>
              <Separator className="my-2 mx-2" />
              {normalizedProjects.map(project => {
                const isSelected = selectedProjectIds.includes(project.id);
                const projectColor =
                  project.id === 'none'
                    ? '#64748b'
                    : getProjectColor(project.id);
                return (
                  <CommandItem
                    key={project.id}
                    onSelect={() => handleSelectProject(project.id)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    <div className="flex items-center w-full">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {/* 프로젝트별 색상 인디케이터 */}
                        <div className="flex items-center justify-center w-5 h-5">
                          {isSelected ? (
                            <div
                              className="w-4 h-4 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: projectColor }}
                            >
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          ) : (
                            <div
                              className="w-4 h-4 rounded-full border-2 opacity-60"
                              style={{ borderColor: projectColor }}
                            />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="font-medium text-sm truncate text-slate-800 dark:text-slate-200">
                              {project.name}
                            </div>
                            {isSelected && (
                              <div
                                className="w-2 h-2 rounded-full flex-shrink-0"
                                style={{ backgroundColor: projectColor }}
                              />
                            )}
                          </div>
                          {project.description && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {project.description}
                            </div>
                          )}
                        </div>
                      </div>
                      {project.team && project.id !== 'none' && (
                        <Badge
                          variant="outline"
                          className="text-xs ml-2 flex-shrink-0 border-slate-300 text-slate-600"
                        >
                          {project.team}
                        </Badge>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
