import { Project, ContextItem, GroupedContexts } from '../types';

export function groupByProject(
  projects: Project[],
  contexts: ContextItem[]
): GroupedContexts {
  const grouped: GroupedContexts = {};

  projects.forEach(project => {
    grouped[project.id] = {
      project,
      contexts: [],
    };
  });

  contexts.forEach(context => {
    if (context.projectId && grouped[context.projectId]) {
      grouped[context.projectId].contexts.push(context);
    }
  });

  // Collect unassigned contexts (no projectId or projectId not found in projects)
  const unassigned: ContextItem[] = contexts.filter(
    c => !c.projectId || !grouped[c.projectId]
  );

  if (unassigned.length > 0) {
    // Synthesize a "None" project bucket so filters can target unassigned contexts
    const noneProject: Project = {
      id: 'none',
      name: 'None',
      description: 'Unassigned contexts',
      team: 'N/A',
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    };
    grouped['none'] = {
      project: noneProject,
      contexts: [...unassigned],
    };
  }

  Object.keys(grouped).forEach(projectId => {
    grouped[projectId].contexts.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  });

  return grouped;
}

export function getProjectStatistics(groupedContexts: GroupedContexts) {
  return Object.keys(groupedContexts).map(projectId => {
    const { project, contexts } = groupedContexts[projectId];
    return {
      projectId,
      projectName: project.name,
      contextCount: contexts.length,
      lastUpdated:
        contexts.length > 0 ? contexts[0].updatedAt : project.updatedAt,
      teams: [...new Set(contexts.map(c => c.team))],
      tags: [...new Set(contexts.flatMap(c => c.tags))],
    };
  });
}

export function searchContextsInProject(
  groupedContexts: GroupedContexts,
  projectId: string,
  searchTerm: string
): ContextItem[] {
  if (!groupedContexts[projectId] || !searchTerm.trim()) {
    return groupedContexts[projectId]?.contexts || [];
  }

  const searchLower = searchTerm.toLowerCase();

  return groupedContexts[projectId].contexts.filter(
    context =>
      context.title.toLowerCase().includes(searchLower) ||
      context.content.toLowerCase().includes(searchLower) ||
      context.tags.some(tag => tag.toLowerCase().includes(searchLower))
  );
}

export function getContextsByTags(
  groupedContexts: GroupedContexts,
  tags: string[]
): ContextItem[] {
  if (tags.length === 0) return [];

  const allContexts = Object.values(groupedContexts).flatMap(
    group => group.contexts
  );

  return allContexts.filter(context =>
    tags.some(tag => context.tags.includes(tag))
  );
}

export function filterBySelectedProjects(
  groupedContexts: GroupedContexts,
  selectedProjectIds: string[]
): GroupedContexts {
  if (selectedProjectIds.length === 0) {
    return groupedContexts;
  }

  const filtered: GroupedContexts = {};

  selectedProjectIds.forEach(projectId => {
    if (groupedContexts[projectId]) {
      filtered[projectId] = groupedContexts[projectId];
    }
  });

  return filtered;
}
