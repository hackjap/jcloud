import { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Node,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
} from 'reactflow';
import 'reactflow/dist/style.css';

import TrafficEdge from '../components/TrafficEdge';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';
import { Badge } from '../components/ui/badge';

type TrafficData = {
  traffic?: {
    enabled?: boolean;
    rate?: number;
    color?: string;
    size?: number;
  };
};

const edgeTypes = {
  trafficEdge: TrafficEdge,
};

const seedNodes: Node[] = [
  {
    id: 'A',
    position: { x: 50, y: 120 },
    data: { label: 'Gateway' },
    type: 'default',
  },
  {
    id: 'B',
    position: { x: 350, y: 40 },
    data: { label: 'Service B' },
    type: 'default',
  },
  {
    id: 'C',
    position: { x: 350, y: 200 },
    data: { label: 'Service C' },
    type: 'default',
  },
  {
    id: 'D',
    position: { x: 650, y: 120 },
    data: { label: 'Database' },
    type: 'default',
  },
];

const mkEdge = (
  id: string,
  source: string,
  target: string,
  traffic: Required<TrafficData['traffic']>
): Edge<TrafficData> => ({
  id,
  source,
  target,
  type: 'trafficEdge',
  data: { traffic },
});

const seedEdges: Edge<TrafficData>[] = [
  mkEdge('eA-B', 'A', 'B', {
    enabled: true,
    rate: 3,
    color: '#22c55e',
    size: 3,
  }),
  mkEdge('eA-C', 'A', 'C', {
    enabled: true,
    rate: 2,
    color: '#60a5fa',
    size: 3,
  }),
  mkEdge('eB-D', 'B', 'D', {
    enabled: true,
    rate: 4,
    color: '#f59e0b',
    size: 3,
  }),
  mkEdge('eC-D', 'C', 'D', {
    enabled: true,
    rate: 1,
    color: '#ec4899',
    size: 3,
  }),
];

function TrafficFlowDemoContent() {
  const [nodes, , onNodesChange] = useNodesState(seedNodes);
  const [edges, setEdges, onEdgesChange] =
    useEdgesState<TrafficData>(seedEdges);
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(3);

  const totalRate = useMemo(
    () =>
      edges.reduce(
        (sum, e) =>
          sum + (e.data?.traffic?.enabled ? (e.data?.traffic?.rate ?? 0) : 0),
        0
      ),
    [edges]
  );

  const applyToAll = useCallback(
    (mutator: (e: Edge<TrafficData>) => Edge<TrafficData>) => {
      setEdges(prev => prev.map(mutator));
    },
    [setEdges]
  );

  const togglePlay = useCallback(() => {
    setPlaying(p => !p);
    applyToAll(e => ({
      ...e,
      data: { traffic: { ...(e.data?.traffic ?? {}), enabled: !playing } },
    }));
  }, [applyToAll, playing]);

  const updateRate = useCallback(
    (val: number) => {
      setRate(val);
      applyToAll(e => ({
        ...e,
        data: {
          traffic: { ...(e.data?.traffic ?? {}), enabled: playing, rate: val },
        },
      }));
    },
    [applyToAll, playing]
  );

  const randomize = useCallback(() => {
    applyToAll(e => ({
      ...e,
      data: {
        traffic: {
          enabled: playing,
          rate: Math.max(1, Math.min(6, Math.floor(Math.random() * 6) + 1)),
          size: 3,
          color: ['#22c55e', '#60a5fa', '#f59e0b', '#ec4899', '#14b8a6'][
            Math.floor(Math.random() * 5)
          ],
        },
      },
    }));
  }, [applyToAll, playing]);

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Traffic Flow Demo
          </h1>
          <p className="text-gray-600 mt-1">
            패킷이 엣지를 따라 이동하는 인터랙티브 데모입니다.
          </p>
        </div>
        <Badge
          className="bg-blue-100 text-blue-800 border-blue-200"
          variant="secondary"
        >
          Total rate: {totalRate} pkt/s
        </Badge>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
          <div className="flex items-center gap-3">
            <Button onClick={togglePlay} className="min-h-[36px]">
              {playing ? 'Pause' : 'Play'}
            </Button>
            <Button
              variant="secondary"
              onClick={randomize}
              className="min-h-[36px]"
            >
              Randomize
            </Button>
          </div>
          <div className="flex items-center gap-3 w-72">
            <span className="text-xs text-gray-600 w-16">Rate</span>
            <Slider
              value={[rate]}
              min={1}
              max={6}
              step={1}
              onValueChange={v => updateRate(v[0])}
            />
            <span className="text-xs text-gray-700 w-8 text-right">{rate}</span>
          </div>
        </div>

        <div className="h-[520px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
            edgeTypes={edgeTypes}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={24} color="#e5e7eb" />
            <Controls position="bottom-right" />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export function TrafficFlowDemoPage() {
  return (
    <ReactFlowProvider>
      <TrafficFlowDemoContent />
    </ReactFlowProvider>
  );
}
