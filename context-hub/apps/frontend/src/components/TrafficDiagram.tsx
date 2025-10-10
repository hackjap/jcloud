/* eslint-disable */
import {
  useEffect,
  useRef,
  useEffect as ReactUseEffect,
  useState,
} from 'react';

// Heartbeat rows per component (Frontend, API, Database) — request-driven animation
export default function TrafficDiagram({
  running = true,
  results = [],
  pulse = 0,
}) {
  const pick = substr => results.find(r => r.name?.includes(substr)) || {};
  const services = [
    { id: 'fe', label: 'Frontend', data: pick('Frontend') },
    { id: 'api', label: 'API (core)', data: pick('API') },
    { id: 'db', label: 'Database (Postgres)', data: pick('Database') },
  ];

  const color = s =>
    s === 'up' ? '#10b981' : s === 'down' ? '#ef4444' : '#f59e0b';
  const durFromLatency = ms => {
    if (typeof ms !== 'number') return 1.6; // default speed
    return Math.max(0.8, Math.min(2.8, ms / 300));
  };

  const ROW_Y = [100, 220, 340];
  const START_X = 220;
  const END_X = 820;

  return (
    <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
      <svg viewBox="0 0 880 420" className="w-full h-[460px]">
        {/* rows */}
        {services.map((s, idx) => {
          const y = ROW_Y[idx];
          // Flow should head INTO the component (from outside → label pill)
          const d = `M ${END_X},${y} L ${START_X},${y}`;
          const ms = s.data?.latency;
          const kColor = color(s.data?.status);
          const dur = durFromLatency(ms);
          return (
            <g key={s.id}>
              {/* label */}
              <g>
                <rect
                  x={40}
                  y={y - 18}
                  width={150}
                  height={36}
                  rx={10}
                  ry={10}
                  fill="#fff"
                  stroke="#e5e7eb"
                />
                <circle cx={56} cy={y} r={6} fill={kColor} />
                <text
                  x={70}
                  y={y + 4}
                  className="fill-gray-800 text-[12px] font-medium"
                >
                  {s.label}
                </text>
                <text x={190} y={y + 4} className="fill-gray-500 text-[11px]">
                  {typeof ms === 'number' ? `${ms}ms` : '—'}
                </text>
              </g>

              {/* heartbeat baseline */}
              <path d={d} stroke="#cbd5e1" strokeWidth={4} fill="none" />
              <path id={`hb-${s.id}`} d={d} fill="none" stroke="none" />
              {running && (
                <Heartbeat
                  color={kColor}
                  dur={dur}
                  pathId={`hb-${s.id}`}
                  pulse={pulse}
                />
              )}

              {/* status badge */}
              <text
                x={END_X + 12}
                y={y + 4}
                className="fill-gray-700 text-[11px]"
              >
                {s.data?.status ? s.data.status.toUpperCase() : '—'}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Heartbeat({ color, dur, pathId, pulse }: any) {
  const animRef = useRef<any>(null);
  useEffect(() => {
    if (animRef.current && typeof animRef.current.beginElement === 'function') {
      try {
        animRef.current.beginElement();
      } catch {}
    }
  }, [pulse]);
  return (
    <circle r={4} fill={color} opacity={0.95}>
      <animateMotion ref={animRef} dur={`${dur}s`} begin="indefinite">
        {/* eslint-disable-next-line react/no-unknown-property */}
        <mpath href={`#${pathId}`} />
      </animateMotion>
    </circle>
  );
}
