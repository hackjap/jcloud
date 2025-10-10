import React, { useState, useMemo, useEffect, useRef } from 'react';
import { FilterButton } from '@/components/ui/filter-button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import {
  RefreshCw,
  ChevronRight,
  Plus,
  Minus,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { ChangelogVersion } from '@/types/changelog';
import { fetchChangelogVersions, syncChangelog } from '@/lib/changelogApi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import 'highlight.js/styles/github.css';
import { motion } from 'framer-motion';

// 코드 복사 버튼 컴포넌트
function CodeCopyButton(props: { code?: string }) {
  const code = props && props.code ? String(props.code) : '';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('복사 실패:', err);
    }
  };

  return React.createElement(
    'button',
    {
      onClick: handleCopy,
      className:
        'absolute top-3 right-3 opacity-0 group-hover:opacity-100 bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1.5 rounded-md transition-all duration-200 flex items-center gap-1.5 z-10 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-emerald-400',
      title: copied ? '복사됨!' : '클립보드에 복사',
    },
    copied
      ? React.createElement(
          React.Fragment,
          null,
          React.createElement(Check, { className: 'w-3 h-3' }),
          '복사됨!'
        )
      : React.createElement(
          React.Fragment,
          null,
          React.createElement(Copy, { className: 'w-3 h-3' }),
          '복사'
        )
  );
}

// 간단한 스켈레톤 유틸
const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse bg-gray-200/70 rounded-md ${className}`} />
);

// 변경 타입별 스타일 매핑 (아이콘은 렌더 단계에서 생성)
const changeTypeStyles = {
  added: {
    iconKey: 'plus',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 border-emerald-200',
  },
  changed: {
    iconKey: 'chevronRight',
    color: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-200',
  },
  improved: {
    iconKey: 'chevronRight',
    color: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-200',
  },
  fixed: {
    iconKey: 'minus',
    color: 'text-orange-600',
    bg: 'bg-orange-50 border-orange-200',
  },
  breaking: {
    iconKey: 'alertTriangle',
    color: 'text-red-600',
    bg: 'bg-red-50 border-red-200',
  },
  security: {
    iconKey: 'alertTriangle',
    color: 'text-purple-600',
    bg: 'bg-purple-50 border-purple-200',
  },
  removed: {
    iconKey: 'minus',
    color: 'text-red-600',
    bg: 'bg-red-50 border-red-200',
  },
  deprecated: {
    iconKey: 'alertTriangle',
    color: 'text-yellow-600',
    bg: 'bg-yellow-50 border-yellow-200',
  },
  misc: {
    iconKey: 'chevronRight',
    color: 'text-gray-600',
    bg: 'bg-gray-50 border-gray-200',
  },
};

// 변경 항목 컴포넌트 - Cursor 스타일
function ChangeItemComponent(props: { item: any }) {
  const { item } = props;
  const style =
    changeTypeStyles[item.type as keyof typeof changeTypeStyles] ||
    changeTypeStyles.changed;
  const icon =
    style.iconKey === 'plus' ? (
      <Plus className="w-3 h-3" />
    ) : style.iconKey === 'minus' ? (
      <Minus className="w-3 h-3" />
    ) : style.iconKey === 'alertTriangle' ? (
      <AlertTriangle className="w-3 h-3" />
    ) : (
      <ChevronRight className="w-3 h-3" />
    );

  return (
    <div className="flex items-start gap-4 py-4 px-5 rounded-xl bg-gray-50/50 hover:bg-gray-50 transition-all duration-200 border border-gray-100 hover:border-gray-200 hover:shadow-sm">
      <div
        className={`${style.color} mt-1 flex-shrink-0 p-1.5 rounded-lg bg-white shadow-sm`}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-gray-700 prose prose-sm max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            rehypePlugins={[rehypeHighlight, rehypeSlug]}
            components={{
              p: ({ children }) => (
                <p className="text-gray-700 leading-relaxed my-0 font-normal whitespace-pre-line">
                  {children}
                </p>
              ),
              strong: ({ children }) => (
                <strong className="text-gray-900 font-semibold">
                  {children}
                </strong>
              ),
              br: () => <br className="my-1" />,
              ul: ({ children }) => (
                <ul className="list-none pl-0 space-y-2 my-2">{children}</ul>
              ),
              li: ({ children }) => (
                <li className="text-gray-700 pl-0 relative ml-4 flex items-start gap-2">
                  <span className="text-emerald-600 font-bold mt-0.5 flex-shrink-0">
                    •
                  </span>
                  <span className="flex-1">{children}</span>
                </li>
              ),
              code: (mdProps: any) => {
                const { inline, children, className } = mdProps || {};
                // 인라인/블록 코드 자동 감지 로직
                const isInline =
                  inline === true ||
                  (inline !== false &&
                    !className &&
                    !String(children).includes('\n') &&
                    String(children).length < 100);

                return isInline ? (
                  <code className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-sm font-medium">
                    {children}
                  </code>
                ) : (
                  <div className="relative group">
                    <pre className="!bg-gray-900 text-gray-100 rounded-xl p-4 overflow-x-auto border border-gray-200 shadow-sm">
                      <code
                        className={`block text-gray-100 bg-transparent font-mono text-sm leading-relaxed ${className || ''}`}
                      >
                        {children}
                      </code>
                    </pre>
                    <CodeCopyButton code={String(children)} />
                  </div>
                );
              },
            }}
          >
            {item.text}
          </ReactMarkdown>
        </div>
        {item.issue && (
          <span className="inline-block mt-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {item.issue}
          </span>
        )}
      </div>
    </div>
  );
}

// 섹션 컴포넌트 - Cursor 스타일로 렌더링
function ChangeSectionComponent(props: {
  section: any;
  setImageModal: (modal: { src: string; alt: string } | null) => void;
}) {
  const { section, setImageModal } = props;
  const isGroupSection = section.level === 3; // ### 레벨
  // const isSubSection = section.level === 4; // #### 레벨 (현재 사용하지 않음)

  return (
    <section className={`${isGroupSection ? 'mb-12' : 'mb-8'}`}>
      {/* 섹션 제목 */}
      {isGroupSection ? (
        <h3 className="text-2xl font-bold text-gray-900 mb-6 tracking-tight leading-tight">
          {section.title}
        </h3>
      ) : (
        <h4 className="text-xl font-semibold text-gray-900 mb-4 tracking-tight leading-tight">
          {section.title}
        </h4>
      )}

      {/* 섹션 내용 (raw_content가 있는 경우만) */}
      {section.raw_content && (
        <div className="prose prose-base max-w-none mb-6">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            rehypePlugins={[rehypeHighlight, rehypeSlug]}
            components={{
              p: ({ children }) => (
                <p className="text-gray-700 leading-relaxed mb-4 font-normal whitespace-pre-line">
                  {children}
                </p>
              ),
              strong: ({ children }) => (
                <strong className="text-gray-900 font-semibold">
                  {children}
                </strong>
              ),
              br: () => <br className="my-1" />,
              ul: ({ children }) => (
                <ul className="list-none pl-0 space-y-3 my-4">{children}</ul>
              ),
              li: ({ children }) => (
                <li className="text-gray-700 pl-0 relative ml-6 leading-relaxed flex items-start gap-3">
                  <span className="text-emerald-600 font-bold text-lg mt-0.5 flex-shrink-0">
                    •
                  </span>
                  <span className="flex-1">{children}</span>
                </li>
              ),
              code: (mdProps: any) => {
                const { inline, children, className } = mdProps || {};
                // 인라인/블록 코드 자동 감지 로직
                const isInline =
                  inline === true ||
                  (inline !== false &&
                    !className &&
                    !String(children).includes('\n') &&
                    String(children).length < 100);

                return isInline ? (
                  <code className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                    {children}
                  </code>
                ) : (
                  <div className="relative group">
                    <pre className="!bg-gray-900 text-gray-100 rounded-xl p-6 overflow-x-auto border border-gray-200 shadow-sm">
                      <code
                        className={`block text-gray-100 bg-transparent font-mono text-sm leading-relaxed ${className || ''}`}
                      >
                        {children}
                      </code>
                    </pre>
                    <CodeCopyButton code={String(children)} />
                  </div>
                );
              },
              pre: ({ children }) => <div className="my-6">{children}</div>,
              h1: ({ children }) => (
                <h1 className="text-3xl font-bold text-gray-900 mb-6 mt-8 tracking-tight leading-tight">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="text-2xl font-bold text-gray-900 mb-4 mt-6 tracking-tight leading-tight">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-xl font-semibold text-gray-900 mb-3 mt-5 tracking-tight leading-tight">
                  {children}
                </h3>
              ),
              h4: ({ children }) => (
                <h4 className="text-lg font-semibold text-gray-900 mb-2 mt-4 tracking-tight leading-tight">
                  {children}
                </h4>
              ),
              img: ({ src, alt }) => (
                <div className="group relative mx-auto my-6 max-w-[560px] md:max-w-[720px]">
                  <div className="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-md">
                    <img
                      src={src}
                      alt={alt}
                      className="w-full h-auto cursor-zoom-in"
                      onClick={() => {
                        console.log('Image clicked!', { src, alt });
                        setImageModal({ src: src || '', alt: alt || '' });
                      }}
                      loading="lazy"
                    />
                  </div>
                </div>
              ),
              blockquote: ({ children }) => (
                <blockquote className="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-emerald-50/50 rounded-r-lg italic text-gray-700">
                  {children}
                </blockquote>
              ),
              a: ({ href, children }) => (
                <a
                  href={href}
                  className="text-emerald-600 hover:text-emerald-700 underline 
                  decoration-emerald-200 hover:decoration-emerald-400 
                  underline-offset-2 transition-all duration-200 font-medium
                  inline-flex items-center gap-1"
                  target={href?.startsWith('http') ? '_blank' : undefined}
                  rel={
                    href?.startsWith('http') ? 'noopener noreferrer' : undefined
                  }
                >
                  {children}
                  {href?.startsWith('http') && (
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  )}
                </a>
              ),
            }}
          >
            {section.raw_content}
          </ReactMarkdown>
        </div>
      )}

      {/* 직접 항목들 (raw_content가 없고 items가 있는 경우만) */}
      {!section.raw_content && section.items && section.items.length > 0 && (
        <div className="space-y-3 mb-6">
          {section.items.map((item: any, itemIndex: number) => (
            <ChangeItemComponent key={itemIndex} item={item} />
          ))}
        </div>
      )}

      {/* 하위 섹션들 */}
      {section.subsections && section.subsections.length > 0 && (
        <div className={'space-y-8'}>
          {section.subsections.map(
            (subsection: any, subsectionIndex: number) => (
              <ChangeSectionComponent
                key={subsectionIndex}
                section={subsection}
                setImageModal={setImageModal}
              />
            )
          )}
        </div>
      )}
    </section>
  );
}

export function ChangelogPage() {
  const [selectedChannel] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [versions, setVersions] = useState<ChangelogVersion[]>([]);
  const [error, setError] = useState<string>('');
  const [activeVersion, setActiveVersion] = useState<string>('');
  const [bulletPoints, setBulletPoints] = useState<
    Array<{ id: string; top: number }>
  >([]);
  // Phase 2.1: 이미지 확대 모달 상태
  const [imageModal, setImageModal] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  // ID를 안전한 형태로 변환하는 함수
  const getSafeId = (versionId: string) => {
    return versionId.replace(/[^a-zA-Z0-9-_]/g, '-');
  };

  // 체인지로그 데이터 로드
  const loadChangelogs = async () => {
    try {
      setError('');
      const filters: any = {};

      if (selectedChannel !== 'all') {
        filters.channel = selectedChannel;
      }

      console.log('API 호출 시작:', { filters }); // 디버그 로그
      const response = await fetchChangelogVersions(filters);
      console.log('API 응답:', {
        success: response.success,
        versionsCount: response.versions?.length,
        total: response.total,
      }); // 디버그 로그

      setVersions(response.versions);
    } catch (err) {
      console.error('Failed to load changelogs:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to load changelogs'
      );
    } finally {
      setIsInitialLoading(false);
    }
  };

  // 초기 로드
  useEffect(() => {
    loadChangelogs();
  }, []);

  // 필터 변경 시 로드 (디바운스 적용)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (!isInitialLoading) {
        console.log('채널 변경:', { selectedChannel }); // 디버그 로그
        loadChangelogs();
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [selectedChannel, isInitialLoading]); // isInitialLoading dependency 추가

  // 필터링된 체인지로그 (이미 백엔드에서 필터링되므로 그대로 사용)
  const filteredChangelogs = useMemo(() => {
    return versions;
  }, [versions]);

  // 활성 버전 추적을 위한 간단한 IntersectionObserver
  const activeVersionRef = useRef<string>('');
  useEffect(() => {
    activeVersionRef.current = activeVersion;
  }, [activeVersion]);

  useEffect(() => {
    if (!filteredChangelogs.length) return;

    const headers = Array.from(
      document.querySelectorAll('[data-version-anchor]')
    ) as HTMLElement[];
    if (!headers.length) return;

    const observer = new IntersectionObserver(
      entries => {
        // 뷰포트에 들어온 헤더들 중 가장 위에 있는 것을 활성 버전으로 설정
        const visibleHeaders = entries
          .filter(entry => entry.isIntersecting)
          .map(entry => ({
            element: entry.target as HTMLElement,
            id: entry.target.getAttribute('data-version-anchor') || '',
            top: entry.boundingClientRect.top
          }))
          .filter(item => item.id)
          .sort((a, b) => a.top - b.top);

        if (visibleHeaders.length > 0) {
          const newActiveVersion = visibleHeaders[0].id;
          if (newActiveVersion !== activeVersionRef.current) {
            setActiveVersion(newActiveVersion);
          }
        }
      },
      {
        root: null,
        rootMargin: '-20% 0px -70% 0px', // 화면 상단 20% 지점에서 활성화
        threshold: 0
      }
    );

    headers.forEach(header => observer.observe(header));

    return () => observer.disconnect();
  }, [filteredChangelogs]);

  // 초기 활성 버전 설정: 데이터가 로드되면 가장 최신(첫 번째) 버전으로 설정
  useEffect(() => {
    if (!activeVersion && filteredChangelogs.length > 0) {
      setActiveVersion(filteredChangelogs[0].id);
    }
  }, [filteredChangelogs, activeVersion]);

  // 버전 목록이 변경되면 활성 버전 유지 또는 첫 번째로 설정
  useEffect(() => {
    if (!filteredChangelogs.length) return;
    
    const activeExists = filteredChangelogs.some(v => v.id === activeVersion);
    if (!activeExists) {
      setActiveVersion(filteredChangelogs[0].id);
    }
  }, [filteredChangelogs, activeVersion]);

  // 불렛 포인트 위치 계산
  const dividerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calculateBulletPositions = () => {
      const positions: Array<{ id: string; top: number }> = [];

      // ref를 통한 안정적인 구분선 컨테이너 접근
      const dividerContainer = dividerContainerRef.current;
      if (!dividerContainer) return;

      const dividerRect = dividerContainer.getBoundingClientRect();

      filteredChangelogs.forEach(changelog => {
        // 우측 콘텐츠 영역의 버전 헤더를 기준으로 사용
        const contentHeaderId = `version-${getSafeId(changelog.id)}`;
        const contentHeaderElement = document.getElementById(contentHeaderId);

        if (contentHeaderElement) {
          const headerRect = contentHeaderElement.getBoundingClientRect();

          // 구분선 컨테이너를 기준으로 상대적 위치 계산
          // 헤더의 상단 위치를 기준으로 불렛 포인트 배치
          const relativeTop = headerRect.top - dividerRect.top;

          positions.push({
            id: changelog.id,
            top: Math.max(0, relativeTop + 20), // 20px 오프셋으로 헤더 시작 부분에 맞춤
          });
        }
      });

      setBulletPoints(positions);
    };

    // DOM이 렌더링된 후 위치 계산
    const timer = setTimeout(calculateBulletPositions, 100);

    // 윈도우 리사이즈 시 재계산
    window.addEventListener('resize', calculateBulletPositions);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', calculateBulletPositions);
    };
  }, [filteredChangelogs, getSafeId]);

  const handleSync = async () => {
    setIsLoading(true);
    try {
      const response = await syncChangelog();
      if (response.success) {
        // 동기화 성공 후 데이터 다시 로드
        await loadChangelogs();
      }
    } catch (err) {
      console.error('Failed to sync changelog:', err);
      setError(err instanceof Error ? err.message : 'Failed to sync changelog');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50/30 to-white">
      {/* 헤더 영역 */}
      <header className="bg-transparent mb-3">
        <div className="container mx-auto px-6 py-4">
          <motion.div
            className="py-2"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <div className="flex items-center justify-between">
              {/* 좌측: 타이틀 */}
              <motion.div
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
              >
                <FileText className="w-7 h-7 text-emerald-600" />
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
                  Changelog
                </h1>
              </motion.div>
              {/* 우측: 새로고침 버튼 */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
              >
                <FilterButton
                  onClick={handleSync}
                  disabled={isLoading}
                  aria-label="변경 이력 새로고침"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh</span>
                </FilterButton>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </header>

      {/* 모바일 버전 선택 드롭다운 */}
      <motion.div
        className="lg:hidden container mx-auto px-6 mb-6"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5, ease: 'easeOut' }}
      >
        <select
          value={activeVersion}
          onChange={e => {
            const selectedVersion = e.target.value;
            setActiveVersion(selectedVersion);
            const targetElement = document.querySelector(
              `[data-version-id="${selectedVersion}"]`
            );
            if (targetElement) {
              targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }
          }}
          className="
            w-full px-4 py-3
            bg-gradient-to-r from-white to-gray-50/50
            border border-gray-200/60 rounded-xl
            text-gray-900 font-semibold
            shadow-[0_4px_20px_rgba(0,0,0,0.06)]
            focus:ring-2 focus:ring-primary-500 focus:border-primary-500
            transition-all duration-300
          "
        >
          {filteredChangelogs.map(changelog => (
            <option key={changelog.id} value={changelog.id}>
              {changelog.id} {changelog.date && `- ${changelog.date}`}
            </option>
          ))}
        </select>
      </motion.div>

      {/* 메인 콘텐츠 - 각 버전별로 좌측 스티키 + 우측 콘텐츠 구조 */}
      <motion.main
        className="space-y-0"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4, ease: 'easeOut' }}
      >
        {/* 에러 메시지 */}
        {error && (
          <div className="container mx-auto px-6 mb-6">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* 체인지로그 섹션들 */}
        {isInitialLoading ? (
          <div className="container mx-auto px-6 space-y-12">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="space-y-6">
                <div className="flex items-end justify-between">
                  <Skeleton className="h-9 w-40" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
                <div className="space-y-4 pt-2">
                  <Skeleton className="h-24 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChangelogs.length === 0 ? (
          <div className="container mx-auto px-6 text-center py-16">
            <p className="text-gray-500">No updates found.</p>
          </div>
        ) : (
          filteredChangelogs.map((changelog, index) => {
            const formatDate = (dateString: string) => {
              try {
                const date = new Date(dateString);
                return date.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                });
              } catch {
                return dateString;
              }
            };

            const isActive = activeVersion === changelog.id;

            return (
              <motion.section
                key={changelog.id}
                className="relative"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ 
                  duration: 0.6, 
                  delay: 0.2 + index * 0.1, 
                  ease: 'easeOut' 
                }}
              >
                <>
                  {/* 데스크톱 레이아웃: 좌측 스티키 + 우측 콘텐츠 */}
                  <div className="hidden lg:block">
                    <div className="container mx-auto px-6">
                      <div className="grid grid-cols-12 gap-8">
                        {/* 좌측 스티키 버전 뱃지 */}
                        <motion.div 
                          className="col-span-2 relative"
                          initial={{ opacity: 0, x: -50 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ 
                            duration: 0.7, 
                            delay: 0.3 + index * 0.1, 
                            ease: 'easeOut' 
                          }}
                        >
                          <div 
                            className="sticky top-24 h-fit"
                          >
                            <div 
                              className="cursor-pointer py-6 transition-all duration-200"
                          onClick={() => {
                            const targetElement = document.getElementById(
                              `version-${getSafeId(changelog.id)}`
                            );
                            if (targetElement) {
                              targetElement.scrollIntoView({
                                behavior: 'smooth',
                                block: 'start',
                              });
                            }
                          }}
                        >
                          {changelog.date && (
                            <div className={`text-xs mb-3 font-medium transition-colors duration-200 ${
                              isActive ? 'text-gray-600' : 'text-gray-400'
                            }`}>
                              {formatDate(changelog.date)}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <div
                              className={`inline-flex items-center px-3 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${
                                isActive 
                                  ? 'text-white bg-emerald-600' 
                                  : 'text-gray-700 bg-gray-100 hover:bg-gray-200 hover:text-gray-900'
                              }`}
                            >
                              {changelog.id}
                            </div>
                            {changelog.channel && changelog.channel !== 'stable' && (
                              <span className="text-xs px-2 py-1 rounded font-medium bg-gray-100 text-gray-600">
                                {changelog.channel}
                              </span>
                            )}
                          </div>
                            </div>
                          </div>
                        </motion.div>

                        {/* 세로 구분선 */}
                        <motion.div
                          ref={dividerContainerRef}
                          className="col-span-1 relative"
                          initial={{ opacity: 0, scaleY: 0 }}
                          animate={{ opacity: 1, scaleY: 1 }}
                          transition={{ duration: 0.4, delay: 0.7, ease: 'easeOut' }}
                        >
                          <div className="absolute left-1/2 top-0 bottom-0 transform -translate-x-1/2">
                            <div
                              className="w-0.5 h-full"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(16, 185, 129, 0.3) 0%, rgba(5, 150, 105, 0.2) 100%)',
                              }}
                            />

                            {/* 현재 버전의 불렛 포인트 - 뱃지와 H1 텍스트 중앙선에 정렬 */}
                            <div
                              className="absolute left-1/2 transform -translate-x-1/2"
                              style={{ top: '2.5rem' }}
                            >
                                  <motion.div
                                    className="w-6 h-6 rounded-full border-2 border-white hover:scale-110 transition-all duration-300 shadow-lg"
                                    style={{
                                      background:
                                        'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                      boxShadow:
                                        '0 10px 25px rgba(5, 150, 105, 0.3), 0 4px 10px rgba(5, 150, 105, 0.2)',
                                    }}
                                    initial={{ opacity: 0, scale: 0 }}
                                    animate={{ 
                                      opacity: [0, 1, 0.8, 1], 
                                      scale: [0, 1.2, 1, 1] 
                                    }}
                                    transition={{
                                      duration: 1.2,
                                      delay: 1.2 + index * 0.15,
                                      ease: 'easeOut',
                                      times: [0, 0.3, 0.7, 1]
                                    }}
                                  />
                            </div>
                          </div>
                        </motion.div>

                        {/* 우측 콘텐츠 영역 */}
                        <motion.div 
                          className="col-span-9"
                          initial={{ opacity: 0, x: 50 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ 
                            duration: 0.7, 
                            delay: 0.5 + index * 0.1, 
                            ease: 'easeOut' 
                          }}
                        >
                          <div className="py-8">
                            <article
                              id={`version-${getSafeId(changelog.id)}`}
                              data-version-id={changelog.id}
                              className="scroll-mt-32"
                            >
                              {/* 버전 헤더 */}
                              <div className="mb-8" data-version-anchor={changelog.id}>
                                <div className="flex items-end justify-between gap-4 mb-6 pb-4 border-b border-gray-200">
                                  <div className="flex items-baseline gap-4">
                                    <h2 className="text-4xl font-bold text-gray-900 tracking-tight">
                                      {changelog.id}
                                    </h2>
                                    {changelog.channel &&
                                      changelog.channel !== 'stable' && (
                                        <Badge
                                          variant="secondary"
                                          className="bg-gray-100"
                                        >
                                          {changelog.channel}
                                        </Badge>
                                      )}
                                  </div>
                                  {changelog.date && (
                                    <div className="text-gray-500 text-base">
                                      {changelog.date}
                                    </div>
                                  )}
                              </div>
                              {changelog.summary && (
                                <div className="text-gray-700 text-lg leading-relaxed mb-6 prose prose-lg max-w-none">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm, remarkBreaks]}
                              rehypePlugins={[rehypeHighlight, rehypeSlug]}
                              components={{
                                p: ({ children }) => (
                                  <p className="text-gray-700 leading-relaxed font-normal mb-4 whitespace-pre-line">
                                    {children}
                                  </p>
                                ),
                                br: () => <br className="my-1" />,
                                ul: ({ children }) => (
                                  <ul className="list-none pl-0 space-y-3 my-4">
                                    {children}
                                  </ul>
                                ),
                                li: ({ children }) => (
                                  <li className="text-gray-700 pl-0 relative ml-6 leading-relaxed flex items-start gap-3">
                                    <span className="text-emerald-600 font-bold text-lg mt-0.5 flex-shrink-0">
                                      •
                                    </span>
                                    <span className="flex-1">{children}</span>
                                  </li>
                                ),
                                strong: ({ children }) => (
                                  <strong className="text-gray-900 font-semibold">
                                    {children}
                                  </strong>
                                ),
                                code: (mdProps: any) => {
                                  const { inline, children, className } =
                                    mdProps || {};
                                  // 인라인/블록 코드 자동 감지 로직
                                  const isInline =
                                    inline === true ||
                                    (inline !== false &&
                                      !className &&
                                      !String(children).includes('\n') &&
                                      String(children).length < 100);

                                  return isInline ? (
                                    <code className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                                      {children}
                                    </code>
                                  ) : (
                                    <div className="relative group my-4">
                                      <pre className="!bg-gray-900 text-gray-100 rounded-xl p-6 overflow-x-auto border border-gray-200 shadow-sm">
                                        <code
                                          className={`block text-gray-100 bg-transparent font-mono text-sm leading-relaxed ${className || ''}`}
                                        >
                                          {children}
                                        </code>
                                      </pre>
                                      <CodeCopyButton code={String(children)} />
                                    </div>
                                  );
                                },
                                img: ({ src, alt }) => (
                                  <div className="group relative mx-auto my-6 max-w-[560px] md:max-w-[720px]">
                                    <div className="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-md">
                                      <img
                                        src={src}
                                        alt={alt}
                                        className="w-full h-auto cursor-zoom-in"
                                        onClick={() => {
                                          console.log('Image clicked!', {
                                            src,
                                            alt,
                                          });
                                          setImageModal({
                                            src: src || '',
                                            alt: alt || '',
                                          });
                                        }}
                                        loading="lazy"
                                      />
                                    </div>
                                  </div>
                                ),
                                blockquote: ({ children }) => (
                                  <blockquote className="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-emerald-50/50 rounded-r-lg italic text-gray-700">
                                    {children}
                                  </blockquote>
                                ),
                              }}
                            >
                              {changelog.summary}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>

                          {/* 섹션 콘텐츠 */}
                          {changelog.sections && changelog.sections.length > 0 ? (
                            <div className="space-y-12">
                              {changelog.sections.map((section, sectionIndex) => (
                                <ChangeSectionComponent
                                  key={sectionIndex}
                                  section={section}
                                  setImageModal={setImageModal}
                                />
                              ))}
                            </div>
                          ) : (
                            // 기존 항목별 뷰 (하위 호환성)
                            <div className="space-y-4">
                              {changelog.entries.map((entry, entryIndex) => (
                                <ChangeItemComponent
                                  key={entryIndex}
                                  item={entry}
                                />
                              ))}
                            </div>
                          )}
                            </article>
                          </div>
                        </motion.div>
                      </div>
                    </div>
                  </div>

                  {/* 모바일 레이아웃: 단순한 버전별 콘텐츠 */}
                  <div className="lg:hidden">
                    <div className="container mx-auto px-6 py-8">
                      <article
                        id={`version-${getSafeId(changelog.id)}`}
                        data-version-id={changelog.id}
                        className="scroll-mt-32"
                      >
                        {/* 모바일 버전 헤더 */}
                        <div className="mb-8" data-version-anchor={changelog.id}>
                          <div className="flex flex-col gap-4 mb-6 pb-4 border-b border-gray-200">
                            <div className="flex items-center justify-between">
                              <h2 className="text-3xl font-bold text-gray-900 tracking-tight">
                                {changelog.id}
                              </h2>
                              {changelog.channel &&
                                changelog.channel !== 'stable' && (
                                  <Badge
                                    variant="secondary"
                                    className="bg-gray-100"
                                  >
                                    {changelog.channel}
                                  </Badge>
                                )}
                            </div>
                            {changelog.date && (
                              <div className="text-gray-500 text-sm">
                                {formatDate(changelog.date)}
                              </div>
                            )}
                          </div>
                          {changelog.summary && (
                            <div className="text-gray-700 text-base leading-relaxed mb-6 prose prose-base max-w-none">
                              <ReactMarkdown
                                remarkPlugins={[remarkGfm, remarkBreaks]}
                                rehypePlugins={[rehypeHighlight, rehypeSlug]}
                                components={{
                                  p: ({ children }) => (
                                    <p className="text-gray-700 leading-relaxed font-normal mb-4 whitespace-pre-line">
                                      {children}
                                    </p>
                                  ),
                                  br: () => <br className="my-1" />,
                                  ul: ({ children }) => (
                                    <ul className="list-none pl-0 space-y-3 my-4">
                                      {children}
                                    </ul>
                                  ),
                                  li: ({ children }) => (
                                    <li className="text-gray-700 pl-0 relative ml-6 leading-relaxed flex items-start gap-3">
                                      <span className="text-emerald-600 font-bold text-lg mt-0.5 flex-shrink-0">
                                        •
                                      </span>
                                      <span className="flex-1">{children}</span>
                                    </li>
                                  ),
                                  strong: ({ children }) => (
                                    <strong className="text-gray-900 font-semibold">
                                      {children}
                                    </strong>
                                  ),
                                  code: (mdProps: any) => {
                                    const { inline, children, className } =
                                      mdProps || {};
                                    const isInline =
                                      inline === true ||
                                      (inline !== false &&
                                        !className &&
                                        !String(children).includes('\n') &&
                                        String(children).length < 100);

                                    return isInline ? (
                                      <code className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                                        {children}
                                      </code>
                                    ) : (
                                      <div className="relative group my-4">
                                        <pre className="!bg-gray-900 text-gray-100 rounded-xl p-4 overflow-x-auto border border-gray-200 shadow-sm">
                                          <code
                                            className={`block text-gray-100 bg-transparent font-mono text-sm leading-relaxed ${className || ''}`}
                                          >
                                            {children}
                                          </code>
                                        </pre>
                                        <CodeCopyButton code={String(children)} />
                                      </div>
                                    );
                                  },
                                  img: ({ src, alt }) => (
                                    <div className="group relative mx-auto my-6 max-w-full">
                                      <div className="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-md">
                                        <img
                                          src={src}
                                          alt={alt}
                                          className="w-full h-auto cursor-zoom-in"
                                          onClick={() => {
                                            setImageModal({
                                              src: src || '',
                                              alt: alt || '',
                                            });
                                          }}
                                          loading="lazy"
                                        />
                                      </div>
                                    </div>
                                  ),
                                  blockquote: ({ children }) => (
                                    <blockquote className="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-emerald-50/50 rounded-r-lg italic text-gray-700">
                                      {children}
                                    </blockquote>
                                  ),
                                }}
                              >
                                {changelog.summary}
                              </ReactMarkdown>
                            </div>
                          )}
                        </div>

                          {/* 모바일 섹션 콘텐츠 */}
                          {changelog.sections && changelog.sections.length > 0 ? (
                            <div className="space-y-8">
                              {changelog.sections.map((section, sectionIndex) => (
                                <ChangeSectionComponent
                                  key={sectionIndex}
                                  section={section}
                                  setImageModal={setImageModal}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {changelog.entries.map((entry, entryIndex) => (
                                <ChangeItemComponent
                                  key={entryIndex}
                                  item={entry}
                                />
                              ))}
                            </div>
                          )}
                        </article>
                      </div>
                    </div>
                </>
              </motion.section>
            );
          })
        )}
      </motion.main>

      {/* Phase 2.1: 이미지 확대 모달 */}
      <Dialog open={!!imageModal} onOpenChange={() => setImageModal(null)}>
        <DialogContent className="!max-w-[80vw] !max-h-[80vh] overflow-hidden p-0 bg-white">
          <DialogHeader className="p-4 pb-2 border-b border-gray-100">
            <DialogTitle className="text-xl font-semibold text-gray-900 truncate">
              {imageModal?.alt || '이미지 확대'}
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 flex items-center justify-center bg-gray-50/30 h-full">
            {imageModal && (
              <img
                src={imageModal.src || ''}
                alt={imageModal.alt || ''}
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl bg-white"
                loading="lazy"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
