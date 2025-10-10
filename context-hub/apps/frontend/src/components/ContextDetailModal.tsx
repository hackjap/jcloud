import { useState } from 'react';
import {
  X,
  FileText,
  Calendar,
  Tag,
  User,
  Eye,
  Copy,
  ExternalLink,
  Activity,
  Brain,
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

import { Context } from '../lib/api';

interface ContextDetailModalProps {
  context: Context | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToDetail?: (contextId: string) => void;
}

export function ContextDetailModal({
  context,
  isOpen,
  onClose,
  onNavigateToDetail,
}: ContextDetailModalProps) {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'content' | 'metadata'
  >('overview');

  if (!isOpen || !context) return null;

  const formatDate = (dateString: string) => {
    if (!dateString) {
      return 'No Date';
    }

    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }

    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hours ago`;

    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateTokens = (text: string): number => {
    if (!text || typeof text !== 'string') return 0;
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4));
  };

  const getContextSize = (content: string | Record<string, any>) => {
    const contentText = extractContentText(content);
    return calculateTokens(contentText).toLocaleString();
  };

  // 컨텍스트 콘텐츠를 문자열로 추출하는 헬퍼 함수
  const extractContentText = (content: any): string => {
    if (typeof content === 'string') {
      return content;
    } else if (content && typeof content === 'object') {
      // { text: ... } 구조 확인
      if (content.text && typeof content.text === 'string') {
        return content.text;
      }
      // 기존 { content: ... } 구조 호환성
      if (content.content && typeof content.content === 'string') {
        return content.content;
      }
      // 기타 객체는 JSON으로 변환
      return JSON.stringify(content, null, 2);
    }
    return '';
  };

  const handleCopyContent = async () => {
    try {
      const contentToCopy = extractContentText(context?.content);
      if (!contentToCopy) return;

      await navigator.clipboard.writeText(contentToCopy);
      // 콘텐츠가 클립보드에 복사됨
    } catch (err) {
      console.error('Failed to copy content:', err);
    }
  };

  const handleViewDetail = () => {
    if (onNavigateToDetail) {
      onNavigateToDetail(context.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl mx-4 bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center shadow-md mr-1">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {context.name}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
              {context.metadata?.team && (
                <div className="flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>{context.metadata.team}</span>
                </div>
              )}
              {context.metadata?.tags &&
                Array.isArray(context.metadata.tags) &&
                context.metadata.tags.length > 0 && (
                  <div className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    <span>
                      {context.metadata.tags.length} tag
                      {context.metadata.tags.length > 1 ? 's' : ''}
                    </span>
                  </div>
                )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="ml-4">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-700">
          {[
            { id: 'overview', label: 'Overview', icon: Eye },
            { id: 'content', label: 'Content', icon: Brain },
            { id: 'metadata', label: 'Metadata', icon: Tag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-950 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[60vh]">
          {activeTab === 'overview' && (
            <div className="p-6 space-y-6">
              {/* Project and Team Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Project */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Project
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                    {context.metadata?.projectName || 'none'}
                  </p>
                </div>

                {/* Team */}
                {context.metadata?.team && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Team
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                      {context.metadata.team}
                    </p>
                  </div>
                )}

                {/* Type */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Type
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                    <Badge variant="secondary" className="capitalize">
                      {/* {context.context_type} */}
                      Document
                    </Badge>
                  </p>
                </div>
              </div>
              {/* Description */}
              {context.description && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Description
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6 leading-relaxed">
                    {context.description}
                  </p>
                </div>
              )}

              {/* Tags */}
              {context.metadata?.tags &&
                Array.isArray(context.metadata.tags) &&
                context.metadata.tags.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Tags ({context.metadata.tags.length})
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 ml-6">
                      {context.metadata.tags.map((tag, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="text-xs"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

              {/* Timestamps and Size */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Created
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                    {formatDate(context.created_at)}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Last Updated
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                    {formatDate(context.updated_at)}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Content Size
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                    {getContextSize(context.content)} tokens
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">
                    Content
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyContent}
                    className="gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </Button>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 border max-h-96 overflow-y-auto">
                  {(() => {
                    const contentText = extractContentText(context.content);
                    return (
                      <pre className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap overflow-x-auto">
                        {contentText}
                      </pre>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="p-6">
              <div className="space-y-6">
                {/* Context Metadata */}
                <div>
                  <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4">
                    Context Metadata
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Context ID */}
                    <div className="space-y-2">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Context ID
                      </span>
                      <p className="text-sm text-slate-600 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-800 p-2 rounded border">
                        {context.id}
                      </p>
                    </div>

                    {/* Project ID */}
                    {context.metadata?.projectId && (
                      <div className="space-y-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          Project ID
                        </span>
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-800 p-2 rounded border">
                          {context.metadata.projectId}
                        </p>
                      </div>
                    )}

                    {/* Content Type */}
                    <div className="space-y-2">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Content Type
                      </span>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        <Badge variant="outline" className="font-mono">
                          {/* {context.context_type} */}
                          Document
                        </Badge>
                      </p>
                    </div>

                    {/* Status */}
                    <div className="space-y-2">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Status
                      </span>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {context.is_active ? (
                          <Badge
                            variant="default"
                            className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          >
                            <Activity className="w-3 h-3 mr-1" />
                            Active
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-orange-600 border-orange-300"
                          >
                            Inactive
                          </Badge>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Project Information */}
                {(context.metadata?.projectName || context.metadata?.team) && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                    <h4 className="text-md font-medium text-slate-900 dark:text-slate-100 mb-3">
                      Project Information
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {context.metadata.projectName && (
                        <div className="space-y-2">
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            Project Name
                          </span>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {context.metadata.projectName}
                          </p>
                        </div>
                      )}

                      {context.metadata.team && (
                        <div className="space-y-2">
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            Team
                          </span>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {context.metadata.team}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tags */}
                {context.metadata?.tags &&
                  Array.isArray(context.metadata.tags) &&
                  context.metadata.tags.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                      <h4 className="text-md font-medium text-slate-900 dark:text-slate-100 mb-3">
                        Tags ({context.metadata.tags.length})
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        {context.metadata.tags.map((tag, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Raw Metadata (for debugging/advanced users) */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                  <details className="space-y-3">
                    <summary className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:text-slate-900 dark:hover:text-slate-100">
                      Raw Metadata (Advanced)
                    </summary>
                    <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 border">
                      <pre className="text-xs text-slate-700 dark:text-slate-300 overflow-x-auto">
                        {JSON.stringify(context.metadata || {}, null, 2)}
                      </pre>
                    </div>
                  </details>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <User className="w-4 h-4" />
            <span>Last updated {formatDate(context.updated_at)}</span>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {onNavigateToDetail && (
              <Button onClick={handleViewDetail} className="gap-2">
                <ExternalLink className="w-4 h-4" />
                View Details
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
