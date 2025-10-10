import React, { useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  FileText,
  Upload,
  Settings,
  BarChart3,
  Users,
  Search,
  Home,
} from 'lucide-react';

const navigation = [
  { name: '홈', href: '/', icon: Home },
  { name: '문서 목록', href: '/documents', icon: FileText },
  { name: '문서 업로드', href: '/upload', icon: Upload },
  { name: '검색', href: '/search', icon: Search },
  { name: '관리자', href: '/admin', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const sectionInfo = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/contexts'))
      return { title: 'Contexts', desc: 'Manage your knowledge' };
    if (path.startsWith('/graph-view'))
      return { title: 'Graph View', desc: 'Visualize relationships' };
    if (path.startsWith('/mcp-server'))
      return { title: 'MCP Server', desc: 'Tools & integrations' };
    if (path.startsWith('/documents-parser') || path.startsWith('/document'))
      return { title: 'Document Parser', desc: 'Convert & preview' };
    if (path.startsWith('/changelog'))
      return { title: 'Changelog', desc: 'Release notes' };
    if (path.startsWith('/upload'))
      return { title: 'Upload', desc: 'Add new context' };
    if (path.startsWith('/search'))
      return { title: 'Search', desc: 'Find across library' };
    return null;
  }, [location.pathname]);
  return (
    <div className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
      <div className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Context Hub
        </h2>
        {sectionInfo && (
          <div className="mb-6 p-3 rounded-lg bg-gray-50 border border-gray-200">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-md bg-gray-900 text-white flex items-center justify-center text-xs font-semibold">
                i
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900 truncate">
                  {sectionInfo.title}
                </div>
                <div className="text-xs text-gray-600 truncate">
                  {sectionInfo.desc}
                </div>
              </div>
            </div>
          </div>
        )}

        <nav className="space-y-2">
          {navigation.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Quick Stats */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-900 mb-3">빠른 통계</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">총 문서</span>
              <span className="font-medium">1,247</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">활성 사용자</span>
              <span className="font-medium">156</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">스토리지</span>
              <span className="font-medium">67%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
