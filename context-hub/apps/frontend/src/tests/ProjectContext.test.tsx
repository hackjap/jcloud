import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { ProjectProvider, useProjectState } from '../lib/projectContext';

const mockProjectData = {
  projects: [
    {
      id: 'test-proj-001',
      name: 'Test Project',
      description: 'Test project description',
      team: 'Test Team',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z'
    }
  ],
  contexts: [
    {
      id: 'test-ctx-001',
      title: 'Test Context',
      content: 'Test content',
      tags: ['test'],
      team: 'Test Team',
      version: '1.0.0',
      projectId: 'test-proj-001',
      projectName: 'Test Project',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ]
};

jest.mock('../data/mockProjects', () => ({
  mockProjectData
}));

const TestComponent: React.FC = () => {
  const {
    projects,
    contexts,
    groupedContexts,
    isLoading,
    error,
    getProjectById,
    getContextsByProject
  } = useProjectState();

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <div data-testid="projects-count">{projects.length}</div>
      <div data-testid="contexts-count">{contexts.length}</div>
      <div data-testid="grouped-projects-count">{Object.keys(groupedContexts).length}</div>
      <div data-testid="first-project-name">{projects[0]?.name}</div>
      <div data-testid="project-by-id">{getProjectById('test-proj-001')?.name}</div>
      <div data-testid="contexts-by-project">{getContextsByProject('test-proj-001').length}</div>
    </div>
  );
};

describe('ProjectContext', () => {
  describe('ProjectProvider', () => {
    test('should_load_initial_data_when_provider_mounted', async () => {
      render(
        <ProjectProvider>
          <TestComponent />
        </ProjectProvider>
      );

      expect(screen.getByText('Loading...')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByTestId('projects-count')).toHaveTextContent('1');
        expect(screen.getByTestId('contexts-count')).toHaveTextContent('1');
        expect(screen.getByTestId('grouped-projects-count')).toHaveTextContent('1');
        expect(screen.getByTestId('first-project-name')).toHaveTextContent('Test Project');
      });
    });

    test('should_provide_project_helper_methods_when_context_used', async () => {
      render(
        <ProjectProvider>
          <TestComponent />
        </ProjectProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('project-by-id')).toHaveTextContent('Test Project');
        expect(screen.getByTestId('contexts-by-project')).toHaveTextContent('1');
      });
    });
  });

  describe('useProjectState hook', () => {
    test('should_throw_error_when_used_outside_provider', () => {
      const TestComponentOutsideProvider = () => {
        useProjectState();
        return <div>Should not render</div>;
      };

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        render(<TestComponentOutsideProvider />);
      }).toThrow('useProjectState must be used within a ProjectProvider');

      consoleSpy.mockRestore();
    });
  });
});