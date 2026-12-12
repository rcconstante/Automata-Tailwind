import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Add01Icon,
  ArrowRight02Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  CodeIcon,
  CommandIcon,
  PlayIcon,
  Search01Icon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { AutomatonMachine, BatchTestResult } from '../../engine/types';
import { EXAMPLE_MACHINES } from '../../engine/examples';
import { validateRegexSyntax } from '../../engine/regexEngine';
import { runBatchTests } from '../../engine/automataEngine';

const MACHINE_BADGE_STYLES: Record<AutomatonMachine['type'], string> = {
  DFA: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  NFA: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  eNFA: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  PDA: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  TM: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Mealy: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
  Moore: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
};

const REGEX_PRESETS = [
  { label: 'Any a/b', pattern: '(a+b)*', desc: 'All strings over {a, b}' },
  { label: 'Ends in 01', pattern: '(0+1)*01', desc: 'Binary ending with 01' },
  { label: 'Contains aba', pattern: '(a+b)*aba(a+b)*', desc: 'Substring aba' },
  { label: 'Starts aa or bb', pattern: '(aa+bb)(a+b)*', desc: 'Prefix aa or bb' },
  { label: 'Optional prefix', pattern: 'a?b*a', desc: 'Optional a, b*, then a' },
];

interface RegexModalProps {
  open: boolean;
  onClose: () => void;
  onCompile: (pattern: string, targetType: 'DFA' | 'NFA' | 'eNFA') => void;
}

export const RegexCompilerModal: React.FC<RegexModalProps> = ({ open, onClose, onCompile }) => {
  const [pattern, setPattern] = useState('(a+b)*aba');
  const [targetType, setTargetType] = useState<'DFA' | 'NFA' | 'eNFA'>('DFA');
  const [compileError, setCompileError] = useState('');

  const validation = useMemo(() => validateRegexSyntax(pattern), [pattern]);

  if (!open) return null;

  const handleCompile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) return;
    setCompileError('');
    onCompile(pattern, targetType);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <AppIcon icon={CodeIcon} size={17} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Compile Regular Expression
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Build an interactive ε-NFA, NFA, or minimized DFA directly onto the canvas.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <form onSubmit={handleCompile} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Regular Expression
            </label>
            <input
              type="text"
              value={pattern}
              onChange={(e) => {
                setPattern(e.target.value);
                setCompileError('');
              }}
              placeholder="e.g. (a+b)*aba"
              className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                validation.valid
                  ? 'border-slate-200 dark:border-slate-700 focus:ring-teal-500/40'
                  : 'border-rose-400 focus:ring-rose-500/30'
              }`}
              autoFocus
            />
            {!validation.valid && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{validation.error}</p>
            )}
            {compileError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{compileError}</p>
            )}
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Operators: <code className="font-mono">+</code> or <code className="font-mono">|</code> (union),{' '}
              <code className="font-mono">*</code> (Kleene star), <code className="font-mono">?</code> (optional),{' '}
              <code className="font-mono">( )</code> (group), <code className="font-mono">$</code> or{' '}
              <code className="font-mono">ε</code> (empty).
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Quick Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {REGEX_PRESETS.map((preset) => (
                <button
                  key={preset.pattern}
                  type="button"
                  onClick={() => setPattern(preset.pattern)}
                  className="px-2.5 py-1 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors font-mono"
                  title={preset.desc}
                >
                  {preset.pattern}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Automaton
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['DFA', 'NFA', 'eNFA'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTargetType(t)}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium transition-all ${
                    targetType === t
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t === 'DFA' ? 'Minimized DFA' : t === 'eNFA' ? 'ε-NFA (Thompson)' : 'NFA'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!validation.valid}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white shadow-sm transition-colors"
            >
              <AppIcon icon={SparklesIcon} size={15} />
              Generate Machine
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ExamplesModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (machine: AutomatonMachine) => void;
}

export const ExamplesModal: React.FC<ExamplesModalProps> = ({ open, onClose, onSelect }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Worked Automata Examples
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Load a verified machine into a fresh studio tab and step through its computation.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="p-5 grid sm:grid-cols-2 gap-3 overflow-y-auto">
          {EXAMPLE_MACHINES.map((ex) => (
            <button
              key={ex.id}
              onClick={() => {
                onSelect(ex);
                onClose();
              }}
              className="group text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-teal-400 dark:hover:border-teal-600 hover:bg-white dark:hover:bg-slate-800 transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                  {ex.name}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${MACHINE_BADGE_STYLES[ex.type]}`}
                >
                  {ex.type === 'eNFA' ? 'ε-NFA' : ex.type}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                {ex.description}
              </p>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>
                  {ex.states.length} states · {ex.transitions.length} edges
                </span>
                <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-medium">
                  Open
                  <AppIcon icon={ArrowRight02Icon} size={13} />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface BatchTestsModalProps {
  open: boolean;
  onClose: () => void;
  machine: AutomatonMachine;
  onTraceInput: (input: string) => void;
}

export const BatchTestsModal: React.FC<BatchTestsModalProps> = ({
  open,
  onClose,
  machine,
  onTraceInput,
}) => {
  const [rawText, setRawText] = useState('');
  const [newCase, setNewCase] = useState('');

  useEffect(() => {
    if (open) {
      const defaults =
        machine.sampleTests && machine.sampleTests.length > 0
          ? machine.sampleTests.map((t) => t.input)
          : [machine.defaultInput, ''];
      setRawText(defaults.join('\n'));
    }
  }, [open, machine.id]);

  const results: BatchTestResult[] = useMemo(() => {
    if (!open) return [];
    const lines = rawText.split('\n');
    const items = lines
      .map((line) => line.trim())
      .filter((line, idx, arr) => !(line === '' && arr.length === 1 && rawText === ''))
      .map((input) => {
        const match = machine.sampleTests?.find((s) => s.input === input);
        return { input, expected: match?.expected, expectedOutput: match?.expectedOutput };
      });
    return runBatchTests(machine, items);
  }, [open, rawText, machine]);

  if (!open) return null;

  const acceptedCount = results.filter((r) => r.accepted).length;

  const handleAddCase = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCase.trim();
    setRawText((prev) => (prev.trim() === '' ? cleaned : `${prev}\n${cleaned}`));
    setNewCase('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <AppIcon icon={CheckListIcon} size={17} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Batch Test Runner — {machine.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {acceptedCount} accepted · {results.length - acceptedCount} rejected across {results.length} strings
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="p-5 grid md:grid-cols-2 gap-4 overflow-y-auto">
          <div className="flex flex-col">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Input Strings (one per line)
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={9}
              placeholder="Enter one string per line..."
              className="flex-1 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
            />
            <form onSubmit={handleAddCase} className="flex gap-1.5 mt-2">
              <input
                type="text"
                value={newCase}
                onChange={(e) => setNewCase(e.target.value)}
                placeholder="Add test string..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-teal-500"
              >
                <AppIcon icon={Add01Icon} size={14} />
                Add
              </button>
            </form>
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Live Results
            </span>
            <div className="flex-1 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-72 bg-slate-50/40 dark:bg-slate-950/30">
              {results.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Add strings on the left to test them.
                </div>
              ) : (
                results.map((res, idx) => (
                  <div
                    key={`${idx}-${res.input}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-white dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AppIcon
                        icon={res.accepted ? CheckmarkCircle02Icon : CancelCircleIcon}
                        size={15}
                        className={res.accepted ? 'text-emerald-500' : 'text-rose-500'}
                      />
                      <span className="font-mono text-slate-900 dark:text-slate-100 truncate">
                        {res.input === '' ? 'ε (empty)' : res.input}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {machine.type === 'Mealy' || machine.type === 'Moore' ? (
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                            res.accepted
                              ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                          title={
                            res.expectedOutput !== undefined
                              ? `Expected output: ${res.expectedOutput}`
                              : 'Produced output'
                          }
                        >
                          {res.output !== undefined ? `→ ${res.output || 'ε'}` : 'HALT'}
                        </span>
                      ) : (
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-medium ${
                            res.accepted
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {res.accepted ? 'ACCEPT' : 'REJECT'}
                        </span>
                      )}
                      <button
                        onClick={() => {
                          onTraceInput(res.input);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60"
                        title="Load onto tape and trace"
                      >
                        <AppIcon icon={PlayIcon} size={12} />
                        Trace
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: CommandItem[];
}

export const CommandPaletteModal: React.FC<CommandPaletteProps> = ({ open, onClose, commands }) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIdx]) {
      e.preventDefault();
      filtered[activeIdx].action();
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-slate-950/45 backdrop-blur-xs p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <AppIcon icon={Search01Icon} size={17} className="text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, conversions, examples..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-400">
            ESC
          </span>
        </div>

        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching commands found.
            </div>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={cmd.id}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-xs transition-colors ${
                  idx === activeIdx
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {cmd.group}
                  </span>
                  <span className="font-medium">{cmd.label}</span>
                </div>
                {cmd.shortcut && (
                  <span className="font-mono text-[10px] text-slate-400">{cmd.shortcut}</span>
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <AppIcon icon={CommandIcon} size={12} /> Statecraft Command Palette
          </span>
          <span>↑↓ navigate · ↵ run</span>
        </div>
      </div>
    </div>
  );
};
