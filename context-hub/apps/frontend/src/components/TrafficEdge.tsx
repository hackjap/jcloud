import { BaseEdge, EdgeProps, getBezierPath } from 'reactflow';

type TrafficData = {
  traffic?: {
    enabled?: boolean;
    rate?: number; // packets per second (1-6)
    color?: string;
    size?: number; // circle radius
  };
};

export default function TrafficEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style = {},
  data,
}: EdgeProps<TrafficData>) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const traffic = data?.traffic ?? {};
  const enabled = traffic.enabled !== false;
  const rate = Math.min(6, Math.max(1, Math.floor(traffic.rate ?? 3)));
  const packetSize = Math.min(4, Math.max(2, Math.floor(traffic.size ?? 3)));
  const color = traffic.color ?? '#14b8a6';
  const duration = 2.4; // seconds per packet traversal

  return (
    <g>
      {/* base edge */}
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: '#64748b',
          strokeWidth: 2,
          opacity: 0.9,
          ...style,
        }}
      />

      {/* motion path for packets */}
      {enabled && (
        <>
          <path id={`${id}-motion`} d={edgePath} fill="none" stroke="none" />
          {Array.from({ length: rate }).map((_, i) => (
            <circle key={i} r={packetSize} fill={color} opacity={0.9}>
              <animateMotion
                dur={`${duration}s`}
                repeatCount="indefinite"
                begin={`${(duration / rate) * i}s`}
              >
                {/* eslint-disable-next-line react/no-unknown-property */}
                <mpath href={`#${id}-motion`} />
              </animateMotion>
            </circle>
          ))}
        </>
      )}
    </g>
  );
}


