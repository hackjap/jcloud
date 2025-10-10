import { useRef, useEffect } from 'react';
import { Search, ArrowRight, Zap, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useSearchState } from '../lib/searchContext';
import { config } from '../lib/config';
import { useSearchNavigation } from '../hooks/useSearchNavigation';
import { useWorkspaceState } from '../lib/workspaceContext';
import TypingEffect from './TypingEffect';

interface SearchResult {
  id: string;
  title: string;
  description?: string;
  content_type: string;
  section?: string;
  highlights?: any[];
  relevance_score: number;
  context_type?: string;
  version?: string;
  created_at?: string;
  updated_at?: string;
}

export function HeroSection() {
  const searchInputRef = useRef<HTMLInputElement>(null);
  // 개별 결과 DOM 참조는 전용 훅에서 관리
  const navigate = useNavigate();
  const { selectedWorkspace } = useWorkspaceState();

  // HeroSection 전용 검색 상태 사용
  const {
    heroSearchState,
    setHeroSearchQuery,
    setHeroSearchFocus,
    setHeroSearchResults,
    setHeroIsSearching,
    setHeroSelectedIndex,
    setHeroShowDropdown,
    clearHeroSearch,
    executeHeroSearch,
  } = useSearchState();

  const {
    query: searchQuery,
    isFocused: isSearchFocused,
    searchResults,
    isSearching,
    selectedIndex,
    showDropdown,
  } = heroSearchState;

  // 검색어 하이라이트 함수 (서버는 원문만 주고, 클라이언트에서 안전하게 마킹)
  const highlightText = (text: string, query: string) => {
    if (!text || !query) return text;
    const safeQuery = query.trim();
    if (!safeQuery) return text;

    // 이미 존재할 수 있는 마크업 제거하여 XSS 및 중첩 방지
    const cleanText = text.replace(/<[^>]+>/g, '');
    try {
      const regex = new RegExp(`(${safeQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, 'gi');
      const parts = cleanText.split(regex);
      return parts.map((part, index) =>
        part.toLowerCase() === safeQuery.toLowerCase()
          ? <mark key={index} className="bg-yellow-200 px-1 rounded">{part}</mark>
          : part
      );
    } catch {
      // 정규식 생성 실패 시 원문 반환
      return cleanText;
    }
  };

  // 검색 결과 가져오기
  const fetchSearchResults = async (query: string) => {
    if (query.trim().length < 2) {
      setHeroSearchResults([]);
      setHeroShowDropdown(false);
      setHeroSelectedIndex(-1);
      return;
    }

    try {
      setHeroIsSearching(true);
      
      // 워크스페이스 필터 추가
      const searchParams = new URLSearchParams();
      searchParams.append('q', query.trim());
      searchParams.append('limit', '20');
      
      // 선택된 워크스페이스가 있으면 워크스페이스 필터 적용
      if (selectedWorkspace?.id) {
        searchParams.append('workspace_id', selectedWorkspace.id);
      }
      
      const response = await fetch(
        `${config.apiBaseUrl}/search?${searchParams.toString()}`
      );

      // 응답 상태 확인
      if (!response.ok) {
        console.warn(
          'Search API response not ok:',
          response.status,
          response.statusText
        );
        setHeroSearchResults([]);
        setHeroShowDropdown(true); // 에러 시에도 드롭다운 표시
        setHeroSelectedIndex(-1);
        return;
      }

      // Content-Type 확인
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.warn('Search API returned non-JSON response:', contentType);
        setHeroSearchResults([]);
        setHeroShowDropdown(true); // 에러 시에도 드롭다운 표시
        setHeroSelectedIndex(-1);
        return;
      }

      const data = await response.json();
      if (data.success && data.results) {
        // 백엔드에서 20개를 받되, 드롭다운에는 상위 5개만 표시 (관련도 순서 보장)
        setHeroSearchResults(data.results.slice(0, 5));
        setHeroShowDropdown(true);
        setHeroSelectedIndex(-1); // 새로운 검색 결과 시 선택 인덱스 초기화
      } else {
        setHeroSearchResults([]);
        setHeroShowDropdown(true); // 빈 결과 시에도 드롭다운 표시
        setHeroSelectedIndex(-1);
      }
    } catch (error) {
      console.warn('Search API error:', error);
      // 에러 발생 시에도 드롭다운을 표시
      setHeroSearchResults([]);
      setHeroShowDropdown(true);
      setHeroSelectedIndex(-1);
    } finally {
      setHeroIsSearching(false);
    }
  };

  // 메인 화면 진입 시 검색창 초기화
  useEffect(() => {
    clearHeroSearch();
  }, []);

  // 검색어 변경 시 결과 업데이트 (워크스페이스 변경도 감지)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim().length >= 2 && isSearchFocused) {
        fetchSearchResults(searchQuery);
      } else {
        setHeroSearchResults([]);
        setHeroShowDropdown(false); // 검색어가 부족하거나 포커스가 없으면 드롭다운 숨김
        setHeroSelectedIndex(-1);
      }
    }, 300); // 300ms 디바운스

    return () => clearTimeout(timeoutId);
  }, [searchQuery, isSearchFocused, selectedWorkspace?.id]);

  // 검색어 입력 시 즉시 드롭다운 표시
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setHeroSearchQuery(value);

    // 검색어가 2글자 이상이고 포커스가 있을 때만 드롭다운 표시
    if (value.trim().length >= 2 && isSearchFocused) {
      setHeroShowDropdown(true);
    } else {
      setHeroShowDropdown(false);
    }
  };

  // 검색 결과 선택
  const handleResultSelect = (result: SearchResult) => {
    navigate(`/context/${result.id}`);
    // 검색어는 유지하고 드롭다운만 닫기
    setHeroShowDropdown(false);
    setHeroSearchFocus(false);
    setHeroSelectedIndex(-1);
  };

  // 키보드 네비게이션 처리
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || searchResults.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch(e);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHeroSelectedIndex((prev: number) => {
          const nextIndex = prev < searchResults.length - 1 ? prev + 1 : -1;
          // 맨 하단에서 위로 이동 시 검색창으로 포커스 (선택 해제)
          if (nextIndex === -1) {
            searchInputRef.current?.focus();
          }
          return nextIndex;
        });
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHeroSelectedIndex((prev: number) => {
          const nextIndex = (prev === -1) ? (searchResults.length - 1) : (prev > 0 ? prev - 1 : -1);
          // 맨 상단에서 아래로 이동 시 검색창으로 포커스 (선택 해제)
          if (nextIndex === -1) {
            searchInputRef.current?.focus();
          }
          return nextIndex;
        });
        break;
      case 'Tab':
        e.preventDefault();
        if (e.shiftKey) {
          // Shift + Tab: 위로 이동
          setHeroSelectedIndex((prev: number) => {
            const nextIndex = prev > 0 ? prev - 1 : -1;
            // 맨 상단에서 위로 이동 시 검색창으로 포커스 (선택 해제)
            if (nextIndex === -1) {
              searchInputRef.current?.focus();
            }
            return nextIndex;
          });
        } else {
          // Tab: 아래로 이동
          setHeroSelectedIndex((prev: number) => {
            const nextIndex = prev < searchResults.length - 1 ? prev + 1 : -1;
            // 맨 하단에서 아래로 이동 시 검색창으로 포커스 (선택 해제)
            if (nextIndex === -1) {
              searchInputRef.current?.focus();
            }
            return nextIndex;
          });
        }
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
          handleResultSelect(searchResults[selectedIndex]);
        } else {
          handleSearch(e);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setHeroShowDropdown(false);
        setHeroSearchFocus(false);
        setHeroSelectedIndex(-1);
        break;
      default:
        break;
    }
  };

  // 커스텀 훅 사용
  const { setResultRef } = useSearchNavigation({
    selectedIndex,
    searchResultsLength: searchResults.length,
  });

  // 검색 실행 핸들러
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    executeHeroSearch();
  };

  // 포커스 이벤트 처리
  const handleFocus = () => {
    setHeroSearchFocus(true);
    // 포커스 시 검색어가 2글자 이상이면 드롭다운 표시
    if (searchQuery.trim().length >= 2) {
      setHeroShowDropdown(true);
    }
  };

  const handleBlur = () => {
    // 약간의 지연을 두어 클릭 이벤트가 처리될 수 있도록 함
    setTimeout(() => {
      setHeroSearchFocus(false);
      setHeroShowDropdown(false);
      setHeroSelectedIndex(-1);
    }, 200);
  };

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      // 검색창과 검색 결과 드롭다운 영역 확인
      if (searchInputRef.current && !searchInputRef.current.contains(target)) {
        // 검색 결과 드롭다운 클릭인지 확인
        const dropdown = document.querySelector(
          '[data-testid="search-dropdown"]'
        );
        if (dropdown && dropdown.contains(target)) {
          // 검색 결과 클릭이면 드롭다운을 닫지 않음
          return;
        }

        setHeroShowDropdown(false);
        setHeroSearchFocus(false);
        setHeroSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 스크롤 이동 함수
  const scrollToContextSection = () => {
    const scrollContainer = document.querySelector(
      '.landing-page-scroll-container'
    );
    const contextSection = document.querySelector(
      '.landing-page-section:nth-child(2)'
    ) as HTMLElement;

    if (scrollContainer && contextSection) {
      scrollContainer.scrollTo({
        top: contextSection.offsetTop,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="relative px-6 min-h-screen h-full w-full flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-100/30 overflow-hidden">
      {/* 장식적 배경 요소들 */}
      <div className="absolute inset-0">
        {/* 큰 원형 그라데이션들 */}
        <div className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] bg-gradient-radial-emerald-strong rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-20%] right-[-15%] w-[700px] h-[700px] bg-gradient-radial-emerald-medium rounded-full blur-3xl"></div>
        <div className="absolute top-[15%] right-[5%] w-80 h-80 bg-gradient-radial-emerald-soft rounded-full blur-2xl"></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] bg-gradient-radial-emerald-soft rounded-full blur-3xl"></div>

        {/* Enhanced Neural Network Design - 다채로운 에메랄드 색조의 AI 신경망 패턴 */}

        {/* 상단 좌측 영역 - 진한 색상 클러스터 */}
        <div
          className="absolute top-[5%] left-[8%] w-10 h-10 bg-emerald-700/80 rounded-full animate-node-glow shadow-lg shadow-emerald-700/40"
          style={{ animationDelay: '0s' }}
        ></div>
        <div
          className="absolute top-[12%] left-[15%] w-6 h-6 bg-emerald-200/60 rounded-full animate-neural-pulse shadow-md shadow-emerald-200/30"
          style={{ animationDelay: '0.3s' }}
        ></div>
        <div
          className="absolute top-[8%] left-[25%] w-7 h-7 bg-emerald-600/70 rounded-full animate-node-glow shadow-md shadow-emerald-600/35"
          style={{ animationDelay: '0.6s' }}
        ></div>
        <div
          className="absolute top-[15%] left-[35%] w-4 h-4 bg-emerald-300/45 rounded-full animate-neural-pulse"
          style={{ animationDelay: '0.9s' }}
        ></div>

        {/* 상단 중앙 영역 - 밝은 색상 클러스터 */}
        <div
          className="absolute top-[3%] left-[45%] w-8 h-8 bg-emerald-200/65 rounded-full animate-node-glow shadow-lg shadow-emerald-200/35"
          style={{ animationDelay: '1.2s' }}
        ></div>
        <div
          className="absolute top-[10%] left-[55%] w-5 h-5 bg-emerald-800/75 rounded-full animate-neural-pulse shadow-md shadow-emerald-800/40"
          style={{ animationDelay: '1.5s' }}
        ></div>
        <div
          className="absolute top-[6%] left-[65%] w-4 h-4 bg-emerald-400/55 rounded-full animate-node-glow"
          style={{ animationDelay: '1.8s' }}
        ></div>

        {/* 상단 우측 영역 - 중간 톤 혼합 */}
        <div
          className="absolute top-[4%] right-[8%] w-12 h-12 bg-emerald-500/85 rounded-full animate-neural-pulse shadow-xl shadow-emerald-500/45"
          style={{ animationDelay: '2.1s' }}
        ></div>
        <div
          className="absolute top-[11%] right-[18%] w-7 h-7 bg-emerald-100/50 rounded-full animate-node-glow shadow-md shadow-emerald-100/25"
          style={{ animationDelay: '2.4s' }}
        ></div>
        <div
          className="absolute top-[16%] right-[28%] w-4 h-4 bg-emerald-700/65 rounded-full animate-neural-pulse"
          style={{ animationDelay: '2.7s' }}
        ></div>

        {/* 중앙 좌측 영역 - 어두운 그라데이션 */}
        <div
          className="absolute top-[25%] left-[5%] w-9 h-9 bg-emerald-900/70 rounded-full animate-node-glow shadow-lg shadow-emerald-900/35"
          style={{ animationDelay: '3s' }}
        ></div>
        <div
          className="absolute top-[35%] left-[12%] w-6 h-6 bg-emerald-300/65 rounded-full animate-neural-pulse shadow-md shadow-emerald-300/35"
          style={{ animationDelay: '3.3s' }}
        ></div>
        <div
          className="absolute top-[30%] left-[22%] w-5 h-5 bg-emerald-600/55 rounded-full animate-node-glow"
          style={{ animationDelay: '3.6s' }}
        ></div>
        <div
          className="absolute top-[42%] left-[18%] w-3 h-3 bg-emerald-200/40 rounded-full animate-neural-pulse"
          style={{ animationDelay: '3.9s' }}
        ></div>

        {/* 중앙 영역 (메인 콘텐츠 뒤) - 미묘한 색조 */}
        <div
          className="absolute top-[20%] left-[40%] w-4 h-4 bg-emerald-800/25 rounded-full animate-node-glow"
          style={{ animationDelay: '4.2s' }}
        ></div>
        <div
          className="absolute top-[25%] left-[50%] w-3 h-3 bg-emerald-100/20 rounded-full animate-neural-pulse"
          style={{ animationDelay: '4.5s' }}
        ></div>
        <div
          className="absolute top-[30%] left-[60%] w-5 h-5 bg-emerald-600/30 rounded-full animate-node-glow"
          style={{ animationDelay: '4.8s' }}
        ></div>
        <div
          className="absolute top-[35%] left-[45%] w-3 h-3 bg-emerald-400/22 rounded-full animate-neural-pulse"
          style={{ animationDelay: '5.1s' }}
        ></div>
        <div
          className="absolute top-[40%] left-[55%] w-4 h-4 bg-emerald-200/25 rounded-full animate-node-glow"
          style={{ animationDelay: '5.4s' }}
        ></div>

        {/* 중앙 우측 영역 - 밝은 포인트 */}
        <div
          className="absolute top-[22%] right-[5%] w-7 h-7 bg-emerald-300/75 rounded-full animate-neural-pulse shadow-lg shadow-emerald-300/40"
          style={{ animationDelay: '5.7s' }}
        ></div>
        <div
          className="absolute top-[32%] right-[15%] w-6 h-6 bg-emerald-800/80 rounded-full animate-node-glow shadow-md shadow-emerald-800/45"
          style={{ animationDelay: '6s' }}
        ></div>
        <div
          className="absolute top-[38%] right-[25%] w-4 h-4 bg-emerald-100/45 rounded-full animate-neural-pulse"
          style={{ animationDelay: '6.3s' }}
        ></div>
        <div
          className="absolute top-[45%] right-[18%] w-5 h-5 bg-emerald-500/60 rounded-full animate-node-glow"
          style={{ animationDelay: '6.6s' }}
        ></div>

        {/* 하단 중앙 영역 (메인 콘텐츠 뒤) - 온화한 색조 */}
        <div
          className="absolute top-[65%] left-[42%] w-4 h-4 bg-emerald-700/30 rounded-full animate-neural-pulse"
          style={{ animationDelay: '6.9s' }}
        ></div>
        <div
          className="absolute top-[70%] left-[52%] w-3 h-3 bg-emerald-200/22 rounded-full animate-node-glow"
          style={{ animationDelay: '7.2s' }}
        ></div>
        <div
          className="absolute top-[75%] left-[48%] w-5 h-5 bg-emerald-400/35 rounded-full animate-neural-pulse"
          style={{ animationDelay: '7.5s' }}
        ></div>
        <div
          className="absolute top-[68%] left-[58%] w-3 h-3 bg-emerald-600/25 rounded-full animate-node-glow"
          style={{ animationDelay: '7.8s' }}
        ></div>

        {/* 하단 좌측 영역 - 강렬한 대비 */}
        <div
          className="absolute top-[75%] left-[8%] w-9 h-9 bg-emerald-100/75 rounded-full animate-node-glow shadow-lg shadow-emerald-100/40"
          style={{ animationDelay: '8.1s' }}
        ></div>
        <div
          className="absolute top-[82%] left-[18%] w-6 h-6 bg-emerald-900/85 rounded-full animate-neural-pulse shadow-md shadow-emerald-900/45"
          style={{ animationDelay: '8.4s' }}
        ></div>
        <div
          className="absolute top-[78%] left-[28%] w-4 h-4 bg-emerald-400/50 rounded-full animate-node-glow"
          style={{ animationDelay: '8.7s' }}
        ></div>
        <div
          className="absolute top-[85%] left-[15%] w-7 h-7 bg-emerald-700/70 rounded-full animate-neural-pulse shadow-md shadow-emerald-700/35"
          style={{ animationDelay: '9s' }}
        ></div>

        {/* 하단 우측 영역 - 중간 톤 믹스 */}
        <div
          className="absolute top-[73%] right-[10%] w-10 h-10 bg-emerald-600/80 rounded-full animate-node-glow shadow-lg shadow-emerald-600/45"
          style={{ animationDelay: '9.3s' }}
        ></div>
        <div
          className="absolute top-[80%] right-[20%] w-6 h-6 bg-emerald-200/55 rounded-full animate-neural-pulse shadow-md shadow-emerald-200/30"
          style={{ animationDelay: '9.6s' }}
        ></div>
        <div
          className="absolute top-[87%] right-[15%] w-7 h-7 bg-emerald-800/75 rounded-full animate-node-glow shadow-md shadow-emerald-800/40"
          style={{ animationDelay: '9.9s' }}
        ></div>
        <div
          className="absolute top-[84%] right-[30%] w-5 h-5 bg-emerald-300/60 rounded-full animate-neural-pulse"
          style={{ animationDelay: '10.2s' }}
        ></div>

        {/* 하단 끝 영역 - 강조 포인트 */}
        <div
          className="absolute top-[92%] left-[25%] w-6 h-6 bg-emerald-500/70 rounded-full animate-node-glow shadow-md shadow-emerald-500/35"
          style={{ animationDelay: '10.5s' }}
        ></div>
        <div
          className="absolute top-[95%] left-[45%] w-4 h-4 bg-emerald-100/40 rounded-full animate-neural-pulse"
          style={{ animationDelay: '10.8s' }}
        ></div>
        <div
          className="absolute top-[93%] right-[35%] w-8 h-8 bg-emerald-900/65 rounded-full animate-node-glow shadow-md shadow-emerald-900/35"
          style={{ animationDelay: '11.1s' }}
        ></div>

        {/* 추가 미세 패턴들 - 다양한 농도로 분산 */}
        <div
          className="absolute top-[18%] left-[70%] w-3 h-3 bg-emerald-600/20 rounded-full animate-neural-pulse"
          style={{ animationDelay: '11.4s' }}
        ></div>
        <div
          className="absolute top-[52%] left-[8%] w-3 h-3 bg-emerald-200/18 rounded-full animate-node-glow"
          style={{ animationDelay: '11.7s' }}
        ></div>
        <div
          className="absolute top-[58%] right-[12%] w-3 h-3 bg-emerald-800/25 rounded-full animate-neural-pulse"
          style={{ animationDelay: '12s' }}
        ></div>
        <div
          className="absolute top-[48%] left-[75%] w-3 h-3 bg-emerald-300/22 rounded-full animate-node-glow"
          style={{ animationDelay: '12.3s' }}
        ></div>
        <div
          className="absolute top-[62%] left-[25%] w-3 h-3 bg-emerald-700/18 rounded-full animate-neural-pulse"
          style={{ animationDelay: '12.6s' }}
        ></div>

        {/* 추가 스포티한 액센트 패턴들 */}
        <div
          className="absolute top-[14%] left-[42%] w-2 h-2 bg-emerald-100/35 rounded-full animate-node-glow"
          style={{ animationDelay: '13s' }}
        ></div>
        <div
          className="absolute top-[28%] right-[42%] w-2 h-2 bg-emerald-900/40 rounded-full animate-neural-pulse"
          style={{ animationDelay: '13.3s' }}
        ></div>
        <div
          className="absolute top-[55%] left-[38%] w-2 h-2 bg-emerald-400/30 rounded-full animate-node-glow"
          style={{ animationDelay: '13.6s' }}
        ></div>
        <div
          className="absolute top-[72%] right-[48%] w-2 h-2 bg-emerald-200/35 rounded-full animate-neural-pulse"
          style={{ animationDelay: '13.9s' }}
        ></div>
        <div
          className="absolute top-[38%] left-[72%] w-2 h-2 bg-emerald-800/30 rounded-full animate-node-glow"
          style={{ animationDelay: '14.2s' }}
        ></div>
        <div
          className="absolute top-[64%] left-[15%] w-2 h-2 bg-emerald-600/25 rounded-full animate-neural-pulse"
          style={{ animationDelay: '14.5s' }}
        ></div>
      </div>

      <div className="container mx-auto max-w-9xl text-center relative z-10 py-4 md:py-8">
        {/* 메인 헤드라인 */}
        <div className="mb-6 md:mb-8 space-y-3 md:space-y-4">
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-tight text-gray-900 drop-shadow-sm min-h-[2em] flex flex-col items-center justify-center">
            <TypingEffect
              texts={[
                "AI 에이전트에 긴 프롬프트 복사하느라 지치셨나요?",
                "업무에 필요한 정보를 찾는데 오랜 시간을 쏟고 있나요?"
              ]}
              typingSpeed={60}
              deleteSpeed={40}
              variant="heading"
              textAlign="center"
              fontSize={{
                heading: "clamp(2rem, 8vw, 4.5rem)",
                default: "1rem",
                large: "1.25rem",
                small: "0.875rem"
              }}
              cursorColor="#000000"
              startDelay={500}
              highlights={[
                { pattern: "긴 프롬프트", color: "#059669" },
                { pattern: "오랜 시간", color: "#059669" },
              ]}
            />
          </h1>
          <div className="h-1 w-32 md:w-40 bg-gradient-to-r from-emerald-500 to-emerald-300 mx-auto rounded-full"></div>
        </div>

        {/* 서브 헤드라인 */}
        <p className="text-xl sm:text-2xl md:text-3xl text-gray-700 mb-8 md:mb-10 max-w-6xl mx-auto leading-relaxed font-medium px-4 drop-shadow-sm">
          <span className="text-emerald-700 font-semibold">컨텍스트 허브</span>
          가<span className="text-blue-700 font-semibold"> AI 작업</span>에
          필요한 모든 컨텍스트를 자동 주입하여
          <br className="hidden sm:block" />
          <span className="text-purple-700 font-semibold">
            간단한 프롬프트로 최고의 작업 결과
          </span>
          를 보장합니다.
        </p>

        {/* 강화된 대형 검색창 */}
        <div className="relative max-w-7xl mx-auto mb-8 md:mb-10 px-4">
          {/* 검색창 라벨 */}
          <div className="text-center mb-4 md:mb-6">
            <span className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-emerald-100 to-emerald-50 text-emerald-700 text-sm md:text-base font-semibold rounded-full border border-emerald-200/50 shadow-sm">
              <Search className="w-4 h-4 mr-2" />
              컨텍스트 검색
            </span>
          </div>

          {/* 배경 강조 효과 */}
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-100/20 via-emerald-50/30 to-emerald-100/20 rounded-3xl blur-3xl -z-10 scale-110"></div>
          <div className="relative group">
            <Search className="absolute left-6 md:left-8 top-1/2 transform -translate-y-1/2 text-gray-400 w-6 h-6 md:w-7 md:h-7 group-focus-within:text-emerald-500 transition-colors" />
            <Input
              ref={searchInputRef}
              placeholder="필요한 정보를 검색하여 찾아보세요."
              value={searchQuery}
              onChange={handleSearchInputChange}
              onKeyDown={handleSearchKeyDown}
              onFocus={handleFocus}
              onBlur={handleBlur}
              className="pl-16 md:pl-20 pr-32 md:pr-48 h-16 md:h-20 text-lg md:text-xl bg-white/95 backdrop-blur-md border-2 border-gray-200 rounded-2xl md:rounded-3xl shadow-xl hover:shadow-2xl focus-visible:ring-4 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500 transition-all duration-300 focus-visible:scale-[1.02] font-medium"
            />

            {/* 모던한 검색 버튼 - 포커스 상태에 반응 */}
            <div className="absolute right-2 md:right-3 top-1/2 transform -translate-y-1/2">
              <Button
                onClick={handleSearch}
                className="relative overflow-hidden bg-white border-2 border-emerald-500 text-emerald-600 h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl shadow-lg transition-all duration-300 text-sm md:text-base font-bold group transform hover:scale-105 group-focus-within:scale-105 hover:border-emerald-600 group-focus-within:border-emerald-600 hover:shadow-xl group-focus-within:shadow-xl"
                size="sm"
              >
                {/* 배경 애니메이션 - 포커스와 호버에 반응 */}
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-emerald-600 transform scale-x-0 group-hover:scale-x-100 group-focus-within:scale-x-100 transition-transform duration-300 origin-left"></div>

                {/* 아이콘과 텍스트 - z-index로 배경 위에 위치 */}
                <div className="relative z-10 flex items-center text-emerald-600 group-hover:text-white group-focus-within:text-white transition-colors duration-300">
                  <Search className="w-4 h-4 md:w-5 md:h-5 md:mr-3 group-hover:rotate-12 group-focus-within:rotate-12 transition-transform duration-300" />
                  <span className="hidden md:inline font-bold">검색하기</span>
                  <span className="md:hidden font-bold">검색</span>
                </div>

                {/* 글로우 효과 - 포커스와 호버에 반응 */}
                <div className="absolute inset-0 rounded-xl md:rounded-2xl bg-emerald-400/20 scale-110 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-hover:animate-pulse group-focus-within:animate-pulse transition-opacity duration-300 -z-10"></div>
              </Button>
            </div>
          </div>

          {/* 검색 결과 드롭다운 */}
          {(showDropdown || isSearching) && (
            <div
              className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto text-left"
              data-testid="search-dropdown"
            >
              {isSearching ? (
                <div
                  className="px-6 py-4 text-center text-gray-500"
                  data-testid="search-loading"
                >
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    검색 중...
                  </div>
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((result, index) => (
                  <div
                    key={result.id}
                    data-testid="search-result"
                    onClick={() => handleResultSelect(result)}
                    onMouseDown={e => {
                      // mousedown에서 미리 처리하여 외부 클릭 핸들러보다 먼저 실행
                      e.preventDefault();
                      handleResultSelect(result);
                    }}
                    className={`px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors ${
                      index === selectedIndex ? 'bg-gray-50' : ''
                    }`}
                    onMouseEnter={() => setHeroSelectedIndex(index)}
                    ref={setResultRef(index)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate">
                          {highlightText(result.title, searchQuery)}
                        </div>
                        <div
                          className="text-sm text-gray-600 truncate mt-1"
                          data-testid="search-result-description"
                        >
                          {highlightText(
                            (result.description || '').substring(0, 130),
                            searchQuery
                          )}
                          ...
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <span
                          className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full font-medium whitespace-nowrap"
                          data-testid="search-result-version"
                        >
                          v{result.version || '1.0.0'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-center text-gray-500">
                  검색 결과가 없습니다.
                </div>
              )}
            </div>
          )}
        </div>

        {/* CTA 버튼들 */}
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center px-4">
          <Button
            onClick={() => navigate('/mcp-server')}
            size="lg"
            className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold px-6 md:px-8 py-3 md:py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group w-full sm:min-w-[200px] sm:w-auto"
          >
            <Zap className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3 group-hover:animate-pulse" />
            MCP 연동하기
            <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-1 md:ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>

          <Button
            onClick={scrollToContextSection}
            variant="outline"
            size="lg"
            className="border-2 border-gray-300 hover:border-emerald-500 text-gray-700 hover:text-emerald-700 font-semibold px-6 md:px-8 py-3 md:py-4 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 bg-white/90 backdrop-blur-md hover:bg-emerald-50/90 group w-full sm:min-w-[200px] sm:w-auto"
          >
            전체 컨텍스트 둘러보기
            <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-1 md:ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>

        {/* 부가 설명 */}
        <p className="text-gray-500 text-base md:text-lg mt-6 md:mt-8 max-w-4xl mx-auto px-4 leading-relaxed">
          더 이상 긴 프롬프트에 일일이 컨텍스트를 복사하지 마세요.
          <br className="hidden sm:block" />
          컨텍스트 허브를 통해 AI 작업 효율성을 극대화할 수 있습니다.
        </p>
      </div>

      {/* 스크롤 인디케이터 */}
      <div className="absolute bottom-4 md:bottom-6 left-1/2 flex flex-col items-center scroll-indicator z-10">
        <p className="text-gray-400 text-xs mb-2 font-medium">
          스크롤하여 더 보기
        </p>
        <ChevronDown className="w-5 h-5 text-gray-400" />
      </div>
    </section>
  );
}
