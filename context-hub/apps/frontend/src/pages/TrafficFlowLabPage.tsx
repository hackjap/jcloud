import { useMemo, useState } from 'react';
import { Play, Pause, Zap } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';

type Node = { id: string; x: number; y: number; label: string };
type Link = { id: string; from: string; to: string; color?: string };

function bezierPath(ax: number, ay: number, bx: number, by: number) {
  const cx = (ax + bx) / 2;
  const cy = Math.min(ay, by) - Math.max(40, Math.abs(ax - bx) * 0.15);
  return `M ${ax},${ay} Q ${cx},${cy} ${bx},${by}`;
}

export default function TrafficFlowLabPage() {
  const [running, setRunning] = useState(true);
  const [intensity, setIntensity] = useState(4); // 1~8

  // 간단한 데모 토폴로지 (중앙 허브 + 리프 6개)
  const nodes: Node[] = useMemo(
    () => [
      { id: 'hub', x: 400, y: 220, label: 'Gateway' },
      { id: 'n1', x: 160, y: 80, label: 'Service A' },
      { id: 'n2', x: 640, y: 80, label: 'Service B' },
      { id: 'n3', x: 760, y: 260, label: 'DB' },
      { id: 'n4', x: 560, y: 400, label: 'Search' },
      { id: 'n5', x: 240, y: 400, label: 'Storage' },
      { id: 'n6', x: 80, y: 220, label: 'Cache' },
    ],
    []
  );

  const links: Link[] = useMemo(
    () => [
      { id: 'l1', from: 'hub', to: 'n1', color: '#60a5fa' },
      { id: 'l2', from: 'hub', to: 'n2', color: '#34d399' },
      { id: 'l3', from: 'hub', to: 'n3', color: '#f59e0b' },
      { id: 'l4', from: 'hub', to: 'n4', color: '#a78bfa' },
      { id: 'l5', from: 'hub', to: 'n5', color: '#f472b6' },
      { id: 'l6', from: 'hub', to: 'n6', color: '#22d3ee' },
    ],
    []
  );

  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map(n => [n.id, n])),
    [nodes]
  );

  const packetsPerLink = Math.max(1, Math.min(8, intensity));
  const duration = 2.4; // s per traversal

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Traffic Flow</h1>
          <p className="text-gray-600 mt-1">
            네트워크 경로를 따라 데이터 패킷이 흐르는 애니메이션 데모
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setRunning(s => !s)}
            className="min-w-[110px]"
            aria-label={running ? 'Pause traffic' : 'Start traffic'}
          >
            {running ? (
              <Pause className="w-4 h-4 mr-2" />
            ) : (
              <Play className="w-4 h-4 mr-2" />
            )}
            {running ? 'Pause' : 'Play'}
          </Button>
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600">
            <Zap className="w-4 h-4" />
            Intensity
            <div className="w-40">
              <Slider
                value={[intensity]}
                min={1}
                max={8}
                step={1}
                onValueChange={([v]) => setIntensity(v)}
                aria-label="Traffic intensity"
              />
            </div>
            <span className="tabular-nums w-5 text-right">{intensity}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <svg viewBox="0 0 800 480" className="w-full h-[560px]">
          {/* Links */}
          {links.map(link => {
            const a = nodeMap[link.from];
            const b = nodeMap[link.to];
            const d = bezierPath(a.x, a.y, b.x, b.y);
            const id = `path-${link.id}`;
            return (
              <g key={link.id}>
                <path d={d} stroke="#cbd5e1" strokeWidth={4} fill="none" />
                <path id={id} d={d} stroke="none" fill="none" />
                {running && (
                  <>
                    {Array.from({ length: packetsPerLink }).map((_, i) => (
                      <circle key={i} r={3} fill={link.color} opacity={0.95}>
                        <animateMotion
                          dur={`${duration}s`}
                          repeatCount="indefinite"
                          begin={`${(duration / packetsPerLink) * i}s`}
                        >
                          {/* eslint-disable-next-line react/no-unknown-property */}
                          <mpath href={`#${id}`} />
                        </animateMotion>
                      </circle>
                    ))}
                  </>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map(n => (
            <g key={n.id}>
              <circle
                cx={n.x}
                cy={n.y}
                r={18}
                fill="#0ea5e9"
                stroke="#075985"
                strokeWidth={3}
              />
              <text
                x={n.x}
                y={n.y + 34}
                textAnchor="middle"
                className="fill-gray-700 text-[12px]"
              >
                {n.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
