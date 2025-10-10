import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// 각 검색창별 완전 독립적인 상태
interface SearchState {
  query: string;
  isFocused: boolean;
  searchResults: any[];
  isSearching: boolean;
  selectedIndex: number;
  showDropdown: boolean;
}

interface SearchContextType {
  // 각 검색창별 독립적인 상태
  headerSearchState: SearchState;
  heroSearchState: SearchState;
  
  // Header 검색창 메서드
  setHeaderSearchQuery: (query: string) => void;
  setHeaderSearchFocus: (isFocused: boolean) => void;
  setHeaderSearchResults: (results: any[]) => void;
  setHeaderIsSearching: (isSearching: boolean) => void;
  setHeaderSelectedIndex: (index: number | ((prev: number) => number)) => void;
  setHeaderShowDropdown: (show: boolean) => void;
  clearHeaderSearch: () => void;
  
  // HeroSection 검색창 메서드
  setHeroSearchQuery: (query: string) => void;
  setHeroSearchFocus: (isFocused: boolean) => void;
  setHeroSearchResults: (results: any[]) => void;
  setHeroIsSearching: (isSearching: boolean) => void;
  setHeroSelectedIndex: (index: number | ((prev: number) => number)) => void;
  setHeroShowDropdown: (show: boolean) => void;
  clearHeroSearch: () => void;
  
  // 공통 검색 실행
  executeSearch: (query?: string) => void;
  executeHeroSearch: (query?: string) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

const initialSearchState: SearchState = {
  query: '',
  isFocused: false,
  searchResults: [],
  isSearching: false,
  selectedIndex: -1,
  showDropdown: false,
};

export function SearchProvider({ children }: { children: ReactNode }) {
  // 각 검색창별 완전 독립적인 상태
  const [headerSearchState, setHeaderSearchState] = useState<SearchState>(initialSearchState);
  const [heroSearchState, setHeroSearchState] = useState<SearchState>(initialSearchState);
  
  const navigate = useNavigate();
  const location = useLocation();

  // URL에서 검색어 복구 (Header 검색창에만 적용)
  React.useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const urlSearchQuery = searchParams.get('search') || '';
    
    if (urlSearchQuery !== headerSearchState.query) {
      setHeaderSearchState(prev => ({
        ...prev,
        query: urlSearchQuery,
      }));
    }
  }, [location.search]);

  // Header 검색창 메서드
  const setHeaderSearchQuery = useCallback((query: string) => {
    setHeaderSearchState(prev => ({
      ...prev,
      query,
    }));
  }, []);

  const setHeaderSearchFocus = useCallback((isFocused: boolean) => {
    setHeaderSearchState(prev => ({
      ...prev,
      isFocused,
    }));
  }, []);

  const setHeaderSearchResults = useCallback((results: any[]) => {
    setHeaderSearchState(prev => ({
      ...prev,
      searchResults: results,
    }));
  }, []);

  const setHeaderIsSearching = useCallback((isSearching: boolean) => {
    setHeaderSearchState(prev => ({
      ...prev,
      isSearching,
    }));
  }, []);

  const setHeaderSelectedIndex = useCallback((index: number | ((prev: number) => number)) => {
    setHeaderSearchState(prev => ({
      ...prev,
      selectedIndex: typeof index === 'function' ? index(prev.selectedIndex) : index,
    }));
  }, []);

  const setHeaderShowDropdown = useCallback((show: boolean) => {
    setHeaderSearchState(prev => ({
      ...prev,
      showDropdown: show,
    }));
  }, []);

  const clearHeaderSearch = useCallback(() => {
    setHeaderSearchState(prev => ({
      ...prev,
      query: '',
      showDropdown: false,
      searchResults: [],
      selectedIndex: -1,
    }));
  }, []);

  // HeroSection 검색창 메서드
  const setHeroSearchQuery = useCallback((query: string) => {
    setHeroSearchState(prev => ({
      ...prev,
      query,
    }));
  }, []);

  const setHeroSearchFocus = useCallback((isFocused: boolean) => {
    setHeroSearchState(prev => ({
      ...prev,
      isFocused,
    }));
  }, []);

  const setHeroSearchResults = useCallback((results: any[]) => {
    setHeroSearchState(prev => ({
      ...prev,
      searchResults: results,
    }));
  }, []);

  const setHeroIsSearching = useCallback((isSearching: boolean) => {
    setHeroSearchState(prev => ({
      ...prev,
      isSearching,
    }));
  }, []);

  const setHeroSelectedIndex = useCallback((index: number | ((prev: number) => number)) => {
    setHeroSearchState(prev => ({
      ...prev,
      selectedIndex: typeof index === 'function' ? index(prev.selectedIndex) : index,
    }));
  }, []);

  const setHeroShowDropdown = useCallback((show: boolean) => {
    setHeroSearchState(prev => ({
      ...prev,
      showDropdown: show,
    }));
  }, []);

  const clearHeroSearch = useCallback(() => {
    setHeroSearchState(prev => ({
      ...prev,
      query: '',
      showDropdown: false,
      searchResults: [],
      selectedIndex: -1,
    }));
  }, []);

  // 공통 검색 실행
  const executeSearch = useCallback((query?: string) => {
    const searchQuery = query || headerSearchState.query;
    
    if (searchQuery.trim()) {
      navigate(`/contexts?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/contexts');
    }
    
    // Header 검색창 상태 초기화
    setHeaderSearchState(prev => ({
      ...prev,
      showDropdown: false,
      selectedIndex: -1,
    }));
  }, [headerSearchState.query, navigate]);

  // HeroSection 전용 검색 실행
  const executeHeroSearch = useCallback((query?: string) => {
    const searchQuery = query || heroSearchState.query;
    
    if (searchQuery.trim()) {
      navigate(`/contexts?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/contexts');
    }
    
    // HeroSection 검색창 상태 초기화 (검색어 포함) - 지연 실행
    setTimeout(() => {
      setHeroSearchState(prev => ({
        ...prev,
        query: '',
        showDropdown: false,
        searchResults: [],
        selectedIndex: -1,
      }));
    }, 100); // 100ms 지연으로 입력 완료 후 초기화
  }, [heroSearchState.query, navigate]);

  const value: SearchContextType = {
    headerSearchState,
    heroSearchState,
    setHeaderSearchQuery,
    setHeaderSearchFocus,
    setHeaderSearchResults,
    setHeaderIsSearching,
    setHeaderSelectedIndex,
    setHeaderShowDropdown,
    clearHeaderSearch,
    setHeroSearchQuery,
    setHeroSearchFocus,
    setHeroSearchResults,
    setHeroIsSearching,
    setHeroSelectedIndex,
    setHeroShowDropdown,
    clearHeroSearch,
    executeSearch,
    executeHeroSearch,
  };

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  );
}

export function useSearchState() {
  const context = useContext(SearchContext);
  if (context === undefined) {
    throw new Error('useSearchState must be used within a SearchProvider');
  }
  return context;
} 