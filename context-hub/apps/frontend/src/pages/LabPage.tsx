 
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Network, ServerCog, Box, ArrowRight, FlaskConical, Search, BarChart3 } from 'lucide-react';

const TONES = {
  blue: {
    icon: 'bg-blue-50 text-blue-700 border-blue-200',
    ring: 'hover:ring-blue-200',
  },
  indigo: {
    icon: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    ring: 'hover:ring-indigo-200',
  },
  violet: {
    icon: 'bg-violet-50 text-violet-700 border-violet-200',
    ring: 'hover:ring-violet-200',
  },
  emerald: {
    icon: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ring: 'hover:ring-emerald-200',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-700 border-amber-200',
    ring: 'hover:ring-amber-200',
  },
  rose: {
    icon: 'bg-rose-50 text-rose-700 border-rose-200',
    ring: 'hover:ring-rose-200',
  },
};

export function LabPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');

  const items = useMemo(
    () => [
      {
        title: 'Document Parser',
        desc: '문서 변환 및 미리보기',
        icon: Box,
        to: '/documents-parser',
        tone: 'emerald',
        status: 'live',
      },
      // beta (샘플 데이터)
      {
        title: 'Service Status',
        desc: '플랫폼 내부 서비스 상태/지연 시간 모니터링',
        icon: ServerCog,
        to: '/lab/status',
        tone: 'blue',
        status: 'beta',
      },
      {
        title: 'LightRAG',
        desc: 'LightRAG 테스트 서버 접속',
        icon: Network,
        to: 'http://172.10.60.254:9621',
        tone: 'violet',
        status: 'beta',
        external: true,
      },
      // soon (개발 예정)
      {
        title: 'Context Analytics',
        desc: '컨텍스트 통계 및 사용량 대시보드',
        icon: BarChart3,
        to: null, // 아직 준비중
        tone: 'rose',
        status: 'soon',
      },
    ],
    []
  );

  const counts = useMemo(() => {
    return {
      all: items.length,
      live: items.filter(i => i.status === 'live').length,
      beta: items.filter(i => i.status === 'beta').length,
      soon: items.filter(i => i.status === 'soon').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const byQuery = !query.trim()
      ? items
      : items.filter(
          i =>
            i.title.toLowerCase().includes(query.toLowerCase()) ||
            i.desc.toLowerCase().includes(query.toLowerCase())
        );
    if (status === 'all') return byQuery;
    return byQuery.filter(i => i.status === status);
  }, [items, query, status]);

  return (
    <div className={'min-h-screen bg-gray-50'}>
      <div className="container mx-auto px-6 pt-10 pb-6">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 rounded-2xl shadow-sm border border-gray-100/50 -z-10" />
          <div className="relative px-8 py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center shadow-sm">
                  <FlaskConical className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 tracking-tight leading-tight">
                    LAB
                  </h1>
                  <div className="mt-2 h-0.5 w-20 bg-gradient-to-r from-gray-600 to-transparent rounded-full opacity-60" />
                </div>
              </div>
              <div className="w-full sm:w-96">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search in LAB"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    className="bg-white pl-9"
                    aria-label="Search in Lab"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6">
        <Tabs value={status} onValueChange={v => setStatus(v)} className="mb-6">
          <TabsList aria-label="Filter by availability">
            <TabsTrigger value="all">
              All
              <Badge
                className="ml-2 bg-gray-100 text-gray-700"
                variant="secondary"
              >
                {counts.all}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="live">
              Live
              <Badge
                className="ml-2 bg-blue-100 text-blue-800 border-blue-200"
                variant="secondary"
              >
                {counts.live}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="beta">
              Beta
              <Badge
                className="ml-2 bg-indigo-100 text-indigo-800 border-indigo-200"
                variant="secondary"
              >
                {counts.beta}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="soon">
              Soon
              <Badge
                className="ml-2 bg-gray-100 text-gray-700"
                variant="secondary"
              >
                {counts.soon}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="container mx-auto px-6 pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(item => {
          const Icon = item.icon;
          const tone = (TONES as any)[item.tone] || TONES.blue;
          const isDisabled = !item.to;
          const isExternal = (item as any).external;
          const badge =
            item.status === 'live'
              ? {
                  text: 'LIVE',
                  className:
                    'bg-emerald-100 text-emerald-800 border-emerald-200',
                }
              : item.status === 'beta'
                ? {
                    text: 'BETA',
                    className: 'bg-amber-100 text-amber-800 border-amber-200',
                  }
                : {
                    text: 'SOON',
                    className: 'bg-gray-100 text-gray-700 border-gray-200',
                  };

          const CardBody = (
            <Card
              className={`transition-all duration-200 ring-1 ring-gray-200 bg-white/70 backdrop-blur-sm relative ${
                isDisabled
                  ? 'opacity-60 cursor-not-allowed'
                  : 'hover:shadow-md hover:-translate-y-0.5'
              } ${tone.ring}`}
            >
              <CardHeader className="flex-row items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center ${tone.icon}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <CardTitle className="truncate">{item.title}</CardTitle>
                </div>
                <Badge
                  variant="secondary"
                  className={`mt-1 text-[10px] px-2 py-0.5 ${badge.className}`}
                >
                  {badge.text}
                </Badge>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <p className="text-sm text-gray-600">{item.desc}</p>
                <span
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-full border bg-white text-gray-600 ${
                    isDisabled
                      ? ''
                      : 'group-hover:bg-gray-900 group-hover:text-white'
                  } transition-colors`}
                  aria-hidden
                >
                  <ArrowRight className="w-4 h-4" />
                </span>
              </CardContent>
            </Card>
          );

          if (isDisabled) {
            return (
              <div
                key={item.title}
                className="group block rounded-xl"
                aria-label={`${item.title} 준비중`}
                aria-disabled
              >
                {CardBody}
              </div>
            );
          }

          if (isExternal) {
            return (
              <a
                key={item.title}
                href={item.to || '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-300 rounded-xl"
                aria-label={`${item.title} 새 탭에서 열기`}
              >
                {CardBody}
              </a>
            );
          }

          return (
            <Link
              key={item.title}
              to={item.to || '/'}
              className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-300 rounded-xl"
              aria-label={`${item.title} 열기`}
            >
              {CardBody}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
