import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { CheckCircle2, Clock } from 'lucide-react';

interface Library {
  name: string;
  source: string;
  tokens: string;
  snippets: string;
  update: string;
  status: 'completed' | 'pending';
}

// 임시 데이터 - 실제로는 API에서 가져올 예정
const allLibraries: Library[] = [
  {
    name: "Next.js",
    source: "/vercel/next.js",
    tokens: "572.3K",
    snippets: "3.9K",
    update: "1 week",
    status: "completed"
  },
  {
    name: "React",
    source: "react.dev",
    tokens: "393.1K",
    snippets: "2.1K",
    update: "2 days",
    status: "completed"
  },
  {
    name: "Tailwind CSS",
    source: "tailwindcss.com/docs",
    tokens: "501.3K",
    snippets: "2.3K",
    update: "2 days",
    status: "completed"
  },
  {
    name: "n8n",
    source: "/n8n-io/n8n-docs",
    tokens: "267.1K",
    snippets: "1.2K",
    update: "11 hours",
    status: "completed"
  },
  {
    name: "Shadcn UI",
    source: "/shadcn-ui/ui",
    tokens: "175.4K",
    snippets: "1.1K",
    update: "1 week",
    status: "completed"
  },
  {
    name: "Supabase",
    source: "/supabase/supabase",
    tokens: "870K",
    snippets: "5.5K",
    update: "1 week",
    status: "completed"
  },
  {
    name: "LangGraph",
    source: "/langchain-ai/langgraph",
    tokens: "399.1K",
    snippets: "1.8K",
    update: "1 week",
    status: "completed"
  },
  {
    name: "FastAPI",
    source: "/tiangolo/fastapi",
    tokens: "154.3K",
    snippets: "1K",
    update: "1 day",
    status: "completed"
  },
  {
    name: "Vue.js",
    source: "vuejs.org",
    tokens: "245.2K",
    snippets: "1.5K",
    update: "3 days",
    status: "completed"
  },
  {
    name: "Angular",
    source: "angular.io",
    tokens: "320.1K",
    snippets: "2.2K",
    update: "5 days",
    status: "completed"
  },
  {
    name: "Svelte",
    source: "svelte.dev",
    tokens: "180.5K",
    snippets: "1.3K",
    update: "1 week",
    status: "completed"
  },
  {
    name: "Nuxt.js",
    source: "nuxt.com",
    tokens: "290.8K",
    snippets: "1.9K",
    update: "2 days",
    status: "completed"
  }
];

const ITEMS_PER_PAGE = 10;

export function FullLibraryListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // URL 쿼리 파라미터에서 검색어 가져오기
  useEffect(() => {
    const searchFromUrl = searchParams.get('search');
    if (searchFromUrl) {
      setSearchQuery(searchFromUrl);
    }
  }, [searchParams]);

  // 검색 필터링
  const filteredLibraries = useMemo(() => {
    if (!searchQuery.trim()) {
      return allLibraries;
    }
    return allLibraries.filter(library =>
      library.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      library.source.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // 페이지네이션
  const totalPages = Math.ceil(filteredLibraries.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentLibraries = filteredLibraries.slice(startIndex, endIndex);

  const handleRowClick = (libraryName: string) => {
    navigate(`/detail/${libraryName.toLowerCase().replace(/\s+/g, '-')}`);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <section className="px-6 py-8">
      <div className="container mx-auto max-w-6xl">
        {/* 페이지 헤더 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">All Libraries</h1>
          <p className="text-muted-foreground">
            Browse all {filteredLibraries.length} libraries and frameworks
          </p>
        </div>

        {/* 검색바 */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input 
              placeholder="Search libraries..." 
              value={searchQuery}
              onChange={(e) => {
                const newQuery = e.target.value;
                setSearchQuery(newQuery);
                setCurrentPage(1); // 검색 시 첫 페이지로 이동
                
                // URL 쿼리 파라미터 업데이트
                if (newQuery.trim()) {
                  setSearchParams({ search: newQuery });
                } else {
                  setSearchParams({});
                }
              }}
              className="pl-10"
            />
          </div>
        </div>

        {/* 라이브러리 테이블 */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          {/* 테이블 헤더 */}
          <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-muted/30 border-b border-border">
            <div className="col-span-3">
              <span className="uppercase tracking-wider text-muted-foreground">Name</span>
            </div>
            <div className="col-span-3 hidden md:block">
              <span className="uppercase tracking-wider text-muted-foreground">Source</span>
            </div>
            <div className="col-span-2 hidden sm:block">
              <span className="uppercase tracking-wider text-muted-foreground">Tokens</span>
            </div>
            <div className="col-span-2 hidden sm:block">
              <span className="uppercase tracking-wider text-muted-foreground">Snippets</span>
            </div>
            <div className="col-span-2">
              <span className="uppercase tracking-wider text-muted-foreground">Update</span>
            </div>
          </div>

          {/* 테이블 바디 */}
          {currentLibraries.map((library, index) => (
            <div 
              key={index}
              className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors cursor-pointer"
              onClick={() => handleRowClick(library.name)}
            >
              <div className="col-span-3 flex items-center gap-2">
                <span className="text-emerald-600">{library.name}</span>
              </div>
              <div className="col-span-3 hidden md:flex items-center">
                <span className="text-muted-foreground">{library.source}</span>
              </div>
              <div className="col-span-2 hidden sm:flex items-center">
                <span className="text-muted-foreground">{library.tokens}</span>
              </div>
              <div className="col-span-2 hidden sm:flex items-center">
                <span className="text-muted-foreground">{library.snippets}</span>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <span className="text-muted-foreground">{library.update}</span>
                {library.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Clock className="w-4 h-4 text-orange-500" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredLibraries.length)} of {filteredLibraries.length} results
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <Button
                    key={page}
                    variant={page === currentPage ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePageChange(page)}
                    className="w-8 h-8 p-0"
                  >
                    {page}
                  </Button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
} 