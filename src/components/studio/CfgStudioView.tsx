import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDataTransferHorizontalIcon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  CodeIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PreviousIcon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import {
  CFG_PRESETS,
  convertCfgToCnf,
  convertCfgToPda,
  formatCfgGrammar,
  parseCfg,
  ParseTreeNode,
  runCyk,
  runEarley,
} from '../../engine/cfgEngine';
import { AutomatonMachine } from '../../engine/types';
import { ParseTreeCanvas } from './ParseTreeCanvas';

interface CfgStudioViewProps {
  initialSource?: string;
  initialInput?: string;
  onConvertToPda: (pda: AutomatonMachine) => void;
  onClose: () => void;
}

function countTreeNodes(root: ParseTreeNode | null): number {
  if (!root) return 0;
  return 1 + root.children.reduce((acc, c) => acc + countTreeNodes(c), 0);
}

export const CfgStudioView: React.FC<CfgStudioViewProps> = ({
  initialSource,
  initialInput,
  onConvertToPda,
  onClose,
}) => {
  const [source, setSource] = useState(initialSource || CFG_PRESETS[0].source);
  const [input, setInput] = useState(initialInput ?? CFG_PRESETS[0].defaultInput);
  const [parserMode, setParserMode] = useState<'earley' | 'cyk'>('earley');
  const [treeIndex, setTreeIndex] = useState(0);
  const [rightTab, setRightTab] = useState<'cyk' | 'cnf'>('cyk');
  const [cnfStageIdx, setCnfStageIdx] = useState(4);
  const [highlightSpan, setHighlightSpan] = useState<{
    start: number;
    end: number;
    symbol?: string;
  } | null>(null);

  // Derivation reveal playback
  const [revealCount, setRevealCount] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const parsed = useMemo(() => parseCfg(source), [source]);

  const cnfData = useMemo(() => {
    if (!parsed.grammar) return null;
    try {
      return convertCfgToCnf(parsed.grammar);
    } catch {
      return null;
    }
  }, [parsed.grammar]);

  const earleyRes = useMemo(() => {
    if (!parsed.grammar) return null;
    try {
      return runEarley(parsed.grammar, input, 5);
    } catch {
      return null;
    }
  }, [parsed.grammar, input]);

  const cykRes = useMemo(() => {
    if (!cnfData) return null;
    try {
      return runCyk(cnfData.cnf, input, 5);
    } catch {
      return null;
    }
  }, [cnfData, input]);

  const activeTrees = parserMode === 'earley' ? (earleyRes?.trees ?? []) : (cykRes?.trees ?? []);
  const accepted = parserMode === 'earley' ? Boolean(earleyRes?.accepted) : Boolean(cykRes?.accepted);
  const safeTreeIdx = Math.min(treeIndex, Math.max(0, activeTrees.length - 1));
  const activeTree = activeTrees[safeTreeIdx] ?? null;
  const totalNodes = useMemo(() => countTreeNodes(activeTree), [activeTree]);

  useEffect(() => {
    setTreeIndex(0);
    setHighlightSpan(null);
    setRevealCount(null);
    setPlaying(false);
  }, [source, input, parserMode]);

  useEffect(() => {
    if (!playing || totalNodes === 0) return;
    const curr = revealCount ?? totalNodes;
    if (curr >= totalNodes - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealCount((v) => Math.min(totalNodes - 1, (v ?? 0) + 1));
    }, 460);
    return () => window.clearTimeout(timer);
  }, [playing, revealCount, totalNodes]);

  const currentStage = cnfData?.stages[Math.min(cnfStageIdx, (cnfData?.stages.length ?? 1) - 1)];

  return (
    <div className="fixed inset-0 z-30 bg-blueprint-grid flex flex-col">
      {/* TOP-LEFT FLOATING CFG GRAMMAR EDITOR CARD */}
      <div
        className="fixed top-3.5 left-3.5 z-30 w-[300px] sm:w-[340px] flex flex-col gap-2"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
              CFG
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Grammar &amp; Parse Trees
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={13} />
            Back
          </button>
        </div>

        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_12px_36px_rgba(15,23,42,0.08)] p-3.5 space-y-3">
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1">
            {CFG_PRESETS.map((p) => {
              const chipLabel =
                p.id === 'cfg-arith-ambiguous'
                  ? 'Arithmetic'
                  : p.id === 'cfg-parens'
                  ? 'Parens'
                  : p.id === 'cfg-anbn'
                  ? 'aⁿbⁿ'
                  : 'Palindromes';
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSource(p.source);
                    setInput(p.defaultInput);
                  }}
                  title={p.name}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-medium border transition-colors ${
                    source.trim() === p.source.trim()
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400'
                  }`}
                >
                  {chipLabel}
                </button>
              );
            })}
          </div>

          {/* Rule Editor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <AppIcon icon={CodeIcon} size={12} className="text-teal-600" />
                Production Rules
              </span>
              <span className="font-mono text-[10px] text-slate-400">A -&gt; α | β</span>
            </div>
            <textarea
              value={source}
              onChange={(e) => setSource(e.target.value)}
              rows={5}
              spellCheck={false}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
              placeholder="S -> a S b | ε"
            />
            {parsed.error && (
              <p className="mt-1 text-[11px] font-mono text-rose-600 dark:text-rose-400">
                {parsed.error}
              </p>
            )}
          </div>

          {/* Parser Mode + CFG -> PDA */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[10.5px] font-semibold">
              <button
                type="button"
                onClick={() => setParserMode('earley')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  parserMode === 'earley'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Earley
              </button>
              <button
                type="button"
                onClick={() => setParserMode('cyk')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  parserMode === 'cyk'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                CYK (CNF)
              </button>
            </div>

            {parsed.grammar && (
              <button
                type="button"
                onClick={() => {
                  const pda = convertCfgToPda(parsed.grammar!, input);
                  onConvertToPda(pda);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-[11px] font-semibold transition-colors"
              >
                <AppIcon icon={ArrowDataTransferHorizontalIcon} size={12} />
                Open as PDA
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TOP-CENTER DARK INPUT & DERIVATION PLAYBACK BAR */}
      <div
        className="fixed left-1/2 -translate-x-1/2 top-3.5 z-30 max-w-[94vw]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#141722] text-slate-100 border border-slate-800/90 shadow-[0_12px_36px_rgba(15,23,42,0.22)]">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            String
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="n+n*n"
            className="w-32 sm:w-40 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 focus:border-teal-500 font-mono text-xs text-white focus:outline-none"
          />

          <div className="h-5 w-px bg-slate-800" />

          {/* Leftmost Derivation Step Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setRevealCount((v) => Math.max(0, (v ?? totalNodes - 1) - 1));
              }}
              disabled={!activeTree || (revealCount !== null && revealCount <= 0)}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              title="Previous derivation step"
            >
              <AppIcon icon={PreviousIcon} size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeTree) return;
                if (revealCount === null || revealCount >= totalNodes - 1) {
                  setRevealCount(0);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
              disabled={!activeTree}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white"
              title={playing ? 'Pause derivation' : 'Animate leftmost derivation'}
            >
              <AppIcon icon={playing ? PauseIcon : PlayIcon} size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setRevealCount((v) =>
                  v === null ? 0 : Math.min(totalNodes - 1, v + 1)
                );
              }}
              disabled={!activeTree || (revealCount !== null && revealCount >= totalNodes - 1)}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              title="Next derivation step"
            >
              <AppIcon icon={NextIcon} size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setRevealCount(null);
              }}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
              title="Show full tree"
            >
              <AppIcon icon={RefreshIcon} size={13} />
            </button>
          </div>

          <div className="h-5 w-px bg-slate-800 hidden sm:block" />

          {/* Verdict & Ambiguity Tree Switcher */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium ${
              accepted
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            <AppIcon
              icon={accepted ? CheckmarkCircle02Icon : CancelCircleIcon}
              size={14}
              className={accepted ? 'text-emerald-400' : 'text-rose-400'}
            />
            <span>{accepted ? 'Derived' : 'Rejected'}</span>
          </div>

          {activeTrees.length > 1 && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono text-[10.5px]">
              <AppIcon icon={SparklesIcon} size={12} />
              <span>Ambiguous</span>
              <button
                type="button"
                onClick={() => setTreeIndex((i) => (i + 1) % activeTrees.length)}
                className="ml-1 px-1.5 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/40 text-white font-bold"
                title="Switch to alternate parse tree"
              >
                Tree {safeTreeIdx + 1}/{activeTrees.length}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT FLOATING CYK DP TABLE & 5-STAGE CNF INSPECTOR DRAWER */}
      <div
        className="fixed right-3.5 top-20 z-30 w-[330px] sm:w-[385px] max-h-[calc(100dvh-110px)] flex flex-col rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_18px_48px_rgba(15,23,42,0.14)] overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setRightTab('cyk')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                rightTab === 'cyk'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              CYK Table
            </button>
            <button
              type="button"
              onClick={() => setRightTab('cnf')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                rightTab === 'cnf'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              CNF (5 Stages)
            </button>
          </div>
          {highlightSpan && (
            <button
              type="button"
              onClick={() => setHighlightSpan(null)}
              className="text-[10.5px] font-mono text-teal-700 dark:text-teal-400 hover:underline"
            >
              Clear highlight
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto p-3.5">
          {rightTab === 'cyk' ? (
            cykRes && cykRes.tokens.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click any cell to highlight its derived span on the parse tree.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse font-mono text-[10.5px]">
                    <tbody>
                      {[...cykRes.table].reverse().map((row, revIdx) => {
                        const len = cykRes.table.length - revIdx;
                        return (
                          <tr key={len}>
                            <td className="pr-1.5 py-1 text-[10px] text-slate-400 font-semibold">
                              L{len}
                            </td>
                            {row.map((cell, startIdx) => {
                              const isSelected =
                                highlightSpan?.start === startIdx &&
                                highlightSpan?.end === startIdx + len;
                              const isTopStart =
                                len === cykRes.tokens.length &&
                                startIdx === 0 &&
                                cell.some((c) => c.symbol === cnfData?.cnf.startSymbol);
                              return (
                                <td key={startIdx} className="p-0.5">
                                  <button
                                    type="button"
                                    disabled={cell.length === 0}
                                    onClick={() =>
                                      setHighlightSpan({
                                        start: startIdx,
                                        end: startIdx + len,
                                      })
                                    }
                                    className={`w-full min-w-[44px] px-1.5 py-1.5 rounded-lg border text-center transition-all ${
                                      isSelected
                                        ? 'bg-teal-600 text-white border-teal-500 font-bold shadow-xs'
                                        : isTopStart
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-bold'
                                        : cell.length > 0
                                        ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-400'
                                        : 'bg-transparent border-slate-100 dark:border-slate-800/60 text-slate-300 dark:text-slate-700'
                                    }`}
                                  >
                                    {cell.length > 0
                                      ? cell.map((c) => c.symbol).slice(0, 3).join(',')
                                      : '∅'}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                      <tr>
                        <td />
                        {cykRes.tokens.map((tok, i) => (
                          <td
                            key={i}
                            className="pt-1.5 text-center font-bold text-teal-700 dark:text-teal-300"
                          >
                            {tok}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                Enter a non-empty string to populate the CYK triangular DP table.
              </div>
            )
          ) : cnfData && currentStage ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1">
                {cnfData.stages.map((st, idx) => (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => setCnfStageIdx(idx)}
                    className={`flex-1 py-1 rounded-lg font-mono text-[10.5px] font-bold border transition-colors ${
                      cnfStageIdx === idx
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st.step}
                  </button>
                ))}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Stage {currentStage.step}: {currentStage.title}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {currentStage.description}
                </p>
              </div>
              <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 font-mono text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[340px] overflow-y-auto">
                {formatCfgGrammar(currentStage.grammar)}
              </pre>
            </div>
          ) : null}
        </div>
      </div>

      {/* MAIN FULL-VIEWPORT D3-HIERARCHY PARSE TREE CANVAS */}
      <div className="flex-1 w-full h-full">
        <ParseTreeCanvas
          root={activeTree}
          revealCount={revealCount}
          highlightSpan={highlightSpan}
        />
      </div>
    </div>
  );
};
