import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Editor } from '@toast-ui/react-editor';
import '@toast-ui/editor/dist/toastui-editor.css';

interface ToastEditorProps {
  content: string;
  onChange: (value: string) => void;
  height?: string;
  placeholder?: string;
  previewStyle?: 'tab' | 'vertical';
  initialEditType?: 'markdown' | 'wysiwyg';
  useCommandShortcut?: boolean;
  useDarkMode?: boolean;
  className?: string;
  // 에디터에 포커스가 있을 때만 키보드 단축키를 활성화할지 여부
  restrictShortcutsToEditor?: boolean;
}

export interface ToastEditorRef {
  getInstance: () => any;
  getMarkdown: () => string;
  setMarkdown: (content: string) => void;
}

const ToastEditor = forwardRef<ToastEditorRef, ToastEditorProps>(({
  content,
  onChange,
  height = '400px',
  placeholder = 'Enter your content here...',
  previewStyle = 'vertical',
  initialEditType = 'markdown',
  useCommandShortcut = true,
  useDarkMode = false,
  className = '',
  restrictShortcutsToEditor = false // 기본적으로 제한하지 않음 (안전한 설정)
}, ref) => {
  const editorRef = useRef<Editor>(null);

  // Expose editor methods to parent component
  useImperativeHandle(ref, () => ({
    getInstance: () => editorRef.current?.getInstance(),
    getMarkdown: () => editorRef.current?.getInstance()?.getMarkdown() || '',
    setMarkdown: (content: string) => editorRef.current?.getInstance()?.setMarkdown(content, false)
  }), []);

  // Handle content changes
  const handleChange = () => {
    if (editorRef.current) {
      const instance = editorRef.current.getInstance();
      const markdownContent = instance.getMarkdown();
      onChange(markdownContent);
    }
  };

  // Update editor content when prop changes
  useEffect(() => {
    if (editorRef.current && content !== undefined) {
      const instance = editorRef.current.getInstance();
      const currentContent = instance.getMarkdown();
      if (currentContent !== content) {
        instance.setMarkdown(content, false);
      }
    }
  }, [content]);

  // 키보드 단축키 제어 - 간소화된 버전
  useEffect(() => {
    if (!restrictShortcutsToEditor) return;
    
    // ToastUI Editor의 키보드 단축키를 입력 필드에서 차단
    const handleKeyDown = (e: KeyboardEvent) => {
      // 현재 포커스된 요소가 입력 필드인지 확인
      const activeElement = document.activeElement;
      const isInputFocused = activeElement?.tagName === 'INPUT' || 
                           activeElement?.tagName === 'TEXTAREA' ||
                           activeElement?.getAttribute('contenteditable') === 'true';
      
      // 입력 필드에 포커스가 있고 에디터 단축키를 사용하는 경우
      if (isInputFocused && useCommandShortcut && (e.ctrlKey || e.metaKey)) {
        // ToastUI Editor가 사용하는 단축키들만 차단
        const editorShortcuts = ['b', 'i', 'u', 'z', 'y', 'k'];
        if (editorShortcuts.includes(e.key.toLowerCase())) {
          // 에디터 컨테이너 밖의 입력 필드에서는 차단
          const editorContainer = document.querySelector('.toastui-editor');
          if (editorContainer && !editorContainer.contains(activeElement)) {
            e.stopPropagation();
            e.preventDefault();
          }
        }
      }
    };

    // 캡처 페이즈에서 이벤트를 차단
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [restrictShortcutsToEditor, useCommandShortcut]);


  return (
    <div className={`toast-editor-wrapper ${className}`} data-color-mode={useDarkMode ? 'dark' : 'light'}>
      <Editor
        ref={editorRef}
        initialValue={content}
        previewStyle={previewStyle}
        height={height}
        initialEditType={initialEditType}
        useCommandShortcut={useCommandShortcut}
        placeholder={placeholder}
        hideModeSwitch={false}
        toolbarItems={[
          ['heading', 'bold', 'italic', 'strike'],
          ['hr', 'quote'],
          ['ul', 'ol', 'task', 'indent', 'outdent'],
          ['table', 'image', 'link'],
          ['code', 'codeblock'],
          ['scrollSync']
        ]}
        onChange={handleChange}
        theme={useDarkMode ? 'dark' : 'light'}
        usageStatistics={false}
        extendedAutolinks={true}
        linkAttributes={{
          target: '_blank',
          rel: 'noopener noreferrer'
        }}
        autofocus={false}
        hooks={{
          addImageBlobHook: (_blob: any, callback: any) => {
            // 이미지 업로드 처리 (현재는 비활성화)
            callback('', '');
          }
        }}
        customConvertor={{
          toMarkdown: {
            // 마크다운 변환 커스터마이징
          },
          toHTML: {
            // HTML 변환 커스터마이징
          }
        }}
      />
    </div>
  );
});

ToastEditor.displayName = 'ToastEditor';

export default ToastEditor;