import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FolderOpen, Folder } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Project, ContextItem } from '../types';

interface ProjectGroupProps {
  project: Project;
  contexts: ContextItem[];
  isExpanded: boolean;
  onToggle: (projectId: string) => void;
  onContextSelect?: (context: ContextItem) => void;
}

export function ProjectGroup({
  project,
  contexts,
  isExpanded,
  onToggle,
  onContextSelect,
}: ProjectGroupProps) {
  return (
    <Card className="mb-3 border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm">
      {/* Project Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start p-0 h-auto hover:bg-transparent"
          onClick={() => onToggle(project.id)}
        >
          <div className="flex items-start justify-between w-full gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 flex-shrink-0">
                {isExpanded ? (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    <FolderOpen className="w-4 h-4 text-blue-500" />
                  </>
                ) : (
                  <>
                    <ChevronRight className="w-4 h-4" />
                    <Folder className="w-4 h-4 text-slate-500" />
                  </>
                )}
              </div>
              <div className="text-left min-w-0 flex-1">
                <h3 className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {project.name}
                </h3>
                {project.description && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {project.description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <Badge
                variant="secondary"
                className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 whitespace-nowrap"
              >
                {contexts.length} contexts
              </Badge>
              {project.team && (
                <Badge
                  variant="outline"
                  className="text-xs border-slate-300 dark:border-slate-600 whitespace-nowrap"
                >
                  {project.team}
                </Badge>
              )}
            </div>
          </div>
        </Button>
      </div>

      {/* Contexts List */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <CardContent className="p-0">
          {contexts.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-700">
              {contexts.map(context => (
                <div
                  key={context.id}
                  className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors"
                  onClick={() => onContextSelect?.(context)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {context.title}
                      </h4>
                      <div className="flex items-center gap-1 mt-1">
                        <div className="flex gap-1 flex-wrap">
                          {context.tags.slice(0, 2).map(tag => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="text-xs px-2 py-0 bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                            >
                              {tag}
                            </Badge>
                          ))}
                          {context.tags.length > 2 && (
                            <Badge
                              variant="secondary"
                              className="text-xs px-2 py-0 bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                            >
                              +{context.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-slate-500 dark:text-slate-400">
              <p className="text-sm">No contexts available</p>
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}

interface ProjectGroupListProps {
  projects: Project[];
  contexts: ContextItem[];
  onContextSelect?: (context: ContextItem) => void;
}

export function ProjectGroupList({
  projects,
  contexts,
  onContextSelect,
}: ProjectGroupListProps) {
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set()
  );

  const handleToggle = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  // Group contexts by project
  const groupedContexts = projects.map(project => ({
    project,
    contexts: contexts.filter(context => context.projectId === project.id),
  }));

  return (
    <div className="space-y-2">
      {groupedContexts.map(({ project, contexts: projectContexts }) => (
        <ProjectGroup
          key={project.id}
          project={project}
          contexts={projectContexts}
          isExpanded={expandedProjects.has(project.id)}
          onToggle={handleToggle}
          onContextSelect={onContextSelect}
        />
      ))}
    </div>
  );
}
