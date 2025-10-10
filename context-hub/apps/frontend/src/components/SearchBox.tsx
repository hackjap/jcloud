import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, FileText, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// 디바운스 훅
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface SearchResult {
  id: string;
  type: 'project' | 'context';
  name: string;
  description?: string;
  projectName?: string;
}

interface SearchBoxProps {
  nodes: SearchResult[];
  onResultSelect: (nodeId: string) => void;
  onSearch?: (term: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBox: React.FC<SearchBoxProps> = ({
  nodes,
  onResultSelect,
  onSearch,
  placeholder = 'Search...',
  className,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredResults, setFilteredResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 디바운스된 검색어 (300ms 지연)
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // 검색 결과 필터링 (디바운스된 검색어 사용)
  const performSearch = useCallback(
    (term: string) => {
      if (!term.trim()) {
        setFilteredResults([]);
        setIsOpen(false);
        return;
      }



      const lowerTerm = term.toLowerCase();
      const results = nodes.filter(node => {
        const name = node.name || '';
        const description = node.description || '';
        const projectName = node.projectName || '';

        return (
          name.toLowerCase().includes(lowerTerm) ||
          description.toLowerCase().includes(lowerTerm) ||
          projectName.toLowerCase().includes(lowerTerm)
        );
      });

      // 관련성 순 정렬
      const sortedResults = results.sort((a, b) => {
        const aNameMatch = a.name.toLowerCase().includes(lowerTerm);
        const bNameMatch = b.name.toLowerCase().includes(lowerTerm);

        if (aNameMatch && !bNameMatch) return -1;
        if (!aNameMatch && bNameMatch) return 1;

        if (a.type !== b.type) {
          return a.type === 'project' ? -1 : 1;
        }

        return a.name.localeCompare(b.name);
      });

      setFilteredResults(sortedResults.slice(0, 8)); // 최대 8개 결과
      setIsOpen(sortedResults.length > 0);
      setSelectedIndex(-1);
    },
    [nodes]
  );

  // 디바운스된 검색어가 변경될 때 검색 실행
  useEffect(() => {
    performSearch(debouncedSearchTerm);
    onSearch?.(debouncedSearchTerm);
  }, [debouncedSearchTerm, performSearch, onSearch]);

  // 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 키보드 네비게이션
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filteredResults.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < filteredResults.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredResults.length) {
          handleResultSelect(filteredResults[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleResultSelect = (result: SearchResult) => {
    onResultSelect(result.id);
    setSearchTerm('');
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.blur();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    // onSearch는 디바운스된 검색어로 호출되므로 여기서는 제거
  };

  const clearSearch = () => {
    setSearchTerm('');
    setIsOpen(false);
    setSelectedIndex(-1);
    // onSearch는 디바운스된 검색어로 호출되므로 여기서는 제거
    inputRef.current?.focus();
  };

  const getResultIcon = (type: string) => {
    return type === 'project' ? FolderOpen : FileText;
  };

  const getResultTypeLabel = (type: string) => {
    return type === 'project' ? '프로젝트' : '컨텍스트';
  };

  return (
    <div ref={searchRef} className={cn('relative w-full', className)}>
      {/* 검색 입력 */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => searchTerm && setIsOpen(filteredResults.length > 0)}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg bg-white text-sm 
                     focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500
                     hover:border-gray-400 transition-colors"
        />
        {searchTerm && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute inset-y-0 right-0 px-2 hover:bg-gray-100"
          >
            <X className="h-4 w-4 text-gray-400" />
          </Button>
        )}
      </div>

      {/* 검색 결과 드롭다운 */}
      {isOpen && filteredResults.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
          <div className="p-2">
            {filteredResults.map((result, index) => {
              const Icon = getResultIcon(result.type);
              const isSelected = index === selectedIndex;

              return (
                <div
                  key={result.id}
                  onClick={() => handleResultSelect(result)}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-md cursor-pointer transition-colors',
                    isSelected
                      ? 'bg-emerald-50 border border-emerald-200'
                      : 'hover:bg-gray-50'
                  )}
                >
                  <div
                    className={cn(
                      'flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0',
                      result.type === 'project'
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-emerald-100 text-emerald-600'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900 truncate">
                        {result.name}
                      </span>
                      <Badge
                        variant={
                          result.type === 'project' ? 'default' : 'secondary'
                        }
                        className="text-xs"
                      >
                        {getResultTypeLabel(result.type)}
                      </Badge>
                    </div>

                    {result.description && (
                      <p className="text-sm text-gray-600 truncate">
                        {result.description}
                      </p>
                    )}

                    {result.projectName && result.type === 'context' && (
                      <p className="text-xs text-gray-500 truncate">
                        프로젝트: {result.projectName}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 결과 카운트 */}
          <div className="border-t border-gray-100 px-3 py-2 bg-gray-50">
            <p className="text-xs text-gray-500 text-center">
              {filteredResults.length}개 결과 표시
              {filteredResults.length === 8 &&
                ' (더 많은 결과가 있을 수 있습니다)'}
            </p>
          </div>
        </div>
      )}

      {/* 검색어가 있지만 결과가 없는 경우 */}
      {isOpen && searchTerm && filteredResults.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-4 text-center">
            <Search className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              "{searchTerm}"에 대한 검색 결과가 없습니다
            </p>
            <p className="text-xs text-gray-500 mt-1">
              다른 키워드로 검색해보세요
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
