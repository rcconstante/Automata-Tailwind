import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  AutomatonMachine,
  SimulationStep,
  StateNode,
  TapeDirection,
  TMTapeRule,
  TransitionEdge,
} from '../../engine/types';
import { EPSILON, formatTransitionLabel, normalizeSymbol } from '../../engine/automataEngine';
import { BLANK, getEdgeTmRules, normalizeTmSymbol } from '../../engine/turingEngine';
import { computeEdgeGeometry, STATE_RADIUS } from './geometry';
import {
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Flag02Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';

export type CanvasTool = 'select' | 'add-state' | 'add-edge';

interface AutomataCanvasProps {
  machine: AutomatonMachine;
  onChange?: (updated: AutomatonMachine) => void;
  activeStep?: SimulationStep | null;
  stepAnimKey?: number;
  animDurationMs?: number;
  animDirection?: 'forward' | 'backward';
  onElementCreated?: () => void;
  tool?: CanvasTool;
  onToolReset?: () => void;
  readonly?: boolean;
  zoom?: number;
  pan?: { x: number; y: number };
  onZoomChange?: (zoom: number) => void;
  onPanChange?: (pan: { x: number; y: number }) => void;
  svgRef?: React.RefObject<SVGSVGElement>;
  className?: string;
  viewBox?: string;
  /** Optional walkthrough partition color bucket per stateId */
  stateGroupMap?: Record<string, number>;
}

export const PARTITION_RING_COLORS = [
  '#0F766E', // deep teal
  '#0284C7', // sky
  '#7C3AED', // violet
  '#D97706', // amber
  '#E11D48', // rose
  '#059669', // emerald
  '#4F46E5', // indigo
  '#0891B2', // cyan
];

export const AutomataCanvas: React.FC<AutomataCanvasProps> = ({
  machine,
  onChange,
  activeStep,
  stepAnimKey = 0,
  animDurationMs = 440,
  animDirection = 'forward',
  onElementCreated,
  tool = 'select',
  onToolReset,
  readonly = false,
  zoom = 1,
  pan = { x: 0, y: 0 },
  onZoomChange,
  onPanChange,
  svgRef: externalSvgRef,
  className = '',
  viewBox,
  stateGroupMap,
}) => {
  const internalSvgRef = useRef<SVGSVGElement>(null);
  const svgRef = externalSvgRef ?? internalSvgRef;

  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Dragging state node
  const [draggingState, setDraggingState] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Panning canvas
  const [panning, setPanning] = useState<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  // Drawing a new transition edge
  const [edgeDraft, setEdgeDraft] = useState<{
    fromId: string;
    cursorX: number;
    cursorY: number;
  } | null>(null);
  const [hoveredStateId, setHoveredStateId] = useState<string | null>(null);

  // Edge symbol input state for selected edge
  const [edgeSymbolsText, setEdgeSymbolsText] = useState('');
  const [edgePopText, setEdgePopText] = useState('');
  const [edgePushText, setEdgePushText] = useState('');
  const [edgeOutputText, setEdgeOutputText] = useState('');
  const [edgeTmRules, setEdgeTmRules] = useState<TMTapeRule[]>([]);

  // Clear selection if selected item disappeared (e.g. switched machine)
  useEffect(() => {
    if (selectedStateId && !machine.states.some((s) => s.id === selectedStateId)) {
      setSelectedStateId(null);
    }
    if (selectedEdgeId && !machine.transitions.some((t) => t.id === selectedEdgeId)) {
      setSelectedEdgeId(null);
    }
  }, [machine.id, machine.states, machine.transitions, selectedStateId, selectedEdgeId]);

  useEffect(() => {
    const edge = machine.transitions.find((t) => t.id === selectedEdgeId);
    if (edge) {
      setEdgeSymbolsText(edge.symbols.join(', '));
      setEdgePopText(edge.pop ?? EPSILON);
      setEdgePushText(edge.push ?? EPSILON);
      setEdgeOutputText(edge.output ?? '0');
      if (machine.type === 'TM') {
        setEdgeTmRules(getEdgeTmRules(edge, machine.tapeCount ?? 1, machine.blankSymbol || BLANK));
      }
    }
  }, [selectedEdgeId, machine.transitions, machine.type, machine.tapeCount, machine.blankSymbol]);

  // Delete key removes selected state or transition
  useEffect(() => {
    if (readonly) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedStateId) {
          e.preventDefault();
          deleteState(selectedStateId);
        } else if (selectedEdgeId) {
          e.preventDefault();
          deleteEdge(selectedEdgeId);
        }
      } else if (e.key === 'Escape') {
        setSelectedStateId(null);
        setSelectedEdgeId(null);
        setEdgeDraft(null);
        onToolReset?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const screenToCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom, svgRef]
  );

  const nextStateLabel = () => {
    const used = new Set(machine.states.map((s) => s.label));
    let n = 0;
    while (used.has(`q${n}`)) n++;
    return `q${n}`;
  };

  const addStateAt = (x: number, y: number) => {
    if (readonly || !onChange) return;
    const label = nextStateLabel();
    const id = `s_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const snappedX = Math.round(x / 12) * 12;
    const snappedY = Math.round(y / 12) * 12;
    const newState: StateNode = {
      id,
      label,
      x: snappedX,
      y: snappedY,
      isInitial: machine.states.length === 0,
      isAccept: false,
      ...(machine.type === 'Moore' ? { output: '0' } : {}),
    };
    onChange({
      ...machine,
      states: [...machine.states, newState],
    });
    setSelectedStateId(id);
    setSelectedEdgeId(null);
    onElementCreated?.();
  };

  const createOrSelectEdge = (fromId: string, toId: string) => {
    if (readonly || !onChange) return;
    // Allow parallel edges for Mealy, PDA, and TM (different outputs or stack/tape rules on same state pair)
    const allowParallel = machine.type === 'Mealy' || machine.type === 'PDA' || machine.type === 'TM';
    const existing = machine.transitions.find((t) => t.from === fromId && t.to === toId);
    if (existing && !allowParallel) {
      setSelectedEdgeId(existing.id);
      setSelectedStateId(null);
      return;
    }

    const defaultSymbol =
      machine.type === 'eNFA' ? EPSILON : machine.transitions.some((t) => t.symbols.includes('a')) ? 'a' : '0';

    const newEdge: TransitionEdge = {
      id: `e_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      from: fromId,
      to: toId,
      symbols: [defaultSymbol],
      ...(machine.type === 'PDA' ? { pop: EPSILON, push: EPSILON } : {}),
      ...(machine.type === 'Mealy' ? { output: '0' } : {}),
      ...(machine.type === 'TM'
        ? {
            tmRules: Array.from({ length: machine.tapeCount ?? 1 }, (_, i) => ({
              read: i === 0 ? defaultSymbol : machine.blankSymbol || BLANK,
              write: i === 0 ? defaultSymbol : machine.blankSymbol || BLANK,
              move: 'R' as TapeDirection,
            })),
          }
        : {}),
    };

    onChange({
      ...machine,
      transitions: [...machine.transitions, newEdge],
    });
    setSelectedEdgeId(newEdge.id);
    setSelectedStateId(null);
    onElementCreated?.();
  };

  const deleteState = (id: string) => {
    if (readonly || !onChange) return;
    const remaining = machine.states.filter((s) => s.id !== id);
    if (remaining.length > 0 && !remaining.some((s) => s.isInitial)) {
      remaining[0] = { ...remaining[0], isInitial: true };
    }
    onChange({
      ...machine,
      states: remaining,
      transitions: machine.transitions.filter((t) => t.from !== id && t.to !== id),
    });
    setSelectedStateId(null);
  };

  const deleteEdge = (id: string) => {
    if (readonly || !onChange) return;
    onChange({
      ...machine,
      transitions: machine.transitions.filter((t) => t.id !== id),
    });
    setSelectedEdgeId(null);
  };

  const updateState = (id: string, patch: Partial<StateNode>) => {
    if (readonly || !onChange) return;
    onChange({
      ...machine,
      states: machine.states.map((s) => {
        if (s.id === id) return { ...s, ...patch };
        if (patch.isInitial) return { ...s, isInitial: false };
        return s;
      }),
    });
  };

  const commitTmRulesChange = (id: string, nextRules: TMTapeRule[]) => {
    if (readonly || !onChange) return;
    const blank = machine.blankSymbol || BLANK;
    const normalized = nextRules.map((r) => ({
      read: normalizeTmSymbol(r.read, blank),
      write: normalizeTmSymbol(r.write, blank),
      move: r.move,
    }));
    onChange({
      ...machine,
      transitions: machine.transitions.map((t) =>
        t.id === id
          ? {
              ...t,
              symbols: [normalized[0]?.read ?? blank],
              tmRules: normalized,
            }
          : t
      ),
    });
  };

  const commitEdgeChanges = (
    id: string,
    rawSymbols: string,
    rawPop?: string,
    rawPush?: string,
    rawOutput?: string
  ) => {
    if (readonly || !onChange) return;
    const parsed = rawSymbols
      .split(',')
      .map((s) => normalizeSymbol(s))
      .filter((s, i, arr) => s !== '' && arr.indexOf(s) === i);
    const finalSymbols = parsed.length > 0 ? parsed : [EPSILON];

    onChange({
      ...machine,
      transitions: machine.transitions.map((t) =>
        t.id === id
          ? {
              ...t,
              symbols: finalSymbols,
              ...(machine.type === 'PDA'
                ? {
                    pop: normalizeSymbol(rawPop ?? t.pop ?? EPSILON),
                    push: normalizeSymbol(rawPush ?? t.push ?? EPSILON),
                  }
                : {}),
              ...(machine.type === 'Mealy'
                ? {
                    output: (rawOutput ?? t.output ?? '').trim() || EPSILON,
                  }
                : {}),
            }
          : t
      ),
    });
  };

  const handleSvgMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readonly) return;
    // Only handle clicks directly on the background SVG
    if (e.target !== svgRef.current && (e.target as HTMLElement).dataset.bg !== 'true') {
      return;
    }

    if (edgeDraft) {
      setEdgeDraft(null);
      return;
    }

    if (tool === 'add-state') {
      const pt = screenToCanvas(e.clientX, e.clientY);
      addStateAt(pt.x, pt.y);
      onToolReset?.();
      return;
    }

    setSelectedStateId(null);
    setSelectedEdgeId(null);

    if (onPanChange) {
      setPanning({
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
    }
  };

  const handleSvgDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readonly) return;
    if (e.target !== svgRef.current && (e.target as HTMLElement).dataset.bg !== 'true') {
      return;
    }
    const pt = screenToCanvas(e.clientX, e.clientY);
    addStateAt(pt.x, pt.y);
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readonly) return;
    if (draggingState && onChange) {
      const pt = screenToCanvas(e.clientX, e.clientY);
      const nx = Math.round((pt.x - draggingState.offsetX) / 6) * 6;
      const ny = Math.round((pt.y - draggingState.offsetY) / 6) * 6;
      onChange({
        ...machine,
        states: machine.states.map((s) =>
          s.id === draggingState.id ? { ...s, x: nx, y: ny } : s
        ),
      });
      return;
    }

    if (edgeDraft) {
      const pt = screenToCanvas(e.clientX, e.clientY);
      setEdgeDraft({ ...edgeDraft, cursorX: pt.x, cursorY: pt.y });
      return;
    }

    if (panning && onPanChange) {
      onPanChange({
        x: panning.origPanX + (e.clientX - panning.startX),
        y: panning.origPanY + (e.clientY - panning.startY),
      });
    }
  };

  const handleSvgMouseUp = () => {
    setDraggingState(null);
    setPanning(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (readonly || !onZoomChange || !onPanChange) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    const nextZoom = Math.min(2.2, Math.max(0.2, Number((zoom * factor).toFixed(3))));
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const scaleRatio = nextZoom / zoom;
    onPanChange({
      x: mx - (mx - pan.x) * scaleRatio,
      y: my - (my - pan.y) * scaleRatio,
    });
    onZoomChange(nextZoom);
  };

  const handleStateMouseDown = (e: React.MouseEvent, state: StateNode) => {
    e.stopPropagation();
    if (readonly) return;

    if (edgeDraft) {
      createOrSelectEdge(edgeDraft.fromId, state.id);
      setEdgeDraft(null);
      onToolReset?.();
      return;
    }

    if (tool === 'add-edge' || e.shiftKey) {
      setEdgeDraft({ fromId: state.id, cursorX: state.x, cursorY: state.y });
      return;
    }

    setSelectedStateId(state.id);
    setSelectedEdgeId(null);

    const pt = screenToCanvas(e.clientX, e.clientY);
    setDraggingState({
      id: state.id,
      offsetX: pt.x - state.x,
      offsetY: pt.y - state.y,
    });
  };

  const handleStateMouseUp = (e: React.MouseEvent, state: StateNode) => {
    if (readonly) return;
    if (edgeDraft && e.shiftKey) {
      e.stopPropagation();
      createOrSelectEdge(edgeDraft.fromId, state.id);
      setEdgeDraft(null);
    }
  };

  const activeStateIds = new Set(activeStep?.activeStateIds ?? []);
  const activeTransitionIds = new Set(activeStep?.activeTransitionIds ?? []);
  const simStatus = activeStep?.status ?? 'ready';
  const hasStepMotion = Boolean(activeStep && activeStep.stepIndex > 0 && stepAnimKey > 0);
  const rippleDelayMs = Math.round(animDurationMs * 0.62);
  const consumedTokenLabel = activeStep?.consumedSymbol || activeStep?.symbolRead || EPSILON;

  // Precompute active edge geometries so traveling tokens can glide smoothly along the exact SVG paths
  const activeAnimatedEdges: { id: string; path: string }[] = [];

  const selectedState = machine.states.find((s) => s.id === selectedStateId) ?? null;
  const selectedEdge = machine.transitions.find((t) => t.id === selectedEdgeId) ?? null;

  const selectedEdgeGeo = (() => {
    if (!selectedEdge) return null;
    const from = machine.states.find((s) => s.id === selectedEdge.from);
    const to = machine.states.find((s) => s.id === selectedEdge.to);
    if (!from || !to) return null;
    return computeEdgeGeometry(selectedEdge, from, to, machine.transitions, machine.states);
  })();

  const getCursorClass = () => {
    if (readonly) return 'cursor-default';
    if (tool === 'add-state') return 'cursor-crosshair';
    if (tool === 'add-edge' || edgeDraft) return 'cursor-cell';
    if (panning) return 'cursor-grabbing';
    return 'cursor-default';
  };

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${className}`}>
      <svg
        ref={svgRef}
        viewBox={viewBox}
        className={`w-full h-full ${getCursorClass()}`}
        onMouseDown={handleSvgMouseDown}
        onDoubleClick={handleSvgDoubleClick}
        onMouseMove={handleSvgMouseMove}
        onMouseUp={handleSvgMouseUp}
        onMouseLeave={handleSvgMouseUp}
        onWheel={handleWheel}
      >
        <defs>
          <marker
            id="arrow-default"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9 5 L 0 8.8 z" className="fill-slate-500 dark:fill-slate-400" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7.5"
            markerHeight="7.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9.5 5 L 0 9 z" fill="#14B8A6" />
          </marker>
          <marker
            id="arrow-active-accept"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7.5"
            markerHeight="7.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9.5 5 L 0 9 z" fill="#10B981" />
          </marker>
          <marker
            id="arrow-selected"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#0EA5E9" />
          </marker>
          <filter id="sc-edge-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="sc-token-glow" x="-85%" y="-85%" width="270%" height="270%">
            <feGaussianBlur stdDeviation="4.2" result="blurOuter" />
            <feGaussianBlur stdDeviation="1.8" result="blurInner" />
            <feMerge>
              <feMergeNode in="blurOuter" />
              <feMergeNode in="blurInner" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="sc-orb-grad-teal" cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="45%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0F766E" />
          </radialGradient>
          <radialGradient id="sc-orb-grad-accept" cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="45%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </radialGradient>
        </defs>

        {/* Transparent background hit target */}
        <rect data-bg="true" x="-5000" y="-5000" width="10000" height="10000" fill="transparent" />

        <g transform={viewBox ? undefined : `translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Transitions */}
          {machine.transitions.map((edge) => {
            const from = machine.states.find((s) => s.id === edge.from);
            const to = machine.states.find((s) => s.id === edge.to);
            if (!from || !to) return null;

            const geo = computeEdgeGeometry(edge, from, to, machine.transitions, machine.states);
            const isSelected = edge.id === selectedEdgeId;
            const isActive = activeTransitionIds.has(edge.id);
            const labelText = formatTransitionLabel(edge, machine.type);
            const pillWidth = Math.max(20, labelText.length * 7.2 + 10);

            if (isActive && hasStepMotion) {
              activeAnimatedEdges.push({ id: edge.id, path: geo.path });
            }

            return (
              <g
                key={edge.id}
                data-edge-id={edge.id}
                data-edge-from={edge.from}
                data-edge-to={edge.to}
                className={readonly ? '' : 'cursor-pointer group'}
                onMouseDown={(e) => {
                  if (readonly) return;
                  e.stopPropagation();
                  setSelectedEdgeId(edge.id);
                  setSelectedStateId(null);
                }}
              >
                {/* Wide invisible hit target for easy selection */}
                <path d={geo.path} fill="none" stroke="transparent" strokeWidth={16} />
                <path
                  data-edge-path="true"
                  d={geo.path}
                  fill="none"
                  strokeWidth={isActive ? 2.4 : isSelected ? 2.2 : 1.5}
                  strokeLinecap="round"
                  className={
                    isActive
                      ? simStatus === 'accepted'
                        ? 'stroke-emerald-500/40 dark:stroke-emerald-400/40 transition-colors'
                        : 'stroke-teal-500/40 dark:stroke-teal-400/40 transition-colors'
                      : isSelected
                      ? 'stroke-sky-500 transition-colors'
                      : 'stroke-slate-400 dark:stroke-slate-500 group-hover:stroke-slate-700 dark:group-hover:stroke-slate-300 transition-colors'
                  }
                  markerEnd={
                    isActive
                      ? simStatus === 'accepted'
                        ? 'url(#arrow-active-accept)'
                        : 'url(#arrow-active)'
                      : isSelected
                      ? 'url(#arrow-selected)'
                      : 'url(#arrow-default)'
                  }
                />

                {/* Layer 1: Luminous ambient under-glow along the active edge curve */}
                {isActive && (
                  <path
                    key={`glow-${edge.id}-${stepAnimKey}`}
                    d={geo.path}
                    fill="none"
                    strokeLinecap="round"
                    filter="url(#sc-edge-glow)"
                    style={{ '--sc-anim-dur': `${animDurationMs}ms` } as React.CSSProperties}
                    className={`pointer-events-none ${
                      hasStepMotion ? 'sc-edge-glow-pulse' : 'opacity-35'
                    } ${
                      simStatus === 'accepted'
                        ? 'stroke-emerald-400 dark:stroke-emerald-300'
                        : 'stroke-teal-400 dark:stroke-teal-300'
                    }`}
                    strokeWidth={8}
                  />
                )}

                {/* Layer 2: Directional sweeping energy beam synchronized with forward/backward motion */}
                {isActive && (
                  <path
                    key={`beam-${edge.id}-${stepAnimKey}`}
                    d={geo.path}
                    pathLength={100}
                    fill="none"
                    strokeWidth={3.1}
                    strokeLinecap="round"
                    style={{ '--sc-anim-dur': `${animDurationMs}ms` } as React.CSSProperties}
                    className={`pointer-events-none ${
                      hasStepMotion
                        ? animDirection === 'backward'
                          ? 'sc-edge-beam-backward'
                          : 'sc-edge-beam-forward'
                        : ''
                    } ${
                      simStatus === 'accepted'
                        ? 'stroke-emerald-500 dark:stroke-emerald-300'
                        : 'stroke-teal-500 dark:stroke-teal-300'
                    }`}
                    markerEnd={
                      simStatus === 'accepted'
                        ? 'url(#arrow-active-accept)'
                        : 'url(#arrow-active)'
                    }
                  />
                )}

                {/* Clean floating label (no clunky box — crisp halo stroke; subtle highlight pill only when active/selected) */}
                <g transform={`translate(${geo.labelX}, ${geo.labelY})`}>
                  {(isActive || isSelected) && (
                    <rect
                      x={-pillWidth / 2}
                      y={-10}
                      width={pillWidth}
                      height={20}
                      rx={6}
                      className={
                        isActive
                          ? 'fill-teal-50/95 dark:fill-teal-950/95 stroke-teal-500'
                          : 'fill-sky-50/95 dark:fill-sky-950/95 stroke-sky-500'
                      }
                      strokeWidth={1.2}
                    />
                  )}
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={
                      isActive || isSelected
                        ? undefined
                        : { paintOrder: 'stroke', strokeWidth: 4, strokeLinejoin: 'round' }
                    }
                    className={`font-mono text-[11.5px] font-semibold pointer-events-none ${
                      isActive
                        ? 'fill-teal-700 dark:fill-teal-300'
                        : isSelected
                        ? 'fill-sky-700 dark:fill-sky-300'
                        : 'fill-slate-700 dark:fill-slate-200 stroke-[#FAFAF9] dark:stroke-[#0B0F17]'
                    }`}
                  >
                    {labelText}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Draft transition preview line */}
          {edgeDraft && (() => {
            const fromState = machine.states.find((s) => s.id === edgeDraft.fromId);
            if (!fromState) return null;
            return (
              <line
                x1={fromState.x}
                y1={fromState.y}
                x2={edgeDraft.cursorX}
                y2={edgeDraft.cursorY}
                stroke="#0D9488"
                strokeWidth={2}
                strokeDasharray="5 4"
                markerEnd="url(#arrow-active)"
                className="pointer-events-none"
              />
            );
          })()}

          {/* State Nodes */}
          {machine.states.map((state) => {
            const isSelected = state.id === selectedStateId;
            const isActive = activeStateIds.has(state.id);
            const isAcceptedFinal = isActive && simStatus === 'accepted';
            const isRejectedFinal = isActive && simStatus === 'rejected';
            const isDraftTarget = Boolean(edgeDraft && hoveredStateId === state.id);
            const partitionGroup = stateGroupMap ? stateGroupMap[state.id] : undefined;
            const partitionColor =
              partitionGroup !== undefined
                ? PARTITION_RING_COLORS[partitionGroup % PARTITION_RING_COLORS.length]
                : undefined;

            return (
              <g
                key={state.id}
                data-state-id={state.id}
                data-state-label={state.label}
                transform={`translate(${state.x}, ${state.y})`}
                className={readonly ? '' : 'cursor-grab active:cursor-grabbing'}
                onMouseDown={(e) => handleStateMouseDown(e, state)}
                onMouseUp={(e) => handleStateMouseUp(e, state)}
                onMouseEnter={() => setHoveredStateId(state.id)}
                onMouseLeave={() => setHoveredStateId((curr) => (curr === state.id ? null : curr))}
              >
                {/* Minimization walkthrough partition color badge ring */}
                {partitionColor && (
                  <g className="pointer-events-none">
                    <circle
                      r={STATE_RADIUS + 6}
                      fill={partitionColor}
                      fillOpacity={0.14}
                      stroke={partitionColor}
                      strokeWidth={2.2}
                    />
                    <rect
                      x={STATE_RADIUS - 4}
                      y={-(STATE_RADIUS + 12)}
                      width={22}
                      height={14}
                      rx={7}
                      fill={partitionColor}
                    />
                    <text
                      x={STATE_RADIUS + 7}
                      y={-(STATE_RADIUS + 5)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      className="font-mono text-[8.5px] font-bold"
                    >
                      P{partitionGroup}
                    </text>
                  </g>
                )}
                {/* Edge draft snap highlight */}
                {isDraftTarget && (
                  <circle
                    r={STATE_RADIUS + 9}
                    fill="none"
                    stroke="#14B8A6"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    className="pointer-events-none opacity-85"
                  />
                )}
                {/* Incoming start arrow */}
                {state.isInitial && (
                  <line
                    x1={-(STATE_RADIUS + 34)}
                    y1={0}
                    x2={-(STATE_RADIUS + 5)}
                    y2={0}
                    strokeWidth={1.7}
                    className={
                      isActive
                        ? 'stroke-teal-600 dark:stroke-teal-400'
                        : 'stroke-slate-400 dark:stroke-slate-500'
                    }
                    markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                  />
                )}

                {/* Active simulation rotating halo */}
                {isActive && (
                  <circle
                    r={STATE_RADIUS + 8}
                    fill="none"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    className={`sc-halo-spin pointer-events-none ${
                      isAcceptedFinal
                        ? 'stroke-emerald-500/75'
                        : isRejectedFinal
                        ? 'stroke-rose-500/75'
                        : 'stroke-teal-500/75'
                    }`}
                  />
                )}

                {/* Expanding arrival flash + luminous ripple rings synchronized with comet landing */}
                {isActive && hasStepMotion && (
                  <g
                    key={`ripple-wrap-${state.id}-${stepAnimKey}`}
                    style={{ '--sc-ripple-delay': `${rippleDelayMs}ms` } as React.CSSProperties}
                    className="pointer-events-none"
                  >
                    <circle
                      r={STATE_RADIUS + 4}
                      filter="url(#sc-edge-glow)"
                      className={`sc-state-arrive-flash ${
                        isAcceptedFinal
                          ? 'fill-emerald-400/45'
                          : isRejectedFinal
                          ? 'fill-rose-400/45'
                          : 'fill-teal-400/40'
                      }`}
                    />
                    <circle
                      r={STATE_RADIUS}
                      fill="none"
                      className={`sc-state-ripple ${
                        isAcceptedFinal
                          ? 'stroke-emerald-400'
                          : isRejectedFinal
                          ? 'stroke-rose-500'
                          : 'stroke-teal-400'
                      }`}
                    />
                    <circle
                      r={STATE_RADIUS}
                      fill="none"
                      className={`sc-state-ripple-second ${
                        isAcceptedFinal
                          ? 'stroke-emerald-300'
                          : isRejectedFinal
                          ? 'stroke-rose-400'
                          : 'stroke-teal-300/80'
                      }`}
                    />
                  </g>
                )}

                {/* Animated state node body (spring pop on arrival / gentle shake on reject) */}
                <g
                  key={isActive && hasStepMotion ? `node-anim-${state.id}-${stepAnimKey}` : `node-idle-${state.id}`}
                  style={
                    isActive && hasStepMotion
                      ? ({ '--sc-ripple-delay': `${rippleDelayMs}ms` } as React.CSSProperties)
                      : undefined
                  }
                  className={
                    isActive && hasStepMotion
                      ? isRejectedFinal
                        ? 'sc-state-reject'
                        : 'sc-state-pop'
                      : undefined
                  }
                >
                  {/* Outer state circle */}
                  <circle
                    r={STATE_RADIUS}
                    strokeWidth={isActive || isSelected ? 2.2 : 1.6}
                    className={
                      isAcceptedFinal
                        ? 'fill-emerald-50 dark:fill-emerald-950/80 stroke-emerald-600 dark:stroke-emerald-400 transition-colors'
                        : isRejectedFinal
                        ? 'fill-rose-50 dark:fill-rose-950/80 stroke-rose-600 dark:stroke-rose-400 transition-colors'
                        : isActive
                        ? 'fill-teal-50 dark:fill-teal-950/80 stroke-teal-600 dark:stroke-teal-400 transition-colors'
                        : isSelected
                        ? 'fill-white dark:fill-slate-900 stroke-sky-500 transition-colors'
                        : 'fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-500 hover:stroke-slate-600 dark:hover:stroke-slate-300 transition-colors'
                    }
                  />

                  {/* Inner ring for accept states (or rose dashed ring for explicit TM reject states) */}
                  {state.isAccept && (
                    <circle
                      r={STATE_RADIUS - 5}
                      fill="none"
                      strokeWidth={1.5}
                      className={
                        isAcceptedFinal
                          ? 'stroke-emerald-600 dark:stroke-emerald-400'
                          : isRejectedFinal
                          ? 'stroke-rose-600 dark:stroke-rose-400'
                          : isActive
                          ? 'stroke-teal-600 dark:stroke-teal-400'
                          : isSelected
                          ? 'stroke-sky-500'
                          : 'stroke-slate-400 dark:stroke-slate-500'
                      }
                    />
                  )}
                  {machine.type === 'TM' && state.isReject && !state.isAccept && (
                    <circle
                      r={STATE_RADIUS - 5}
                      fill="none"
                      strokeWidth={1.5}
                      strokeDasharray="3 2.5"
                      className="stroke-rose-500 dark:stroke-rose-400"
                    />
                  )}

                  {/* State label (Moore splits circle cleanly into label / λ(q) output) */}
                  {machine.type === 'Moore' ? (
                    <>
                      <line
                        x1={-(STATE_RADIUS - 5)}
                        y1={2}
                        x2={STATE_RADIUS - 5}
                        y2={2}
                        strokeWidth={1}
                        className="stroke-slate-300 dark:stroke-slate-600 pointer-events-none"
                      />
                      <text
                        y={-8}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className={`font-mono text-[11.5px] font-semibold pointer-events-none ${
                          isAcceptedFinal
                            ? 'fill-emerald-800 dark:fill-emerald-200'
                            : isActive
                            ? 'fill-teal-800 dark:fill-teal-200'
                            : 'fill-slate-800 dark:fill-slate-100'
                        }`}
                      >
                        {state.label}
                      </text>
                      <text
                        y={12}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className={`font-mono text-[11px] font-bold pointer-events-none ${
                          isAcceptedFinal
                            ? 'fill-emerald-600 dark:fill-emerald-300'
                            : 'fill-teal-700 dark:fill-teal-300'
                        }`}
                      >
                        {state.output || '0'}
                      </text>
                    </>
                  ) : (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`font-mono text-[13px] font-medium pointer-events-none ${
                        isAcceptedFinal
                          ? 'fill-emerald-800 dark:fill-emerald-200'
                          : isRejectedFinal
                          ? 'fill-rose-800 dark:fill-rose-200'
                          : isActive
                          ? 'fill-teal-800 dark:fill-teal-200'
                          : 'fill-slate-800 dark:fill-slate-100'
                      }`}
                    >
                      {state.label}
                    </text>
                  )}
                </g>
              </g>
            );
          })}

          {/* Layer 3: Multi-layered Luminous Comet Token Orbs with Trailing Sparks along exact SVG edge paths */}
          {activeAnimatedEdges.map((edge) => {
            const kp = animDirection === 'backward' ? '1;0' : '0;1';
            const glowColor = simStatus === 'accepted' ? '#10B981' : '#14B8A6';
            const sparkColor = simStatus === 'accepted' ? '#6EE7B7' : '#5EEAD4';
            const orbFill =
              simStatus === 'accepted' ? 'url(#sc-orb-grad-accept)' : 'url(#sc-orb-grad-teal)';

            return (
              <g key={`token-${edge.id}-${stepAnimKey}`} className="pointer-events-none">
                {/* Trailing spark echo 2 (tail end) */}
                <g filter="url(#sc-edge-glow)">
                  <animateMotion
                    begin="78ms"
                    dur={`${animDurationMs}ms`}
                    keyPoints={kp}
                    keyTimes="0;1"
                    calcMode="spline"
                    keySplines="0.22 1 0.36 1"
                    fill="freeze"
                    path={edge.path}
                  />
                  <animate
                    begin="78ms"
                    attributeName="opacity"
                    values="0;0.55;0.42;0"
                    keyTimes="0;0.14;0.75;1"
                    dur={`${animDurationMs + 90}ms`}
                    fill="freeze"
                  />
                  <circle r={5.5} fill={sparkColor} />
                </g>

                {/* Trailing spark echo 1 (mid tail) */}
                <g filter="url(#sc-edge-glow)">
                  <animateMotion
                    begin="38ms"
                    dur={`${animDurationMs}ms`}
                    keyPoints={kp}
                    keyTimes="0;1"
                    calcMode="spline"
                    keySplines="0.22 1 0.36 1"
                    fill="freeze"
                    path={edge.path}
                  />
                  <animate
                    begin="38ms"
                    attributeName="opacity"
                    values="0;0.75;0.6;0"
                    keyTimes="0;0.12;0.78;1"
                    dur={`${animDurationMs + 110}ms`}
                    fill="freeze"
                  />
                  <circle r={7.5} fill={glowColor} />
                </g>

                {/* Main luminous comet head + symbol badge */}
                <g filter="url(#sc-token-glow)">
                  <animateMotion
                    dur={`${animDurationMs}ms`}
                    keyPoints={kp}
                    keyTimes="0;1"
                    calcMode="spline"
                    keySplines="0.22 1 0.36 1"
                    fill="freeze"
                    path={edge.path}
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0.95;0"
                    keyTimes="0;0.08;0.76;0.92;1"
                    dur={`${animDurationMs + 160}ms`}
                    fill="freeze"
                  />
                  <circle r={consumedTokenLabel.length > 2 ? 19 : 17} fill={glowColor} opacity={0.34} />
                  <circle r={consumedTokenLabel.length > 2 ? 13.5 : 11.5} fill={sparkColor} opacity={0.42} />
                  {consumedTokenLabel.length > 2 ? (
                    <rect
                      x={-16}
                      y={-10}
                      width={32}
                      height={20}
                      rx={10}
                      fill={orbFill}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ) : (
                    <circle r={9.5} fill={orbFill} stroke="#FFFFFF" strokeWidth={2} />
                  )}
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    className="font-mono text-[9.5px] font-bold"
                  >
                    {consumedTokenLabel}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Contextual State Popover ("Controls where you look") */}
      {!readonly && selectedState && (
        <div
          style={{
            left: Math.min(
              Math.max(16, selectedState.x * zoom + pan.x + STATE_RADIUS * zoom + 14),
              (svgRef.current?.clientWidth ?? 900) - 245
            ),
            top: Math.min(
              Math.max(84, selectedState.y * zoom + pan.y - 44),
              (svgRef.current?.clientHeight ?? 600) - 180
            ),
          }}
          className="absolute z-20 w-56 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-xl p-3 text-xs"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
              State Inspector
            </span>
            <button
              onClick={() => deleteState(selectedState.id)}
              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
              title="Delete state (Del)"
            >
              <AppIcon icon={Delete02Icon} size={14} />
            </button>
          </div>

          <input
            type="text"
            value={selectedState.label}
            onChange={(e) => updateState(selectedState.id, { label: e.target.value.slice(0, 8) })}
            className="w-full px-2.5 py-1.5 mb-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            placeholder="Label"
          />

          {machine.type === 'Moore' && (
            <div className="mb-2">
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                Moore Output λ({selectedState.label})
              </label>
              <input
                type="text"
                value={selectedState.output ?? ''}
                onChange={(e) => updateState(selectedState.id, { output: e.target.value.slice(0, 6) })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs text-teal-700 dark:text-teal-300 font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                placeholder="0"
              />
            </div>
          )}

          <div className={`grid ${machine.type === 'Mealy' || machine.type === 'Moore' ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5 mb-2`}>
            <button
              onClick={() => updateState(selectedState.id, { isInitial: !selectedState.isInitial })}
              className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border font-medium transition-colors ${
                selectedState.isInitial
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <AppIcon icon={Flag02Icon} size={14} />
              Start
            </button>
            {machine.type !== 'Mealy' && machine.type !== 'Moore' && (
              <button
                onClick={() =>
                  updateState(selectedState.id, {
                    isAccept: !selectedState.isAccept,
                    ...(selectedState.isReject && !selectedState.isAccept ? { isReject: false } : {}),
                  })
                }
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border font-medium transition-colors ${
                  selectedState.isAccept
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <AppIcon icon={CheckmarkCircle02Icon} size={14} />
                Accept
              </button>
            )}
          </div>

          {machine.type === 'TM' && (
            <button
              onClick={() =>
                updateState(selectedState.id, {
                  isReject: !selectedState.isReject,
                  ...(selectedState.isAccept && !selectedState.isReject ? { isAccept: false } : {}),
                })
              }
              className={`w-full mb-2 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border font-medium transition-colors ${
                selectedState.isReject
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Halt Reject State
            </button>
          )}

          <button
            onClick={() => {
              setEdgeDraft({
                fromId: selectedState.id,
                cursorX: selectedState.x + 60,
                cursorY: selectedState.y,
              });
              setSelectedStateId(null);
            }}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white hover:bg-slate-800 dark:hover:bg-teal-500 font-medium transition-colors"
          >
            <AppIcon icon={ArrowRight02Icon} size={14} />
            Add transition
          </button>
        </div>
      )}

      {/* Contextual Transition Popover */}
      {!readonly && selectedEdge && selectedEdgeGeo && (
        <div
          style={{
            left: Math.min(
              Math.max(16, selectedEdgeGeo.labelX * zoom + pan.x + 22),
              (svgRef.current?.clientWidth ?? 900) - 255
            ),
            top: Math.min(
              Math.max(84, selectedEdgeGeo.labelY * zoom + pan.y - 36),
              (svgRef.current?.clientHeight ?? 600) - 200
            ),
          }}
          className="absolute z-20 w-60 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-xl p-3 text-xs"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
              Transition Rule
            </span>
            <button
              onClick={() => deleteEdge(selectedEdge.id)}
              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
              title="Delete transition (Del)"
            >
              <AppIcon icon={Delete02Icon} size={14} />
            </button>
          </div>

          {machine.type === 'TM' ? (
            <div className="space-y-2">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Per-tape rules <span className="font-mono">(␣ blank · * any)</span>
              </div>
              {edgeTmRules.map((rule, rIdx) => (
                <div
                  key={rIdx}
                  className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-indigo-600 dark:text-indigo-300 font-semibold">
                    <span>Tape {rIdx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = edgeTmRules.map((it, idx) =>
                          idx === rIdx ? { ...it, read: BLANK, write: BLANK } : it
                        );
                        setEdgeTmRules(next);
                        commitTmRulesChange(selectedEdge.id, next);
                      }}
                      className="text-[10px] text-slate-400 hover:text-teal-600"
                    >
                      Set ␣
                    </button>
                  </div>
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                    <input
                      type="text"
                      value={rule.read}
                      onChange={(e) => {
                        const next = edgeTmRules.map((it, idx) =>
                          idx === rIdx ? { ...it, read: e.target.value.slice(0, 2) } : it
                        );
                        setEdgeTmRules(next);
                        commitTmRulesChange(selectedEdge.id, next);
                      }}
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-center text-slate-900 dark:text-white"
                      placeholder="Read"
                      title="Read symbol"
                    />
                    <input
                      type="text"
                      value={rule.write}
                      onChange={(e) => {
                        const next = edgeTmRules.map((it, idx) =>
                          idx === rIdx ? { ...it, write: e.target.value.slice(0, 2) } : it
                        );
                        setEdgeTmRules(next);
                        commitTmRulesChange(selectedEdge.id, next);
                      }}
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-center text-teal-700 dark:text-teal-300 font-semibold"
                      placeholder="Write"
                      title="Write symbol"
                    />
                    <div className="flex rounded border border-slate-200 dark:border-slate-700 overflow-hidden">
                      {(['L', 'S', 'R'] as TapeDirection[]).map((dir) => (
                        <button
                          key={dir}
                          type="button"
                          onClick={() => {
                            const next = edgeTmRules.map((it, idx) =>
                              idx === rIdx ? { ...it, move: dir } : it
                            );
                            setEdgeTmRules(next);
                            commitTmRulesChange(selectedEdge.id, next);
                          }}
                          className={`px-1.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                            rule.move === dir
                              ? 'bg-teal-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {dir}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Input symbol(s) <span className="opacity-70">(comma-separated)</span>
              </label>
              <div className="flex gap-1.5 mb-2">
                <input
                  type="text"
                  value={edgeSymbolsText}
                  onChange={(e) => {
                    setEdgeSymbolsText(e.target.value);
                    commitEdgeChanges(
                      selectedEdge.id,
                      e.target.value,
                      edgePopText,
                      edgePushText,
                      edgeOutputText
                    );
                  }}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  placeholder="0, 1"
                />
                {machine.type !== 'DFA' && machine.type !== 'Mealy' && machine.type !== 'Moore' && (
                  <button
                    onClick={() => {
                      const next = edgeSymbolsText.trim()
                        ? `${edgeSymbolsText}, ${EPSILON}`
                        : EPSILON;
                      setEdgeSymbolsText(next);
                      commitEdgeChanges(selectedEdge.id, next, edgePopText, edgePushText, edgeOutputText);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/50"
                    title="Insert epsilon (ε)"
                  >
                    ε
                  </button>
                )}
              </div>
            </>
          )}

          {machine.type === 'Mealy' && (
            <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                Output Symbol (λ)
              </label>
              <input
                type="text"
                value={edgeOutputText}
                onChange={(e) => {
                  setEdgeOutputText(e.target.value);
                  commitEdgeChanges(
                    selectedEdge.id,
                    edgeSymbolsText,
                    edgePopText,
                    edgePushText,
                    e.target.value
                  );
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-semibold text-teal-700 dark:text-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                placeholder="0"
              />
            </div>
          )}

          {machine.type === 'PDA' && (
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  Stack Pop
                </label>
                <input
                  type="text"
                  value={edgePopText}
                  onChange={(e) => {
                    setEdgePopText(e.target.value);
                    commitEdgeChanges(selectedEdge.id, edgeSymbolsText, e.target.value, edgePushText);
                  }}
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-900 dark:text-white"
                  placeholder="ε"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  Stack Push
                </label>
                <input
                  type="text"
                  value={edgePushText}
                  onChange={(e) => {
                    setEdgePushText(e.target.value);
                    commitEdgeChanges(selectedEdge.id, edgeSymbolsText, edgePopText, e.target.value);
                  }}
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-900 dark:text-white"
                  placeholder="ε"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle hint when drafting an edge */}
      {!readonly && edgeDraft && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg pointer-events-none">
          Click a target state to connect (click same state for self-loop, Esc to cancel)
        </div>
      )}
    </div>
  );
};
