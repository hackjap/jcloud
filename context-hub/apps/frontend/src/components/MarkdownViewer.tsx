import { useRef, useEffect } from 'react';
import { Viewer } from '@toast-ui/react-editor';
import '@toast-ui/editor/dist/toastui-editor.css';

interface MarkdownViewerProps {
  content: string;
  height?: string;
  className?: string;
  useDarkMode?: boolean;
}

export default function MarkdownViewer({
  content,
  height = '400px',
  className = '',
  useDarkMode = false,
}: MarkdownViewerProps) {
  const viewerRef = useRef<Viewer>(null);

  useEffect(() => {
    if (viewerRef.current) {
      try {
        const instance = viewerRef.current.getInstance();
        if (instance?.setMarkdown) {
          instance.setMarkdown(content || '', false);
        }
      } catch (error) {
        console.warn('Failed to update markdown viewer content:', error);
      }
    }
  }, [content]);

  return (
    <div
      className={`markdown-viewer-wrapper w-full h-full overflow-auto ${className}`}
      data-color-mode={useDarkMode ? 'dark' : 'light'}
      style={{
        minHeight: height,
        maxHeight: '100%',
      }}
    >
      <Viewer
        ref={viewerRef}
        initialValue={content}
        theme={useDarkMode ? 'dark' : 'light'}
        usageStatistics={false}
        extendedAutolinks={true}
        linkAttributes={{
          target: '_blank',
          rel: 'noopener noreferrer',
        }}
      />
    </div>
  );
}
