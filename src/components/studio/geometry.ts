import { StateNode, TransitionEdge } from '../../engine/types';

export const STATE_RADIUS = 26;

export interface ComputedEdgeGeometry {
  path: string;
  labelX: number;
  labelY: number;
  isSelfLoop: boolean;
}

/**
 * Sample a quadratic Bezier curve and check the minimum clearance to any other state node.
 */
function minClearanceToNodes(
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  others: StateNode[]
): number {
  if (others.length === 0) return Infinity;
  let minDist = Infinity;
  const STEPS = 14;
  for (let i = 1; i < STEPS; i++) {
    const t = i / STEPS;
    const mt = 1 - t;
    const px = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
    const py = mt * mt * sy + 2 * mt * t * cy + t * t * ey;
    for (const node of others) {
      const d = Math.hypot(px - node.x, py - node.y);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

/**
 * Compute smooth, obstacle-avoiding SVG spline geometry for a transition edge.
 * - Self-loops sit gracefully above the node
 * - Bidirectional edges curve apart symmetrically
 * - Long skip-edges and back-edges automatically arch above or below any intermediate states
 *   so arrows never slice through state circles
 */
export function computeEdgeGeometry(
  edge: TransitionEdge,
  from: StateNode,
  to: StateNode,
  allTransitions: TransitionEdge[],
  allStates: StateNode[] = []
): ComputedEdgeGeometry {
  // Self-loop (supports multiple parallel self-loops, e.g. Mealy/PDA distinct rules on same state)
  if (from.id === to.id) {
    const r = STATE_RADIUS;
    const selfLoops = allTransitions.filter((t) => t.from === from.id && t.to === from.id);
    const selfIdx = Math.max(0, selfLoops.findIndex((t) => t.id === edge.id));
    const isBottom = selfIdx % 2 === 1;
    const tier = Math.floor(selfIdx / 2);
    const spread = 36 + tier * 14;
    const height = 76 + tier * 24;
    const dir = isBottom ? 1 : -1;

    const startAngle = (dir * 122 * Math.PI) / 180;
    const endAngle = (dir * 58 * Math.PI) / 180;
    const sx = from.x + r * Math.cos(startAngle);
    const sy = from.y + r * Math.sin(startAngle);
    const ex = from.x + (r + 3) * Math.cos(endAngle);
    const ey = from.y + (r + 3) * Math.sin(endAngle);
    const c1x = from.x - spread;
    const c1y = from.y + dir * height;
    const c2x = from.x + spread;
    const c2y = from.y + dir * height;

    return {
      path: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`,
      labelX: from.x,
      labelY: from.y + dir * (height - 8),
      isSelfLoop: true,
    };
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  // Perpendicular normal
  const nx = -uy;
  const ny = ux;

  const hasReverse = allTransitions.some(
    (other) => other.id !== edge.id && other.from === edge.to && other.to === edge.from
  );

  const sameDirection = allTransitions.filter(
    (other) => other.from === edge.from && other.to === edge.to
  );
  const parallelIndex = sameDirection.findIndex((e) => e.id === edge.id);

  // Filter candidate obstacle states (excluding endpoints)
  const others = allStates.filter((s) => s.id !== from.id && s.id !== to.id);

  // Compute graph vertical midpoint to bias long skip/back-edge arches cleanly toward outer edges
  const graphMidY =
    allStates.length > 0
      ? allStates.reduce((acc, s) => acc + s.y, 0) / allStates.length
      : (from.y + to.y) / 2;

  let curveOffset = 0;
  if (hasReverse) {
    curveOffset = 34 + parallelIndex * 26;
  } else if (sameDirection.length > 1) {
    const centered = parallelIndex - (sameDirection.length - 1) / 2;
    curveOffset = centered * 38;
  }

  const baseMidX = (from.x + to.x) / 2;
  const baseMidY = (from.y + to.y) / 2;

  // Obstacle-avoidance search for long edges, back-edges, or edges passing close to other nodes
  const safeClearance = STATE_RADIUS + 20;
  const initialClearance = minClearanceToNodes(
    from.x,
    from.y,
    baseMidX + nx * curveOffset,
    baseMidY + ny * curveOffset,
    to.x,
    to.y,
    others
  );

  const isLongEdge = dist > 250;
  const isBackEdge = dx < -40;

  if (initialClearance < safeClearance || (isBackEdge && !hasReverse && dist > 180)) {
    // Prefer arching outward (above if edge is in top half, below if edge is in bottom half)
    const preferUp = baseMidY <= graphMidY;
    // Determine which sign of normal points upward (negative Y)
    const upSign = ny <= 0 ? 1 : -1;
    const preferredSign = preferUp ? upSign : -upSign;
    const altSign = -preferredSign;

    const magnitudes = [48, 82, 120, 165, 215, 270];
    let bestOffset = curveOffset;
    let bestClearance = initialClearance;

    for (const mag of magnitudes) {
      let foundClean = false;
      for (const sign of [preferredSign, altSign]) {
        const candidate = sign * mag;
        const cl = minClearanceToNodes(
          from.x,
          from.y,
          baseMidX + nx * candidate,
          baseMidY + ny * candidate,
          to.x,
          to.y,
          others
        );
        if (cl > bestClearance) {
          bestClearance = cl;
          bestOffset = candidate;
        }
        if (cl >= safeClearance) {
          bestOffset = candidate;
          foundClean = true;
          break;
        }
      }
      if (foundClean) break;
    }
    curveOffset = bestOffset;
  } else if (isLongEdge && curveOffset === 0) {
    // Gentle natural arc on long forward edges for organic flow
    const upSign = ny <= 0 ? 1 : -1;
    const preferredSign = baseMidY <= graphMidY ? upSign : -upSign;
    curveOffset = preferredSign * Math.min(42, dist * 0.12);
  }

  const ctrlX = baseMidX + nx * curveOffset;
  const ctrlY = baseMidY + ny * curveOffset;

  // Exact rim intersection along Bezier tangents
  const startTanX = ctrlX - from.x;
  const startTanY = ctrlY - from.y;
  const startLen = Math.hypot(startTanX, startTanY) || 1;

  const endTanX = to.x - ctrlX;
  const endTanY = to.y - ctrlY;
  const endLen = Math.hypot(endTanX, endTanY) || 1;

  const startOffset = from.isAccept ? STATE_RADIUS + 2 : STATE_RADIUS;
  const endOffset = (to.isAccept ? STATE_RADIUS + 4 : STATE_RADIUS + 2) + 3;

  const sx = from.x + (startTanX / startLen) * startOffset;
  const sy = from.y + (startTanY / startLen) * startOffset;
  const ex = to.x - (endTanX / endLen) * endOffset;
  const ey = to.y - (endTanY / endLen) * endOffset;

  // Curve midpoint at t = 0.5, nudged slightly off the line for crisp floating label legibility
  const midCurveX = 0.25 * sx + 0.5 * ctrlX + 0.25 * ex;
  const midCurveY = 0.25 * sy + 0.5 * ctrlY + 0.25 * ey;
  const labelNudge = curveOffset === 0 ? -11 : Math.sign(curveOffset) * 12;

  return {
    path: `M ${sx} ${sy} Q ${ctrlX} ${ctrlY} ${ex} ${ey}`,
    labelX: midCurveX + nx * labelNudge,
    labelY: midCurveY + ny * labelNudge,
    isSelfLoop: false,
  };
}
