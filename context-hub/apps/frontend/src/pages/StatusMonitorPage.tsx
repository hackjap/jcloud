/* eslint-disable */
import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { config } from '../lib/config';

// Paths are relative to apiBase except the frontend static check
const probes = [
  {
    name: 'Frontend (React)',
    path: '/index.html', // same-origin static file
    parse: (_res, ms) => ({
      status: 'up',
      message: 'static ok',
      latency: ms,
    }),
  },
  {
    name: 'API (core)',
    path: '/health',
    parse: (res, ms) => ({
      status: res?.status === 'healthy' ? 'up' : 'down',
      message: res?.message ?? 'no message',
      latency: ms,
    }),
  },
  {
    name: 'Document Conversion (Python)',
    path: '/document-conversion/health',
    parse: (res, ms) => ({
      status: res?.status === 'ok' || res?.status === 'healthy' ? 'up' : 'down',
      message: res?.service ?? 'doc-conversion',
      latency: ms,
    }),
  },
  {
    name: 'Database (Postgres)',
    path: '/search?q=healthcheck&limit=1',
    parse: (res, ms) => ({
      status: res?.success ? 'up' : 'down',
      message: res?.success ? 'query ok' : 'query failed',
      latency: ms,
    }),
  },
];

export function StatusMonitorPage() {
  const [results, setResults] = useState(() =>
    probes.map(p => ({
      name: p.name,
      status: 'unknown',
      message: '-',
      latency: null,
      lastCheckedAt: null,
    }))
  );
  const [isLoading, setIsLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const timerRef = useRef(null);
  const [countdown, setCountdown] = useState(5);
  const [pulse, setPulse] = useState(0); // (deprecated) remain harmless
  const [uptimeTick, setUptimeTick] = useState(0); // 업타임 섹션 강제 리렌더 트리거

  const apiBase = config.apiBaseUrl?.replace(/\/$/, '');

  // SSE 제거: 3초 폴링만 유지

  const checkAll = async () => {
    if (!apiBase) return;
    setIsLoading(true);
    try {
      // 1) Try unified status endpoint first
      try {
        const resp = await fetch(`${apiBase}/status`);
        if (resp.ok) {
          const data = await resp.json();
          if (data && Array.isArray(data.services)) {
            const mapped = data.services.map(s => ({
              name: s.name,
              status: s.status === 'up' ? 'up' : 'down',
              message: s.message || '-',
              latency: typeof s.latency_ms === 'number' ? s.latency_ms : null,
              lastCheckedAt: Date.now(),
            }));
            setResults(mapped);
            // 통합 엔드포인트 성공 시에도 트래픽 펄스 발생
            setPulse(p => p + 1);
            return;
          }
        }
      } catch {}

      // 2) Fallback to individual probes
      const newResults = [];
      for (const p of probes) {
        const start = performance.now();
        try {
          const target = p.path.startsWith('/index.html')
            ? p.path
            : `${apiBase}${p.path}`;
          const resp = await fetch(target);
          const ms = Math.round(performance.now() - start);
          let data = null;
          try {
            data = await resp.json();
          } catch {}
          const parsed = p.parse(data, ms);
          newResults.push({
            name: p.name,
            status: parsed.status,
            message: parsed.message,
            latency: parsed.latency,
            lastCheckedAt: Date.now(),
          });
        } catch (e) {
          const ms = Math.round(performance.now() - start);
          newResults.push({
            name: p.name,
            status: 'down',
            message: 'request failed',
            latency: ms,
            lastCheckedAt: Date.now(),
          });
        }
      }
      setResults(newResults);
      // 실제 요청 완료 시점에 트래픽 펄스 발행
      setPulse(p => p + 1);
      // Uptime 섹션 강제 리렌더를 위해 가벼운 상태 토글 (무효 set도 가능하지만 명시적으로 타임스탬프 저장)
      setUptimeTick(Date.now());
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAll();
  }, []);

  useEffect(() => {
    if (!autoRefresh) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setCountdown(0);
      return;
    }
    setCountdown(5);
    timerRef.current = window.setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          checkAll();
          return 5;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [autoRefresh]);

  const overall = useMemo(() => {
    const hasDown = results.some(r => r.status === 'down');
    const known = results.filter(r => r.status !== 'unknown');
    const avgMs = known.length
      ? Math.round(
          known.reduce((s, r) => s + (r.latency || 0), 0) / known.length
        )
      : 0;
    return { status: hasDown ? 'degraded' : 'healthy', avgMs };
  }, [results]);

  // moved to separate component

  // --- Overall uptime (mock) helpers for UI-only stage ---
  const generateHistory = (name, days = 90) => {
    const seed = name.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
    return Array.from({ length: days }, (_, i) => (i * 13 + seed) % 100 > 2);
  };

  const serviceHistories = useMemo(
    () =>
      results.map(r => ({
        name: r.name,
        history: generateHistory(r.name, 90),
      })),
    [results]
  );

  const overallUptime = useMemo(() => {
    const pct = arr => (arr.filter(Boolean).length / arr.length) * 100;
    const mergePercent = days => {
      if (serviceHistories.length === 0) return 100;
      const slices = serviceHistories.map(h => h.history.slice(-days));
      const values = slices.map(pct);
      return (
        Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 1000) /
        1000
      );
    };
    return {
      d7: mergePercent(7),
      d30: mergePercent(30),
      d90: mergePercent(90),
    };
  }, [serviceHistories, uptimeTick]);

  // History (mock) for deployment/incidents list
  const historyItems = useMemo(
    () => [
      {
        type: 'deployment',
        title: 'Frontend v0.1.0 & Backend v0.1.0 released',
        time: new Date().toISOString(),
        desc: 'Minor UI updates and status monitor beta.',
      },
    ],
    []
  );

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Overall banner */}
      <div
        className={`mb-6 rounded-xl border ${overall.status === 'healthy' ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'} p-4 flex items-center justify-between`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`w-3 h-3 rounded-full ${overall.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'}`}
          ></span>
          <div className="text-gray-900 font-medium">
            {overall.status === 'healthy'
              ? 'All systems operational'
              : 'Some systems degraded'}
          </div>
        </div>
        <div className="text-xs text-gray-600">
          Last updated {new Date().toLocaleTimeString()} | Next update in{' '}
          {autoRefresh ? `${countdown} sec` : '—'}
        </div>
      </div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Service Status
          </h1>
          <p className="text-gray-600 mt-1">
            플랫폼 내부 서비스의 가용성과 지연 시간을 점검합니다.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`px-2 py-1 rounded-md text-xs font-medium border ${
              overall.status === 'healthy'
                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                : 'bg-amber-100 text-amber-800 border-amber-200'
            }`}
          >
            {overall.status.toUpperCase()} • {overall.avgMs}ms
          </span>
          <label className="text-xs text-gray-600 flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
            />
            Auto 5s
          </label>
          <button
            onClick={checkAll}
            disabled={isLoading}
            className={`inline-flex items-center gap-2 h-8 px-3 rounded-md border text-sm ${
              isLoading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-gray-50'
            }`}
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Traffic pane removed by request */}

      {/* Uptime list (mock 90-day bars) */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-900">
            Uptime{' '}
            <span className="text-gray-500 font-normal">Last 90 days</span>
          </h2>
          <button className="text-xs text-gray-500 hover:text-gray-700">
            Calendar view
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {results.map(r => {
            // generate deterministic 90-day mock history per service name
            const seed = r.name
              .split('')
              .reduce((s, c) => s + c.charCodeAt(0), 0);
            const history = Array.from(
              { length: 90 },
              (_, i) => (i * 13 + seed) % 100 > 2
            );
            const upPercent =
              Math.round(
                (history.filter(Boolean).length / history.length) * 10000
              ) / 100;
            return (
              <div
                key={`uptime-${r.name}`}
                className="flex items-center gap-4 border rounded-xl p-3"
              >
                <div
                  className="w-36 text-sm text-gray-700 truncate"
                  title={r.name}
                >
                  {r.name}
                </div>
                <div className="w-20 text-xs text-gray-600">
                  {upPercent.toFixed(2)}%
                </div>
                <div className="flex-1 flex gap-[2px] overflow-visible">
                  {history.map((ok, idx) => {
                    const dayOffset = history.length - 1 - idx;
                    const d = new Date();
                    d.setDate(d.getDate() - dayOffset);
                    const yyyy = d.getFullYear();
                    const mm = String(d.getMonth() + 1).padStart(2, '0');
                    const dd = String(d.getDate()).padStart(2, '0');
                    const hh = String(d.getHours()).padStart(2, '0');
                    const mi = String(d.getMinutes()).padStart(2, '0');
                    const ss = String(d.getSeconds()).padStart(2, '0');
                    const label = `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss} • ${ok ? 'Up' : 'Down'}`;
                    return (
                      <div key={idx} className="relative flex-1 group">
                        <span
                          aria-label={label}
                          className={`block h-2 w-full rounded-sm ${ok ? 'bg-emerald-500/90' : 'bg-rose-400/80'}`}
                        ></span>
                        <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/80 px-2 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                          {label}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div
                  className={`text-xs ${r.status === 'up' ? 'text-emerald-700' : 'text-rose-700'}`}
                >
                  {r.status === 'up' ? 'Up' : 'Down'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Overall Uptime */}
      <section className="mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-3">
          Overall Uptime
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Last 24 hours', val: '100.0%' },
            { label: 'Last 7 days', val: `${overallUptime.d7?.toFixed(1)}%` },
            { label: 'Last 30 days', val: `${overallUptime.d30?.toFixed(1)}%` },
            { label: 'Last 90 days', val: `${overallUptime.d90?.toFixed(1)}%` },
          ].map(i => (
            <div
              key={i.label}
              className="rounded-xl border shadow-sm p-4 bg-white"
            >
              <div className="text-xl font-semibold text-gray-900">{i.val}</div>
              <div className="text-xs text-gray-600 mt-1">{i.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Status updates */}
      <section>
        <h2 className="text-base font-semibold text-gray-900 mb-3">
          Status updates{' '}
          <span className="text-gray-500 font-normal">Last 30 days</span>
        </h2>
        <div className="rounded-xl border shadow-sm bg-white p-0 overflow-hidden">
          <ul className="divide-y">
            {historyItems.map((h, idx) => (
              <li
                key={idx}
                className="flex items-start justify-between gap-4 px-6 py-4 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium border ${h.type === 'deployment' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}
                    >
                      {h.type.toUpperCase()}
                    </span>
                    <div className="text-gray-900 font-medium truncate">
                      {h.title}
                    </div>
                  </div>
                  <div className="text-gray-600 mt-1 truncate">{h.desc}</div>
                </div>
                <div className="text-xs text-gray-500 whitespace-nowrap">
                  {new Date(h.time).toLocaleString()}
                </div>
              </li>
            ))}
            {historyItems.length === 0 && (
              <li className="px-6 py-8 text-sm text-gray-500">
                There are no updates in the last 30 days.
              </li>
            )}
          </ul>
          <div className="flex justify-end px-6 py-3 border-t bg-gray-50">
            <a
              className="inline-flex items-center h-8 px-3 rounded-md border text-sm hover:bg-white"
              href="#"
            >
              Status update history
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
