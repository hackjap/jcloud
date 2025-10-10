import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ContextListPage } from './pages/ContextListPage';
import { ContextDetailPage } from './pages/ContextDetailPage';
import { ContextUploadPage } from './pages/ContextUploadPage';
import { McpServerPage } from './pages/McpServerPage';
import { GraphViewPage } from './pages/GraphViewPage';
import { DocumentManagementPage } from './pages/DocumentManagementPage';
import { ChangelogPage } from './pages/ChangelogPage';
import { LabPage } from './pages/LabPage';
import { StatusMonitorPage } from './pages/StatusMonitorPage';
import { TrafficFlowDemoPage } from './pages/TrafficFlowDemoPage';
import { ProjectManagePage } from './pages/ProjectManagePage';
import { WorkspaceManagePage } from './pages/WorkspaceManagePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import ColorTestPage from './pages/ColorTestPage';
// import { Toaster } from 'sonner';
import { Toaster } from './components/ui/sonner';
import ContextEditPage from './pages/ContextEditPage';
import { SearchProvider } from './lib/searchContext';
import { ProjectProvider } from './lib/projectContext';
import { WorkspaceProvider } from './lib/workspaceContext';
import { useWorkspaceState } from './lib/workspaceContext';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

function WorkspaceRouteGuard() {
  const { selectedWorkspace, isLoading } = useWorkspaceState();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isLoading) return;
    const onWorkspacePage = location.pathname.startsWith('/workspaces') || location.pathname.startsWith('/workspace-management');
    // Allow public resources that don't require a workspace selection
    const onPublicPage = location.pathname.startsWith('/landing') || location.pathname.startsWith('/changelog');
    if (!selectedWorkspace && !onWorkspacePage && !onPublicPage) {
      navigate('/workspaces', { replace: true });
    }
  }, [selectedWorkspace, isLoading, location.pathname, navigate]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <WorkspaceProvider>
          <ProjectProvider>
            <SearchProvider>
              <Layout>
                <WorkspaceRouteGuard />
                <Routes>
                {/* Default entry goes to Workspace selection/management */}
                <Route path="/" element={<WorkspaceManagePage />} />
                {/* Landing page moved under Resources */}
                <Route path="/landing" element={<HomePage />} />
                <Route path="/contexts" element={<ContextListPage />} />
                <Route path="/context/:id" element={<ContextDetailPage />} />
                <Route path="/context/:id/edit" element={<ContextEditPage />} />
                <Route path="/projects" element={<ProjectManagePage />} />
                <Route path="/workspaces" element={<WorkspaceManagePage />} />
                <Route path="/workspace-management" element={<WorkspaceManagePage />} />
                <Route path="/upload" element={<ContextUploadPage />} />
                <Route path="/mcp-server" element={<McpServerPage />} />
                <Route path="/graph-view" element={<GraphViewPage />} />
                <Route path="/lab" element={<LabPage />} />
                <Route path="/lab/status" element={<StatusMonitorPage />} />
                <Route path="/lab/traffic" element={<TrafficFlowDemoPage />} />
                <Route path="/color-test" element={<ColorTestPage />} />
                <Route
                  path="/documents-parser"
                  element={<DocumentManagementPage />}
                />
                <Route path="/changelog" element={<ChangelogPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
            <Toaster position="top-center" offset="20px" data-sonner-toaster />
            </SearchProvider>
          </ProjectProvider>
        </WorkspaceProvider>
      </Router>
    </ErrorBoundary>
  );
}
