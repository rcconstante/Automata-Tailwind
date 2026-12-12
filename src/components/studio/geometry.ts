import { StateNode, TransitionEdge } from '../../engine/types';

export const STATE_RADIUS = 27;

export interface ComputedEdgeGeometry {
  path: string;
  labelX: number;
  labelY: number;
  isSelfLoop: boolean;
}

/**
 * Compute crisp SVG path geometry and label anchor for a transition edge.
 * Automatically curves opposite-direction edges outward so bidirectional pairs never overlap,
 * and positions self-loops cleanly above the node.
 */
export function computeEdgeGeometry(
  edge: TransitionEdge,
  from: StateNode,
  to: StateNode,
  allTransitions: TransitionEdge[]
): ComputedEdgeGeometry {
  // Self-loop
  if (from.id === to.id) {
    const r = STATE_RADIUS;
    const startAngle = (-125 * Math.PI) / 180;
    const endAngle = (-55 * Math.PI) / 180;
    const sx = from.x + r * Math.cos(startAngle);
    const sy = from.y + r * Math.sin(startAngle);
    const ex = from.x + (r + 3) * Math.cos(endAngle);
    const ey = from.y + (r + 3) * Math.sin(endAngle);
    const c1x = from.x - 42;
    const c1y = from.y - 84;
    const c2x = from.x + 42;
    const c2y = from.y - 84;

    return {
      path: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`,
      labelX: from.x,
      labelY: from.y - 74,
      isSelfLoop: true,
    };
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  // Left normal vector
  const nx = -uy;
  const ny = ux;

  // Check if there is a reverse edge between the same pair
  const hasReverse = allTransitions.some(
    (other) => other.id !== edge.id && other.from === edge.to && other.to === edge.from
  );

  // Also handle parallel edges in the same direction
  const sameDirection = allTransitions.filter(
    (other) => other.from === edge.from && other.to === edge.to
  );
  const parallelIndex = sameDirection.findIndex((e) => e.id === edge.id);

  let curveOffset = 0;
  if (hasReverse) {
    curveOffset = 38 + parallelIndex * 28;
  } else if (sameDirection.length > 1) {
    const centered = parallelIndex - (sameDirection.length - 1) / 2;
    curveOffset = centered * 40;
  }

  const midX = (from.x + to.x) / 2 + nx * curveOffset;
  const midY = (from.y + to.y) / 2 + ny * curveOffset;

  // Compute tangents at start and end for exact rim intersection
  const startTanX = midX - from.x;
  const startTanY = midY - from.y;
  const startLen = Math.hypot(startTanX, startTanY) || 1;

  const endTanX = to.x - midX;
  const endTanY = to.y - midY;
  const endLen = Math.hypot(endTanX, endTanY) || 1;

  const startOffset = from.isAccept ? STATE_RADIUS + 2 : STATE_RADIUS;
  const endOffset = (to.isAccept ? STATE_RADIUS + 4 : STATE_RADIUS + 2) + 3;

  const sx = from.x + (startTanX / startLen) * startOffset;
  const sy = from.y + (startTanY / startLen) * startOffset;
  const ex = to.x - (endTanX / endLen) * endOffset;
  const ey = to.y - (endTanY / endLen) * endOffset;

  // Point on quadratic Bezier at t = 0.5
  const labelX = 0.25 * sx + 0.5 * midX + 0.25 * ex;
  const labelY = 0.25 * sy + 0.5 * midY + 0.25 * ey;

  return {
    path: `M ${sx} ${sy} Q ${midX} ${midY} ${ex} ${ey}`,
    labelX,
    labelY,
    isSelfLoop: false,
  };
}
