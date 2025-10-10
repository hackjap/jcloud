import { EdgeProps, getBezierPath, BaseEdge } from 'reactflow';

export default function AnimatedEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // 초기 진입 애니메이션 여부 확인
  const isEntranceAnimation = style?.strokeDasharray === '1000';

  // 상태별 애니메이션 및 스타일 결정
  const isHovered = data?.isHovered;
  const isSelected = data?.isSelected;
  const isHighlighted = data?.isHighlighted;

  const getAnimationStyle = () => {
    if (isEntranceAnimation) {
      return style; // 초기 진입 애니메이션은 그대로 유지
    }

    if (isSelected) {
      return {
        strokeDasharray: '10,2',
        animation:
          'animated-edge-flow-fast 1.0s ease-in-out infinite, animated-edge-pulse-selected 1.6s ease-in-out infinite',
      };
    }

    if (isHovered) {
      return {
        strokeDasharray: '8,3',
        animation:
          'animated-edge-flow-medium 1.2s ease-in-out infinite, animated-edge-glow-hover 1.4s ease-in-out infinite',
      };
    }

    return {
      strokeDasharray: '8,4',
      animation: 'animated-edge-flow 1.5s ease-in-out infinite',
    };
  };

  return (
    <BaseEdge
      path={edgePath}
      markerEnd={markerEnd}
      style={{
        stroke: '#6366f1',
        strokeWidth: 2,
        filter: 'drop-shadow(0 2px 4px rgba(99, 102, 241, 0.2))',
        opacity: 0.8,
        ...getAnimationStyle(),
        ...style, // 외부에서 전달된 스타일이 최우선
      }}
    />
  );
}
