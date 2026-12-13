import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Add01Icon,
  Alert02Icon,
  ArrowDataTransferHorizontalIcon,
  ArrowDown01Icon,
  BookOpen01Icon,
  Cancel01Icon,
  CheckListIcon,
  CodeIcon,
  CommandIcon,
  Copy01Icon,
  Delete02Icon,
  Download04Icon,
  FloppyDiskIcon,
  FlowConnectionIcon,
  FolderOpenIcon,
  GridTableIcon,
  HelpCircleIcon,
  ImageDownload02Icon,
  Layers01Icon,
  Maximize02Icon,
  Moon02Icon,
  Redo02Icon,
  Share08Icon,
  SparklesIcon,
  Sun03Icon,
  Undo02Icon,
  VolumeHighIcon,
  VolumeOffIcon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';
import { BrandLogo } from '../components/BrandLogo';
import { StoreBadges } from '../components/StoreBadges';
import { Loader } from '../components/ui/loader';
import { AutomataCanvas, CanvasTool } from '../components/studio/AutomataCanvas';
import { TransitionTableDrawer } from '../components/studio/TransitionTableDrawer';
import { LanguageOpsModal } from '../components/studio/LanguageOpsModal';
import { WalkthroughOverlay } from '../components/studio/WalkthroughOverlay';
import { CfgStudioView } from '../components/studio/CfgStudioView';
import { convertPdaToCfg, formatCfgGrammar } from '../engine/cfgEngine';
import { PlaybackSpeed, RegexTargetType, TapeBar } from '../components/studio/TapeBar';
import { TuringTapeBar } from '../components/studio/TuringTapeBar';
import {
  BatchTestsModal,
  CommandItem,
  CommandPaletteModal,
  ExamplesModal,
  RegexCompilerModal,
} from '../components/studio/StudioModals';
import {
  autoLayoutMachine,
  convertEnfaToNfa,
  convertNfaToDfa,
  minimizeDfa,
  simulateMachine,
  validateMachineStructure,
} from '../engine/automataEngine';
import {
  convertMealyToMoore,
  convertMooreToMealy,
  isTransducerType,
} from '../engine/transducerEngine';
import {
  complementDfa,
  dfaToRegex,
  reverseAutomaton,
} from '../engine/languageOpsEngine';
import {
  buildMinimizationWalkthrough,
  buildSubsetWalkthrough,
  buildThompsonWalkthrough,
  WalkthroughSession,
} from '../engine/walkthroughEngine';
import { compileRegexToMachine, validateRegexSyntax } from '../engine/regexEngine';
import { EXAMPLE_MACHINES, HERO_DEMO_MACHINE } from '../engine/examples';
import { AutomatonMachine, MachineType } from '../engine/types';
import { useTheme } from '../contexts/ThemeContext';
import { decodeSharedMachine, encodeSharedMachine } from '../lib/shareCodec';
import { exportMachineToDot, exportMachineToLatexTikz } from '../lib/exporters';
import {
  loadSfxEnabled,
  playAcceptSfx,
  playBuildSfx,
  playPopSfx,
  playRejectSfx,
  playStepSfx,
  saveSfxEnabled,
} from '../lib/sfx';

const STORAGE_KEY = 'statecraft-workspace-v1';

const TYPE_BADGE: Record<MachineType, { label: string; className: string }> = {
  DFA: {
    label: 'DFA',
    className:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
  },
  NFA: {
    label: 'NFA',
    className:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
  },
  eNFA: {
    label: 'ε-NFA',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  },
  PDA: {
    label: 'PDA',
    className:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
  },
  TM: {
    label: 'TM',
    className:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
  },
  Mealy: {
    label: 'Mealy',
    className:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800',
  },
  Moore: {
    label: 'Moore',
    className:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800',
  },
};

function cloneMachine(m: AutomatonMachine, overrideId?: string): AutomatonMachine {
  return {
    ...m,
    id: overrideId ?? `m_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    states: m.states.map((s) => ({ ...s })),
    transitions: m.transitions.map((t) => ({
      ...t,
      symbols: [...t.symbols],
      ...(t.tmRules ? { tmRules: t.tmRules.map((r) => ({ ...r })) } : {}),
    })),
    sampleTests: m.sampleTests ? m.sampleTests.map((t) => ({ ...t })) : undefined,
  };
}

function loadInitialWorkspace(): AutomatonMachine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].states) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [cloneMachine(EXAMPLE_MACHINES[0], 'ws-dfa-1'), cloneMachine(EXAMPLE_MACHINES[2], 'ws-nfa-1')];
}

export default function Simulator() {
  const { theme, toggleTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [machines, setMachines] = useState<AutomatonMachine[]>(loadInitialWorkspace);
  const [activeId, setActiveId] = useState<string>(() => machines[0]?.id ?? '');

  const activeMachine = useMemo(
    () => machines.find((m) => m.id === activeId) ?? machines[0],
    [machines, activeId]
  );

  const [inputString, setInputString] = useState<string>(() => activeMachine?.defaultInput ?? '11001010');
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [stepAnimKey, setStepAnimKey] = useState(0);
  const [animDirection, setAnimDirection] = useState<'forward' | 'backward'>('forward');
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(loadSfxEnabled);

  const animDurationMs = playbackSpeed === 0.5 ? 640 : playbackSpeed === 2 ? 240 : 440;
  const playIntervalMs = playbackSpeed === 0.5 ? 1080 : playbackSpeed === 2 ? 420 : 740;

  const [inlineRegex, setInlineRegex] = useState<string>(
    () => activeMachine?.regex ?? '(a+b)*aba'
  );
  const [inlineRegexTarget, setInlineRegexTarget] = useState<RegexTargetType>('DFA');
  const [regexPanelOpen, setRegexPanelOpen] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  );
  const [isCompiling, setIsCompiling] = useState(false);
  const [compilingLabel, setCompilingLabel] = useState('Compiling & rendering automaton…');

  const inlineRegexValid = useMemo(() => validateRegexSyntax(inlineRegex), [inlineRegex]);

  const [tool, setTool] = useState<CanvasTool>('select');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Menus & Modals
  const [openTabsMenu, setOpenTabsMenu] = useState(false);
  const [openTypeMenu, setOpenTypeMenu] = useState(false);
  const [openConvertMenu, setOpenConvertMenu] = useState(false);
  const [openExportMenu, setOpenExportMenu] = useState(false);
  const [openHelpPopover, setOpenHelpPopover] = useState(false);
  const [openWarningsPopover, setOpenWarningsPopover] = useState(false);

  const [regexModalOpen, setRegexModalOpen] = useState(false);
  const [examplesModalOpen, setExamplesModalOpen] = useState(false);
  const [testsModalOpen, setTestsModalOpen] = useState(false);
  const [langOpsModalOpen, setLangOpsModalOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [walkthrough, setWalkthrough] = useState<WalkthroughSession | null>(null);
  const [walkthroughIdx, setWalkthroughIdx] = useState(0);
  const [cfgOpen, setCfgOpen] = useState(false);
  const [cfgSeed, setCfgSeed] = useState<{ source?: string; input?: string } | null>(null);

  // Undo / Redo history per active editing session
  const [undoStack, setUndoStack] = useState<AutomatonMachine[]>([]);
  const [redoStack, setRedoStack] = useState<AutomatonMachine[]>([]);

  const [editingTitle, setEditingTitle] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(machines));
    } catch {
      // ignore quota errors
    }
  }, [machines]);

  // Handle URL query params (?s=... compact share, ?example=..., ?regex=..., or legacy ?m=...)
  useEffect(() => {
    const exampleId = searchParams.get('example');
    const demo = searchParams.get('demo');
    const compactShare = searchParams.get('s');
    const shared = searchParams.get('m');
    const regexParam = searchParams.get('regex');
    const typeParam = searchParams.get('type') as RegexTargetType | null;

    if (compactShare) {
      const decoded = decodeSharedMachine(compactShare);
      if (decoded) {
        const fresh = cloneMachine(decoded);
        setMachines((prev) => [fresh, ...prev]);
        setActiveId(fresh.id);
        setInputString(fresh.defaultInput ?? '');
        if (fresh.regex) setInlineRegex(fresh.regex);
        showToast(`Loaded shared machine "${fresh.name}"`);
      } else {
        showToast('Invalid or corrupted share link.');
      }
      setSearchParams({}, { replace: true });
      return;
    }

    if (regexParam) {
      const target: RegexTargetType =
        typeParam === 'NFA' || typeParam === 'eNFA' ? typeParam : 'DFA';
      setInlineRegex(regexParam);
      setInlineRegexTarget(target);
      handleCompileRegexAsync(regexParam, target);
      setSearchParams({}, { replace: true });
      return;
    }

    if (shared) {
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(shared))) as AutomatonMachine;
        if (decoded && Array.isArray(decoded.states) && Array.isArray(decoded.transitions)) {
          const fresh = cloneMachine(decoded);
          setMachines((prev) => [fresh, ...prev]);
          setActiveId(fresh.id);
          setInputString(fresh.defaultInput ?? '');
          showToast(`Loaded shared machine "${fresh.name}"`);
        }
      } catch {
        showToast('Invalid share link data.');
      }
      setSearchParams({}, { replace: true });
      return;
    }

    if (demo === 'hero') {
      const fresh = cloneMachine(HERO_DEMO_MACHINE);
      const centered = autoLayoutMachine(fresh);
      setMachines((prev) => [centered, ...prev]);
      setActiveId(centered.id);
      setInputString(centered.defaultInput);
      setSearchParams({}, { replace: true });
      return;
    }

    if (exampleId) {
      const found = EXAMPLE_MACHINES.find((e) => e.id === exampleId);
      if (found) {
        const fresh = cloneMachine(found);
        setMachines((prev) => [fresh, ...prev]);
        setActiveId(fresh.id);
        setInputString(fresh.defaultInput);
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, showToast]);

  // Center graph smoothly whenever active machine changes
  const fitToView = useCallback(
    (targetMachine?: AutomatonMachine) => {
      const m = targetMachine ?? activeMachine;
      const wrapper = canvasWrapperRef.current;
      if (!m || !wrapper || m.states.length === 0) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      const rect = wrapper.getBoundingClientRect();
      const xs = m.states.map((s) => s.x);
      const ys = m.states.map((s) => s.y);
      const minX = Math.min(...xs) - 90;
      const maxX = Math.max(...xs) + 90;
      const minY = Math.min(...ys) - 100;
      const maxY = Math.max(...ys) + 100;

      const contentW = Math.max(240, maxX - minX);
      const contentH = Math.max(200, maxY - minY);
      const availW = Math.max(320, rect.width - 140);
      const availH = Math.max(260, rect.height - 210);

      const nextZoom = Math.min(1.25, Math.max(0.22, Math.min(availW / contentW, availH / contentH)));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      setZoom(Number(nextZoom.toFixed(2)));
      setPan({
        x: Math.round(rect.width / 2 - centerX * nextZoom),
        y: Math.round(rect.height / 2 - centerY * nextZoom),
      });
    },
    [activeMachine]
  );

  useEffect(() => {
    fitToView(activeMachine);
    setUndoStack([]);
    setRedoStack([]);
    if (activeMachine) {
      if (activeMachine.type === 'DFA' || activeMachine.type === 'NFA' || activeMachine.type === 'eNFA') {
        setInlineRegexTarget(activeMachine.type);
      }
      if (activeMachine.regex) {
        setInlineRegex(activeMachine.regex);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  // Simulation steps
  const steps = useMemo(
    () => (activeMachine ? simulateMachine(activeMachine, inputString) : []),
    [activeMachine, inputString]
  );

  const safeStepIdx = Math.min(currentStepIdx, Math.max(0, steps.length - 1));
  const activeStep = steps[safeStepIdx] ?? null;

  const warnings = useMemo(
    () => (activeMachine ? validateMachineStructure(activeMachine) : []),
    [activeMachine]
  );

  const triggerStepFeedback = useCallback(
    (nextIdx: number, dir: 'forward' | 'backward') => {
      setAnimDirection(dir);
      setStepAnimKey((k) => k + 1);
      if (nextIdx > 0) {
        playStepSfx(nextIdx, sfxEnabled);
      } else {
        playPopSfx(sfxEnabled);
      }
      const targetStep = steps[nextIdx];
      if (dir === 'forward' && targetStep) {
        if (targetStep.status === 'accepted') {
          window.setTimeout(() => playAcceptSfx(sfxEnabled), Math.round(animDurationMs * 0.65));
        } else if (targetStep.status === 'rejected') {
          window.setTimeout(() => playRejectSfx(sfxEnabled), Math.round(animDurationMs * 0.6));
        }
      }
    },
    [animDurationMs, sfxEnabled, steps]
  );

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    const maxIdx = Math.max(0, steps.length - 1);
    if (safeStepIdx >= maxIdx) return;
    const nextIdx = safeStepIdx + 1;
    setCurrentStepIdx(nextIdx);
    triggerStepFeedback(nextIdx, 'forward');
  }, [safeStepIdx, steps.length, triggerStepFeedback]);

  const handleStepBack = useCallback(() => {
    setIsPlaying(false);
    if (safeStepIdx <= 0) return;
    const prevIdx = safeStepIdx - 1;
    setCurrentStepIdx(prevIdx);
    triggerStepFeedback(prevIdx, 'backward');
  }, [safeStepIdx, triggerStepFeedback]);

  const handleResetSimulation = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
    setStepAnimKey(0);
    playPopSfx(sfxEnabled);
  }, [sfxEnabled]);

  const handleTogglePlay = useCallback(() => {
    if (steps.length <= 1) return;
    if (safeStepIdx >= steps.length - 1) {
      setCurrentStepIdx(0);
      setStepAnimKey(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  }, [safeStepIdx, steps.length]);

  const handleCycleSpeed = useCallback(() => {
    setPlaybackSpeed((s) => (s === 1 ? 2 : s === 2 ? 0.5 : 1));
    playPopSfx(sfxEnabled);
  }, [sfxEnabled]);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      saveSfxEnabled(next);
      if (next) playPopSfx(true);
      return next;
    });
  }, []);

  // Playback timer synchronized with SVG token animation speed
  useEffect(() => {
    if (!isPlaying) return;
    if (safeStepIdx >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const delay = safeStepIdx === 0 ? 180 : playIntervalMs;
    const timer = window.setTimeout(() => {
      const nextIdx = Math.min(safeStepIdx + 1, steps.length - 1);
      setCurrentStepIdx(nextIdx);
      triggerStepFeedback(nextIdx, 'forward');
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isPlaying, playIntervalMs, safeStepIdx, steps.length, triggerStepFeedback]);

  const updateActiveMachine = (updated: AutomatonMachine, recordHistory = true) => {
    if (recordHistory && activeMachine && activeMachine.id === updated.id) {
      setUndoStack((prev) => [...prev.slice(-29), cloneMachine(activeMachine, activeMachine.id)]);
      setRedoStack([]);
    }
    setMachines((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || !activeMachine) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-29), cloneMachine(activeMachine, activeMachine.id)]);
    setMachines((prev) => prev.map((m) => (m.id === previous.id ? previous : m)));
    setCurrentStepIdx(0);
    setIsPlaying(false);
    playPopSfx(sfxEnabled);
  }, [activeMachine, sfxEnabled, undoStack]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0 || !activeMachine) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-29), cloneMachine(activeMachine, activeMachine.id)]);
    setMachines((prev) => prev.map((m) => (m.id === next.id ? next : m)));
    setCurrentStepIdx(0);
    setIsPlaying(false);
    playPopSfx(sfxEnabled);
  }, [activeMachine, redoStack, sfxEnabled]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepBack();
      } else if (e.key.toLowerCase() === 'r') {
        handleResetSimulation();
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        setTool((t) => (t === 'add-state' ? 'select' : 'add-state'));
      } else if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey) {
        setTool((t) => (t === 'add-edge' ? 'select' : 'add-edge'));
      } else if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey) {
        setTableOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleResetSimulation, handleStepBack, handleStepForward, handleTogglePlay, handleUndo]);

  const openMachineInNewTab = useCallback((machine: AutomatonMachine, message?: string) => {
    const fresh = cloneMachine(machine);
    setMachines((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInputString(fresh.defaultInput ?? '');
    if (fresh.regex) setInlineRegex(fresh.regex);
    setCurrentStepIdx(0);
    setIsPlaying(false);
    if (message) showToast(message);
  }, [showToast]);

  const handleCompileRegexAsync = useCallback(
    (pattern: string, target: RegexTargetType) => {
      const cleaned = pattern.trim();
      if (!cleaned) return;
      setCompilingLabel(`Compiling ${target === 'eNFA' ? 'ε-NFA' : target} & arranging states…`);
      setIsCompiling(true);
      // Yield two animation frames so the loading indicator paints smoothly before computation
      requestAnimationFrame(() => {
        setTimeout(() => {
          try {
            const compiled = compileRegexToMachine(cleaned, target);
            openMachineInNewTab(
              compiled,
              `Rendered ${target === 'eNFA' ? 'ε-NFA' : target} (${compiled.states.length} states, ${compiled.transitions.length} edges)`
            );
            playBuildSfx(sfxEnabled);
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to compile regular expression.');
          } finally {
            setIsCompiling(false);
          }
        }, 45);
      });
    },
    [openMachineInNewTab, sfxEnabled, showToast]
  );

  const handleCreateBlank = (type: MachineType = 'DFA') => {
    const count = machines.length + 1;
    const blank: AutomatonMachine = {
      id: `m_${Date.now()}`,
      name: `${type === 'eNFA' ? 'ε-NFA' : type} ${count}`,
      type,
      defaultInput: '0101',
      states: [
        {
          id: 'q0',
          label: 'q0',
          x: 360,
          y: 280,
          isInitial: true,
          isAccept: false,
          ...(type === 'Moore' ? { output: '0' } : {}),
        },
        {
          id: 'q1',
          label: 'q1',
          x: 560,
          y: 280,
          isInitial: false,
          isAccept: !isTransducerType(type),
          ...(type === 'Moore' ? { output: '1' } : {}),
        },
      ],
      transitions: [
        {
          id: 't1',
          from: 'q0',
          to: 'q1',
          symbols: ['0'],
          ...(type === 'PDA' ? { pop: 'ε', push: 'A' } : {}),
          ...(type === 'Mealy' ? { output: '1' } : {}),
          ...(type === 'TM' ? { tmRules: [{ read: '0', write: '1', move: 'R' }] } : {}),
        },
      ],
      ...(type === 'TM' ? { tapeCount: 1 as const, blankSymbol: '␣' } : {}),
    };
    setMachines((prev) => [blank, ...prev]);
    setActiveId(blank.id);
    setInputString(blank.defaultInput);
    setCurrentStepIdx(0);
    setIsPlaying(false);
    setOpenTabsMenu(false);
  };

  const handleCloseTab = (id: string) => {
    if (machines.length <= 1) {
      showToast('Keep at least one machine open.');
      return;
    }
    const remaining = machines.filter((m) => m.id !== id);
    setMachines(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
      setInputString(remaining[0].defaultInput ?? '');
      setCurrentStepIdx(0);
      setIsPlaying(false);
    }
  };

  const handleClearCanvas = () => {
    updateActiveMachine({
      ...activeMachine,
      states: [],
      transitions: [],
    });
    showToast('Canvas cleared. Double-click anywhere to add a state.');
  };

  const handleSaveJson = () => {
    const payload = JSON.stringify({ ...activeMachine, defaultInput: inputString }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMachine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.statecraft.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Saved "${activeMachine.name}" as JSON.`);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AutomatonMachine;
        if (!Array.isArray(parsed.states) || !Array.isArray(parsed.transitions)) {
          throw new Error('Invalid file format');
        }
        openMachineInNewTab(parsed, `Imported "${parsed.name || file.name}"`);
      } catch {
        showToast('Could not parse JSON machine file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const buildCleanExportSvgString = (): string | null => {
    if (!activeMachine || activeMachine.states.length === 0) return null;
    const xs = activeMachine.states.map((s) => s.x);
    const ys = activeMachine.states.map((s) => s.y);
    const pad = 110;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const width = Math.max(360, Math.max(...xs) + pad - minX);
    const height = Math.max(240, Math.max(...ys) + pad - minY);

    const svgEl = svgRef.current;
    if (!svgEl) return null;

    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);
    clone.setAttribute('width', `${Math.round(width)}`);
    clone.setAttribute('height', `${Math.round(height)}`);

    const innerG = clone.querySelector('g');
    if (innerG) innerG.removeAttribute('transform');

    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', `${minX}`);
    bgRect.setAttribute('y', `${minY}`);
    bgRect.setAttribute('width', `${width}`);
    bgRect.setAttribute('height', `${height}`);
    bgRect.setAttribute('fill', theme === 'dark' ? '#0B0F17' : '#FFFFFF');
    clone.insertBefore(bgRect, clone.firstChild);

    // Inline computed stroke/fill colors for standalone SVG/PNG rendering
    const origNodes = svgEl.querySelectorAll('path, circle, line, rect, text');
    const cloneNodes = clone.querySelectorAll('path, circle, line, rect, text');
    // Offset by 1 because we inserted bgRect
    origNodes.forEach((orig, idx) => {
      const target = cloneNodes[idx + 1];
      if (!target) return;
      const cs = window.getComputedStyle(orig);
      if (cs.stroke && cs.stroke !== 'none') target.setAttribute('stroke', cs.stroke);
      if (cs.fill) target.setAttribute('fill', cs.fill);
      if (orig.tagName === 'text') {
        target.setAttribute('font-family', 'JetBrains Mono, monospace');
        target.setAttribute('font-size', cs.fontSize || '12px');
      }
    });

    return new XMLSerializer().serializeToString(clone);
  };

  const handleExportSvg = () => {
    const svgStr = buildCleanExportSvgString();
    if (!svgStr) {
      showToast('Add at least one state before exporting.');
      return;
    }
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMachine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenExportMenu(false);
    showToast('Exported SVG diagram.');
  };

  const handleExportPng = () => {
    const svgStr = buildCleanExportSvgString();
    if (!svgStr) {
      showToast('Add at least one state before exporting.');
      return;
    }
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${activeMachine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
      showToast('Exported 2x PNG diagram.');
    };
    img.src = url;
    setOpenExportMenu(false);
  };

  const handleCopyLatex = async () => {
    setOpenExportMenu(false);
    try {
      const tex = exportMachineToLatexTikz(activeMachine);
      await navigator.clipboard.writeText(tex);
      playPopSfx(sfxEnabled);
      showToast('Copied LaTeX / TikZ diagram code to clipboard.');
    } catch {
      showToast('Could not copy LaTeX code.');
    }
  };

  const handleExportDot = () => {
    setOpenExportMenu(false);
    const dot = exportMachineToDot(activeMachine);
    const blob = new Blob([dot], { type: 'text/vnd.graphviz;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMachine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.dot`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Graphviz DOT file.');
  };

  const handleShareLink = async () => {
    try {
      const token = encodeSharedMachine(activeMachine, inputString);
      const shareUrl = `${window.location.origin}/simulator?s=${token}`;
      await navigator.clipboard.writeText(shareUrl);
      playPopSfx(sfxEnabled);
      showToast(`Compact share link copied (${shareUrl.length} chars).`);
    } catch {
      showToast('Could not copy link — try saving as JSON instead.');
    }
  };

  const startWalkthrough = useCallback(
    (kind: 'thompson' | 'subset' | 'minimize', customRegex?: string) => {
      setOpenConvertMenu(false);
      setIsPlaying(false);
      try {
        const session =
          kind === 'thompson'
            ? buildThompsonWalkthrough(customRegex ?? inlineRegex)
            : kind === 'subset'
            ? buildSubsetWalkthrough(activeMachine)
            : buildMinimizationWalkthrough(activeMachine);
        setWalkthrough(session);
        setWalkthroughIdx(0);
        setTableOpen(false);
        setTimeout(() => fitToView(session.frames[0]?.machine), 30);
        playBuildSfx(sfxEnabled);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not launch walkthrough.');
      }
    },
    [activeMachine, fitToView, inlineRegex, sfxEnabled, showToast]
  );

  const handleWalkthroughStepChange = useCallback(
    (nextIdx: number) => {
      if (!walkthrough) return;
      setWalkthroughIdx(nextIdx);
      setStepAnimKey((k) => k + 1);
      playStepSfx(nextIdx + 1, sfxEnabled);
      const frameMachine = walkthrough.frames[nextIdx]?.machine;
      if (frameMachine) {
        setTimeout(() => fitToView(frameMachine), 20);
      }
    },
    [fitToView, sfxEnabled, walkthrough]
  );

  const handleConvert = (
    action:
      | 'nfa-to-dfa'
      | 'enfa-to-nfa'
      | 'minimize'
      | 'complement'
      | 'reverse'
      | 'dfa-to-regex'
      | 'moore-to-mealy'
      | 'mealy-to-moore'
      | 'layout'
  ) => {
    setOpenConvertMenu(false);
    if (action === 'layout') {
      const laidOut = autoLayoutMachine(activeMachine);
      updateActiveMachine(laidOut);
      setTimeout(() => fitToView(laidOut), 20);
      showToast('Auto-arranged states cleanly.');
      return;
    }
    if (action === 'moore-to-mealy') {
      if (activeMachine.type !== 'Moore') {
        showToast('Switch to a Moore machine to convert to Mealy.');
        return;
      }
      const res = convertMooreToMealy(activeMachine);
      openMachineInNewTab(res, `Converted Moore → Mealy (${res.states.length} states).`);
      playBuildSfx(sfxEnabled);
      return;
    }
    if (action === 'mealy-to-moore') {
      if (activeMachine.type !== 'Mealy') {
        showToast('Switch to a Mealy machine to convert to Moore.');
        return;
      }
      const res = autoLayoutMachine(convertMealyToMoore(activeMachine));
      openMachineInNewTab(res, `Converted Mealy → Moore (${res.states.length} states).`);
      playBuildSfx(sfxEnabled);
      return;
    }
    if (activeMachine.type === 'PDA' || isTransducerType(activeMachine.type) || activeMachine.type === 'TM') {
      showToast('Finite automaton conversions apply to DFA, NFA, and ε-NFA.');
      return;
    }
    if (action === 'complement') {
      const res = complementDfa(activeMachine);
      openMachineInNewTab(res, `Computed Complement ¬(${activeMachine.name}) (${res.states.length} states).`);
      playBuildSfx(sfxEnabled);
      return;
    }
    if (action === 'reverse') {
      const res = reverseAutomaton(activeMachine);
      openMachineInNewTab(res, `Computed Reversal (${activeMachine.name})ᴿ (${res.states.length} states).`);
      playBuildSfx(sfxEnabled);
      return;
    }
    if (action === 'dfa-to-regex') {
      try {
        const { regex, isEmptyLanguage } = dfaToRegex(activeMachine);
        if (isEmptyLanguage) {
          showToast('Language is empty (∅) — no strings are accepted.');
          return;
        }
        setInlineRegex(regex);
        setRegexPanelOpen(true);
        navigator.clipboard?.writeText(regex).catch(() => undefined);
        playBuildSfx(sfxEnabled);
        showToast(`Extracted RegEx: ${regex.length > 42 ? `${regex.slice(0, 42)}…` : regex}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not extract regex.');
      }
      return;
    }
    setCompilingLabel(
      action === 'minimize'
        ? 'Minimizing DFA states…'
        : action === 'nfa-to-dfa'
        ? 'Running subset construction…'
        : 'Eliminating ε-transitions…'
    );
    setIsCompiling(true);
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          if (action === 'enfa-to-nfa') {
            const res = convertEnfaToNfa(activeMachine);
            openMachineInNewTab(res, `Eliminated ε-transitions → NFA (${res.states.length} states).`);
            playBuildSfx(sfxEnabled);
          } else if (action === 'nfa-to-dfa') {
            const res = convertNfaToDfa(activeMachine);
            openMachineInNewTab(res, `Converted to DFA (${res.states.length} states).`);
            playBuildSfx(sfxEnabled);
          } else if (action === 'minimize') {
            const res = minimizeDfa(activeMachine);
            openMachineInNewTab(res, `Minimized DFA to ${res.states.length} states.`);
            playBuildSfx(sfxEnabled);
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Conversion failed.');
        } finally {
          setIsCompiling(false);
        }
      }, 40);
    });
  };

  const commandItems: CommandItem[] = useMemo(
    () => [
      { id: 'add-state', group: 'Draw', label: 'Toggle Add State tool', shortcut: 'S', action: () => setTool('add-state') },
      { id: 'add-edge', group: 'Draw', label: 'Toggle Draw Transition tool', shortcut: 'E', action: () => setTool('add-edge') },
      { id: 'regex', group: 'Build', label: 'Compile Regular Expression to Automaton', action: () => setRegexModalOpen(true) },
      { id: 'examples', group: 'Build', label: 'Browse Worked Examples', action: () => setExamplesModalOpen(true) },
      { id: 'tests', group: 'Simulate', label: 'Open Batch Test Suite', action: () => setTestsModalOpen(true) },
      { id: 'table', group: 'Inspect', label: 'Toggle Formal Definition & δ Table', shortcut: 'T', action: () => setTableOpen((o) => !o) },
      { id: 'undo', group: 'Edit', label: 'Undo Last Canvas Edit', shortcut: '⌘Z', action: handleUndo },
      { id: 'redo', group: 'Edit', label: 'Redo Canvas Edit', shortcut: '⇧⌘Z', action: handleRedo },
      { id: 'nfa-dfa', group: 'Convert', label: 'Convert NFA / ε-NFA → DFA (Subset Construction)', action: () => handleConvert('nfa-to-dfa') },
      { id: 'enfa-nfa', group: 'Convert', label: 'Eliminate ε-transitions (ε-NFA → NFA)', action: () => handleConvert('enfa-to-nfa') },
      { id: 'min-dfa', group: 'Convert', label: 'Minimize DFA (Partition Refinement)', action: () => handleConvert('minimize') },
      { id: 'comp-dfa', group: 'Convert', label: 'Complement DFA (¬L)', action: () => handleConvert('complement') },
      { id: 'rev-fa', group: 'Convert', label: 'Reverse Automaton (Lᴿ)', action: () => handleConvert('reverse') },
      { id: 'dfa-regex', group: 'Convert', label: 'Extract Regular Expression (DFA → RegEx)', action: () => handleConvert('dfa-to-regex') },
      { id: 'lang-ops', group: 'Convert', label: 'Equivalence Checker & Language Ops (∪, ∩, \\)', action: () => setLangOpsModalOpen(true) },
      { id: 'wt-thompson', group: 'Walkthrough', label: "Step-by-Step: Thompson's Construction (Regex → ε-NFA)", action: () => startWalkthrough('thompson') },
      { id: 'wt-subset', group: 'Walkthrough', label: 'Step-by-Step: Subset Construction (NFA → DFA)', action: () => startWalkthrough('subset') },
      { id: 'wt-minimize', group: 'Walkthrough', label: 'Step-by-Step: DFA Minimization (Partitions)', action: () => startWalkthrough('minimize') },
      { id: 'cfg-open', group: 'Build', label: 'Open Context-Free Grammar (CFG) & Parse Trees', action: () => { setCfgSeed(null); setCfgOpen(true); } },
      { id: 'moore-mealy', group: 'Convert', label: 'Convert Moore → Mealy Transducer', action: () => handleConvert('moore-to-mealy') },
      { id: 'mealy-moore', group: 'Convert', label: 'Convert Mealy → Moore Transducer', action: () => handleConvert('mealy-to-moore') },
      { id: 'layout', group: 'Canvas', label: 'Auto-Layout States', action: () => handleConvert('layout') },
      { id: 'fit', group: 'Canvas', label: 'Fit Diagram to Screen', action: () => fitToView() },
      { id: 'export-png', group: 'Export', label: 'Export Diagram as PNG (2x)', action: handleExportPng },
      { id: 'export-svg', group: 'Export', label: 'Export Diagram as SVG', action: handleExportSvg },
      { id: 'export-latex', group: 'Export', label: 'Copy LaTeX / TikZ Code', action: handleCopyLatex },
      { id: 'export-dot', group: 'Export', label: 'Export Graphviz DOT', action: handleExportDot },
      { id: 'save-json', group: 'File', label: 'Save Machine as JSON', action: handleSaveJson },
      { id: 'share', group: 'File', label: 'Copy Shareable Link', action: handleShareLink },
      { id: 'new-dfa', group: 'Workspace', label: 'New Blank DFA Tab', action: () => handleCreateBlank('DFA') },
      { id: 'new-pda', group: 'Workspace', label: 'New Blank PDA Tab', action: () => handleCreateBlank('PDA') },
      { id: 'new-tm', group: 'Workspace', label: 'New Blank Turing Machine (TM) Tab', action: () => handleCreateBlank('TM') },
      { id: 'new-mealy', group: 'Workspace', label: 'New Blank Mealy Transducer Tab', action: () => handleCreateBlank('Mealy') },
      { id: 'new-moore', group: 'Workspace', label: 'New Blank Moore Transducer Tab', action: () => handleCreateBlank('Moore') },
      { id: 'theme', group: 'View', label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Canvas`, action: toggleTheme },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeMachine, theme]
  );

  const closeAllMenus = () => {
    setOpenTabsMenu(false);
    setOpenTypeMenu(false);
    setOpenConvertMenu(false);
    setOpenExportMenu(false);
    setOpenHelpPopover(false);
    setOpenWarningsPopover(false);
  };

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-blueprint-grid flex flex-col"
      onMouseDown={closeAllMenus}
    >
      {/* Hidden JSON file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportJson}
      />

      {/* TOP-LEFT FLOATING STACK: Logo Pill → Machine Bar Below → Regex Builder Below */}
      <div
        className="fixed top-3.5 left-3.5 z-30 flex flex-col items-start gap-2"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Row 1: Standalone Brand Logo Pill linking home */}
        <Link
          to="/"
          className="relative z-40 inline-flex items-center px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_6px_24px_rgba(15,23,42,0.06)] hover:opacity-85 transition-opacity"
          title="Back to Statecraft landing page"
          aria-label="Statecraft Home"
        >
          <BrandLogo height={24} />
        </Link>

        {/* Row 2: Machine Name, Type & Open Tabs Pill directly below the logo */}
        <div className="relative z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">

          {/* Editable machine name */}
          {editingTitle ? (
            <input
              type="text"
              value={activeMachine.name}
              onChange={(e) =>
                updateActiveMachine({ ...activeMachine, name: e.target.value.slice(0, 32) })
              }
              onBlur={() => setEditingTitle(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setEditingTitle(false);
              }}
              className="w-32 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              autoFocus
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="text-xs font-semibold text-slate-900 dark:text-white hover:text-teal-700 dark:hover:text-teal-300 max-w-[116px] truncate px-1"
              title="Click to rename machine"
            >
              {activeMachine.name}
            </button>
          )}

          {/* Machine Type Badge + Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenTypeMenu((o) => !o);
                setOpenTabsMenu(false);
              }}
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition-opacity hover:opacity-80 ${TYPE_BADGE[activeMachine.type].className}`}
              title="Change machine type"
            >
              {TYPE_BADGE[activeMachine.type].label}
            </button>

            {openTypeMenu && (
              <div className="absolute left-0 top-full mt-2 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 z-50">
                {(['DFA', 'NFA', 'eNFA', 'PDA', 'TM', 'Mealy', 'Moore'] as MachineType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      const patchedStates =
                        t === 'Moore'
                          ? activeMachine.states.map((s) => ({ ...s, output: s.output ?? '0' }))
                          : activeMachine.states;
                      const patchedTransitions =
                        t === 'Mealy'
                          ? activeMachine.transitions.map((e) => ({ ...e, output: e.output ?? '0' }))
                          : t === 'TM'
                          ? activeMachine.transitions.map((e) => ({
                              ...e,
                              tmRules: e.tmRules ?? [
                                {
                                  read: e.symbols[0] || '0',
                                  write: e.symbols[0] || '0',
                                  move: 'R' as const,
                                },
                              ],
                            }))
                          : activeMachine.transitions;
                      updateActiveMachine({
                        ...activeMachine,
                        type: t,
                        ...(t === 'TM'
                          ? { tapeCount: activeMachine.tapeCount ?? 1, blankSymbol: activeMachine.blankSymbol ?? '␣' }
                          : {}),
                        states: patchedStates,
                        transitions: patchedTransitions,
                      });
                      setOpenTypeMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 ${
                      activeMachine.type === t
                        ? 'font-semibold text-teal-700 dark:text-teal-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{t === 'eNFA' ? 'ε-NFA' : t === 'TM' ? 'Turing Machine (TM)' : t}</span>
                    {activeMachine.type === t && <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          {/* Workspace Tabs Dropdown (positioned relative to the machine pill so it never clips off-screen) */}
          <div>
            <button
              type="button"
              onClick={() => {
                setOpenTabsMenu((o) => !o);
                setOpenTypeMenu(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-1 whitespace-nowrap"
            >
              <span>{machines.length} open</span>
              <AppIcon icon={ArrowDown01Icon} size={13} />
            </button>

            {openTabsMenu && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-50">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Open Machines
                  </span>
                  <button
                    onClick={() => handleCreateBlank('DFA')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    <AppIcon icon={Add01Icon} size={12} />
                    New
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto py-1">
                  {machines.map((m) => (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer ${
                        m.id === activeMachine.id
                          ? 'bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                      onClick={() => {
                        setActiveId(m.id);
                        setInputString(m.defaultInput ?? '');
                        setCurrentStepIdx(0);
                        setIsPlaying(false);
                        setOpenTabsMenu(false);
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{m.name}</span>
                        <span className="font-mono text-[10px] opacity-60">
                          {m.type === 'eNFA' ? 'ε-NFA' : m.type}
                        </span>
                      </div>
                      {machines.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseTab(m.id);
                          }}
                          className="p-0.5 rounded text-slate-400 hover:text-rose-500"
                          title="Close tab"
                        >
                          <AppIcon icon={Cancel01Icon} size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          </div>

        {/* Row 3: Main Regex Builder Panel directly below upper-left machine pill (z-10 so menus above never clip) */}
        <div className="relative z-10 w-[282px] sm:w-[300px] xl:w-[324px] rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_8px_28px_rgba(15,23,42,0.07)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <AppIcon icon={CodeIcon} size={14} className="text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Regex Builder
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {(['DFA', 'NFA', 'eNFA'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInlineRegexTarget(t)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold whitespace-nowrap transition-colors ${
                      inlineRegexTarget === t
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t === 'eNFA' ? 'ε-NFA' : t}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setRegexPanelOpen((o) => !o)}
                  className="ml-1 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  title={regexPanelOpen ? 'Collapse regex bar' : 'Expand regex bar'}
                >
                  <AppIcon
                    icon={ArrowDown01Icon}
                    size={13}
                    className={`transition-transform ${regexPanelOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {regexPanelOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (inlineRegexValid.valid && !isCompiling) {
                    handleCompileRegexAsync(inlineRegex, inlineRegexTarget);
                  }
                }}
                className="p-2.5 space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={inlineRegex}
                    onChange={(e) => setInlineRegex(e.target.value)}
                    placeholder="(a+b)*aba"
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border font-mono text-xs bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                      inlineRegexValid.valid
                        ? 'border-slate-200 dark:border-slate-700 focus:ring-teal-500/35'
                        : 'border-rose-400 focus:ring-rose-500/30'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!inlineRegexValid.valid || isCompiling}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 disabled:opacity-45 text-white text-xs font-semibold transition-colors shrink-0"
                  >
                    {isCompiling ? (
                      <Loader shape="sphere" variant="plain" width={14} height={14} color="#ffffff" speed={1.5} />
                    ) : (
                      <AppIcon icon={SparklesIcon} size={13} />
                    )}
                    <span>Build</span>
                  </button>
                </div>
                {!inlineRegexValid.valid && inlineRegex.trim() !== '' && (
                  <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 px-0.5">
                    {inlineRegexValid.error}
                  </p>
                )}
                {inlineRegexValid.valid && inlineRegex.trim() !== '' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => startWalkthrough('thompson', inlineRegex)}
                      className="text-[10.5px] font-medium text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      Step-by-step Thompson walkthrough →
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>

      {/* DEAD-CENTER FLOATING PLAYBACK BAR (hidden while Walkthrough transport bar owns top-center) */}
      {!walkthrough && (
      <div
        className="fixed left-1/2 -translate-x-1/2 bottom-[74px] lg:bottom-auto lg:top-3.5 z-20 w-[calc(100vw-1.5rem)] lg:w-auto flex justify-center"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {activeMachine.type === 'TM' ? (
          <TuringTapeBar
            input={inputString}
            onInputChange={(val) => {
              setInputString(val);
              setCurrentStepIdx(0);
              setStepAnimKey(0);
              setIsPlaying(false);
            }}
            tapeCount={activeMachine.tapeCount ?? 1}
            onTapeCountChange={(count) => {
              const blank = activeMachine.blankSymbol ?? '␣';
              updateActiveMachine({
                ...activeMachine,
                tapeCount: count,
                transitions: activeMachine.transitions.map((e) => {
                  const base = e.tmRules ?? [{ read: e.symbols[0] || blank, write: e.symbols[0] || blank, move: 'R' as const }];
                  const resized = Array.from({ length: count }, (_, idx) =>
                    base[idx] ?? { read: blank, write: blank, move: 'S' as const }
                  );
                  return { ...e, tmRules: resized };
                }),
              });
              showToast(`Switched to ${count}-Tape Turing Machine.`);
            }}
            currentStepIndex={safeStepIdx}
            totalSteps={steps.length}
            activeStep={activeStep}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            onCycleSpeed={handleCycleSpeed}
            onTogglePlay={handleTogglePlay}
            onStepBack={handleStepBack}
            onStepForward={handleStepForward}
            onReset={handleResetSimulation}
          />
        ) : (
          <TapeBar
            machineType={activeMachine.type}
            input={inputString}
            onInputChange={(val) => {
              setInputString(val);
              setCurrentStepIdx(0);
              setStepAnimKey(0);
              setIsPlaying(false);
            }}
            currentStepIndex={safeStepIdx}
            totalSteps={steps.length}
            activeStep={activeStep}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            onCycleSpeed={handleCycleSpeed}
            onTogglePlay={handleTogglePlay}
            onStepBack={handleStepBack}
            onStepForward={handleStepForward}
            onReset={handleResetSimulation}
            onQuickCompileRegex={(pat, target) => {
              setInlineRegex(pat);
              setInlineRegexTarget(target);
              handleCompileRegexAsync(pat, target);
            }}
          />
        )}
      </div>
      )}

      {/* ANIMATED CONVERSION WALKTHROUGH OVERLAY */}
      {walkthrough && (
        <WalkthroughOverlay
          session={walkthrough}
          frameIndex={walkthroughIdx}
          onFrameChange={handleWalkthroughStepChange}
          onFinishOpenMachine={() => {
            openMachineInNewTab(
              walkthrough.finalMachine,
              `Opened ${walkthrough.title} result (${walkthrough.finalMachine.states.length} states).`
            );
            setWalkthrough(null);
            playAcceptSfx(sfxEnabled);
          }}
          onExit={() => setWalkthrough(null)}
        />
      )}

      {/* TOP-RIGHT UTILITY CONTROLS */}
      <div
        className="fixed top-3.5 right-3.5 z-30 flex items-center gap-1.5"
        onMouseDown={(e) => e.stopPropagation()}
      >
          {warnings.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenWarningsPopover((o) => !o)}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-medium shadow-sm"
                title="Machine validation notices"
              >
                <AppIcon icon={Alert02Icon} size={15} />
                <span className="hidden sm:inline">{warnings.length}</span>
              </button>
              {openWarningsPopover && (
                <div className="absolute right-0 top-full mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-3 z-40">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">
                    Validation Notices
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-500 mt-0.5">•</span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Undo / Redo History Controls */}
          <div className="hidden md:flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-[0_6px_24px_rgba(15,23,42,0.06)] p-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <AppIcon icon={Undo02Icon} size={15} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
            >
              <AppIcon icon={Redo02Icon} size={15} />
            </button>
          </div>

          {/* Zoom Controls (shown >= xl so centered TapeBar always has full breathing room) */}
          <div className="hidden xl:flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-[0_6px_24px_rgba(15,23,42,0.06)] p-1">
            <button
              onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.12).toFixed(2))))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom out"
            >
              <AppIcon icon={ZoomOutAreaIcon} size={15} />
            </button>
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 px-1.5 min-w-[42px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.12).toFixed(2))))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom in"
            >
              <AppIcon icon={ZoomInAreaIcon} size={15} />
            </button>
            <button
              onClick={() => fitToView()}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Fit to screen"
            >
              <AppIcon icon={Maximize02Icon} size={15} />
            </button>
          </div>

          {/* Sound Effects Toggle */}
          <button
            type="button"
            onClick={handleToggleSfx}
            className={`p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border shadow-[0_6px_24px_rgba(15,23,42,0.06)] transition-colors ${
              sfxEnabled
                ? 'border-teal-200 dark:border-teal-800/80 text-teal-700 dark:text-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/40'
                : 'border-slate-200/90 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
            title={sfxEnabled ? 'Sound effects: On (click to mute)' : 'Sound effects: Off (click to enable)'}
            aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            <AppIcon icon={sfxEnabled ? VolumeHighIcon : VolumeOffIcon} size={16} />
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-[0_6px_24px_rgba(15,23,42,0.06)] transition-colors"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            <AppIcon icon={theme === 'dark' ? Sun03Icon : Moon02Icon} size={16} />
          </button>

          {/* Shortcuts Helper */}
          <div className="relative">
            <button
              onClick={() => setOpenHelpPopover((o) => !o)}
              className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-[0_6px_24px_rgba(15,23,42,0.06)] transition-colors"
              title="Canvas controls & shortcuts"
            >
              <AppIcon icon={HelpCircleIcon} size={16} />
            </button>
            {openHelpPopover && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-3.5 text-xs z-40">
                <div className="font-semibold text-slate-900 dark:text-white mb-2">
                  Canvas Controls
                </div>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Add state</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">Double-click / S</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Draw transition</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">Shift + Drag / E</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Play / Pause</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">Space</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Step forward / back</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">→ / ←</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Reset tape</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">R</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delete selected</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">Del</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Command palette</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">⌘K / Ctrl+K</span>
                  </div>
                </div>
              </div>
            )}
          </div>
      </div>

      {/* COMPILING / RENDERING WEBGL SHADER LOADING OVERLAY */}
      {isCompiling && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/20 dark:bg-slate-950/50 backdrop-blur-[2px]">
          <div className="flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <Loader
              shape="swirl"
              variant="dither"
              size="sm"
              color={theme === 'dark' ? '#2DD4BF' : '#0F766E'}
              speed={1.35}
              className="shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                {compilingLabel}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Building states, transitions, and graph layout
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN FULL-VIEWPORT CANVAS */}
      <div ref={canvasWrapperRef} className="flex-1 w-full h-full">
        {(() => {
          const wtFrame = walkthrough?.frames[Math.min(walkthroughIdx, walkthrough.frames.length - 1)] ?? null;
          const displayMachine = wtFrame ? wtFrame.machine : activeMachine;
          const displayStep = wtFrame
            ? {
                stepIndex: wtFrame.stepIndex + 1,
                symbolRead: null,
                consumedSymbol: wtFrame.subsetTable?.activeSymbol || 'ε',
                activeStateIds: wtFrame.highlightStateIds,
                activeTransitionIds: wtFrame.highlightEdgeIds,
                status: 'running' as const,
                message: wtFrame.title,
              }
            : activeStep;
          return (
            <AutomataCanvas
              machine={displayMachine}
              onChange={wtFrame ? undefined : updateActiveMachine}
              readonly={Boolean(wtFrame)}
              activeStep={displayStep}
              stepAnimKey={stepAnimKey}
              animDurationMs={animDurationMs}
              animDirection={animDirection}
              stateGroupMap={wtFrame?.partitions?.stateGroupMap}
              onElementCreated={() => playPopSfx(sfxEnabled)}
              tool={tool}
              onToolReset={() => setTool('select')}
              zoom={zoom}
              pan={pan}
              onZoomChange={setZoom}
              onPanChange={setPan}
              svgRef={svgRef}
            />
          );
        })()}
      </div>

      {/* FORMAL DEFINITION & TRANSITION TABLE DRAWER */}
      <TransitionTableDrawer
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        machine={activeMachine}
        activeStep={activeStep}
      />

      {/* LIVE ACTIVE TRANSITION FORMULA PILL (Bottom-Left) */}
      {activeStep && safeStepIdx > 0 && (() => {
        const activeLabels = activeStep.activeStateIds
          .map((id) => activeMachine.states.find((s) => s.id === id)?.label ?? id)
          .join(', ');
        const sym = activeStep.consumedSymbol || 'ε';
        const formula =
          activeStep.note?.trim() ||
          `Read "${sym}" → ${activeLabels ? `{${activeLabels}}` : '∅'}`;
        return (
          <div className="hidden lg:flex fixed bottom-4 left-4 z-20 items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_6px_20px_rgba(15,23,42,0.06)] font-mono text-[11px]">
            <span
              className={`w-2 h-2 rounded-full ${
                activeStep.status === 'accepted'
                  ? 'bg-emerald-500'
                  : activeStep.status === 'rejected'
                  ? 'bg-rose-500'
                  : 'bg-teal-500 animate-pulse'
              }`}
            />
            <span className="text-slate-500 dark:text-slate-400">Step {safeStepIdx}:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{formula}</span>
          </div>
        );
      })()}

      {/* PDA LIVE STACK PANEL */}
      {activeMachine.type === 'PDA' && (
        <div
          className="fixed right-4 top-24 z-20 w-40 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-lg p-3"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              PDA Stack
            </span>
            <AppIcon icon={Layers01Icon} size={13} className="text-rose-500" />
          </div>
          <div className="flex flex-col-reverse gap-1 min-h-[110px] p-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
            {(activeStep?.stack ?? ['$']).map((sym, i, arr) => (
              <div
                key={`${i}-${sym}`}
                className={`py-1 px-2 rounded text-center font-mono text-xs font-semibold border ${
                  i === arr.length - 1
                    ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {sym}
              </div>
            ))}
          </div>
          <div className="mt-1.5 text-[10px] text-center font-mono text-slate-400">
            TOP ↑ · BOTTOM $
          </div>
        </div>
      )}

      {/* EMPTY CANVAS HINT */}
      {activeMachine.states.length === 0 && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
          <div className="text-center px-6 py-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Canvas is empty
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Double-click anywhere to place a state, or load an example from the dock below.
            </p>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM DOCK */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1.5rem)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Convert Dropdown (placed outside overflow-x-auto track so it never clips!) */}
        {openConvertMenu && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 text-xs z-50">
            {activeMachine.type === 'TM' ? (
              <div className="px-3.5 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                Use <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">1T / 2T / 3T</span> in the top tape bar to switch Turing Machine tapes.
              </div>
            ) : activeMachine.type === 'PDA' ? (
              <button
                onClick={() => {
                  setOpenConvertMenu(false);
                  const cfg = convertPdaToCfg(activeMachine);
                  setCfgSeed({ source: formatCfgGrammar(cfg), input: inputString });
                  setCfgOpen(true);
                  playBuildSfx(sfxEnabled);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-teal-700 dark:text-teal-300"
              >
                <div className="font-semibold">PDA → CFG</div>
                <div className="text-[10px] text-slate-400">Extract Context-Free Grammar</div>
              </button>
            ) : isTransducerType(activeMachine.type) ? (
              <>
                {activeMachine.type === 'Moore' ? (
                  <button
                    onClick={() => handleConvert('moore-to-mealy')}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <div className="font-medium">Moore → Mealy</div>
                    <div className="text-[10px] text-slate-400">Move state outputs onto edges</div>
                  </button>
                ) : (
                  <button
                    onClick={() => handleConvert('mealy-to-moore')}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <div className="font-medium">Mealy → Moore</div>
                    <div className="text-[10px] text-slate-400">Split states by incoming output</div>
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 pr-2">
                  <button
                    onClick={() => handleConvert('nfa-to-dfa')}
                    className="flex-1 text-left px-3.5 py-2 text-slate-700 dark:text-slate-200"
                  >
                    <div className="font-medium">NFA / ε-NFA → DFA</div>
                    <div className="text-[10px] text-slate-400">Subset construction</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => startWalkthrough('subset')}
                    className="px-2 py-1 rounded-md bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-mono text-[10px] font-semibold hover:bg-teal-100 dark:hover:bg-teal-900"
                    title="Watch step-by-step subset table walkthrough"
                  >
                    Step
                  </button>
                </div>
                <button
                  onClick={() => handleConvert('enfa-to-nfa')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <div className="font-medium">ε-NFA → NFA</div>
                  <div className="text-[10px] text-slate-400">Eliminate epsilon transitions</div>
                </button>
                <div className="flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 pr-2">
                  <button
                    onClick={() => handleConvert('minimize')}
                    className="flex-1 text-left px-3.5 py-2 text-slate-700 dark:text-slate-200"
                  >
                    <div className="font-medium">Minimize DFA</div>
                    <div className="text-[10px] text-slate-400">Merge equivalent states</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => startWalkthrough('minimize')}
                    className="px-2 py-1 rounded-md bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-mono text-[10px] font-semibold hover:bg-teal-100 dark:hover:bg-teal-900"
                    title="Watch step-by-step partition refinement walkthrough"
                  >
                    Step
                  </button>
                </div>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  onClick={() => handleConvert('complement')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <div className="font-medium">Complement (¬L)</div>
                  <div className="text-[10px] text-slate-400">Totalize &amp; flip accept states</div>
                </button>
                <button
                  onClick={() => handleConvert('dfa-to-regex')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <div className="font-medium">Extract RegEx (GNFA)</div>
                  <div className="text-[10px] text-slate-400">State elimination to regex</div>
                </button>
                <button
                  onClick={() => {
                    setOpenConvertMenu(false);
                    setLangOpsModalOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-teal-50/70 dark:hover:bg-teal-950/50 text-teal-700 dark:text-teal-300"
                >
                  <div className="font-semibold">Equivalence &amp; Algebra…</div>
                  <div className="text-[10px] text-teal-600/80 dark:text-teal-400/80">L(A) ≟ L(B), ∪, ∩, \, Reverse</div>
                </button>
              </>
            )}
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <button
              onClick={() => handleConvert('layout')}
              className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-teal-700 dark:text-teal-300 font-medium"
            >
              Auto-Layout Diagram
            </button>
          </div>
        )}

        {/* Export Dropdown (placed outside overflow-x-auto track so it never clips!) */}
        {openExportMenu && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 text-xs z-50">
            <button
              onClick={handleExportPng}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
            >
              <AppIcon icon={Download04Icon} size={14} />
              Export PNG (2×)
            </button>
            <button
              onClick={handleExportSvg}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
            >
              <AppIcon icon={CodeIcon} size={14} />
              Export SVG
            </button>
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <button
              onClick={handleCopyLatex}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-teal-700 dark:text-teal-300 font-medium"
            >
              <AppIcon icon={Copy01Icon} size={14} />
              Copy LaTeX / TikZ
            </button>
            <button
              onClick={handleExportDot}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
            >
              <AppIcon icon={CodeIcon} size={14} />
              Export Graphviz DOT
            </button>
          </div>
        )}

        <div className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_12px_36px_rgba(15,23,42,0.10)] overflow-x-auto [scrollbar-width:none]">
          <DockButton
            icon={Add01Icon}
            label="State"
            active={tool === 'add-state'}
            onClick={() => setTool((t) => (t === 'add-state' ? 'select' : 'add-state'))}
          />
          <DockButton
            icon={FlowConnectionIcon}
            label="Edge"
            active={tool === 'add-edge'}
            onClick={() => setTool((t) => (t === 'add-edge' ? 'select' : 'add-edge'))}
          />
          <DockButton
            icon={CodeIcon}
            label="Regex"
            onClick={() => setRegexModalOpen(true)}
          />
          <DockButton
            icon={Layers01Icon}
            label="CFG"
            active={cfgOpen}
            onClick={() => {
              setCfgSeed(null);
              setCfgOpen(true);
            }}
          />
          <DockButton
            icon={BookOpen01Icon}
            label="Examples"
            onClick={() => setExamplesModalOpen(true)}
          />
          <DockButton
            icon={CheckListIcon}
            label="Tests"
            onClick={() => setTestsModalOpen(true)}
          />
          <DockButton
            icon={GridTableIcon}
            label="Table"
            active={tableOpen}
            onClick={() => setTableOpen((o) => !o)}
          />
          <DockButton
            icon={ArrowDataTransferHorizontalIcon}
            label="Convert"
            active={openConvertMenu}
            onClick={() => {
              setOpenConvertMenu((o) => !o);
              setOpenExportMenu(false);
            }}
          />
          <DockButton
            icon={FolderOpenIcon}
            label="Open"
            onClick={() => fileInputRef.current?.click()}
          />
          <DockButton
            icon={FloppyDiskIcon}
            label="Save"
            onClick={handleSaveJson}
          />
          <DockButton
            icon={ImageDownload02Icon}
            label="Export"
            active={openExportMenu}
            onClick={() => {
              setOpenExportMenu((o) => !o);
              setOpenConvertMenu(false);
            }}
          />

          <DockButton icon={Share08Icon} label="Share" onClick={handleShareLink} />
          <DockButton icon={Delete02Icon} label="Clear" onClick={handleClearCanvas} danger />

          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800 mx-1 shrink-0" />

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium whitespace-nowrap transition-colors shrink-0"
          >
            <AppIcon icon={CommandIcon} size={13} />
            <span className="font-mono text-[11px] font-semibold">K</span>
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">everything else</span>
          </button>
        </div>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-xl">
          {toast}
        </div>
      )}

      {/* BOTTOM-RIGHT BUY ME A COFFEE & GITHUB STAR FLOATING PILL */}
      <div
        className="hidden xl:flex fixed bottom-4 right-4 z-20"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <StoreBadges variant="floating" compactOnXl />
      </div>

      {/* MODALS */}
      <RegexCompilerModal
        open={regexModalOpen}
        onClose={() => setRegexModalOpen(false)}
        onCompile={(pattern, target) => {
          setInlineRegex(pattern);
          setInlineRegexTarget(target);
          handleCompileRegexAsync(pattern, target);
        }}
      />

      <ExamplesModal
        open={examplesModalOpen}
        onClose={() => setExamplesModalOpen(false)}
        onSelect={(ex) => openMachineInNewTab(ex, `Loaded "${ex.name}"`)}
      />

      <BatchTestsModal
        open={testsModalOpen}
        onClose={() => setTestsModalOpen(false)}
        machine={activeMachine}
        onTraceInput={(str) => {
          setInputString(str);
          setCurrentStepIdx(0);
          setIsPlaying(true);
        }}
      />

      <LanguageOpsModal
        open={langOpsModalOpen}
        onClose={() => setLangOpsModalOpen(false)}
        activeMachine={activeMachine}
        workspaceMachines={machines}
        onOpenMachine={(m, msg) => {
          openMachineInNewTab(m, msg);
          playBuildSfx(sfxEnabled);
        }}
        onTraceCounterexample={(str) => {
          setInputString(str);
          setCurrentStepIdx(0);
          setIsPlaying(true);
        }}
        onNotify={showToast}
      />

      <CommandPaletteModal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        commands={commandItems}
      />

      {/* CONTEXT-FREE GRAMMAR (CFG), CNF, CYK/EARLEY & D3-HIERARCHY PARSE TREE WORKBENCH */}
      {cfgOpen && (
        <CfgStudioView
          initialSource={cfgSeed?.source}
          initialInput={cfgSeed?.input}
          onConvertToPda={(pda) => {
            setCfgOpen(false);
            openMachineInNewTab(pda, `Converted CFG → PDA (${pda.transitions.length} rules).`);
            playBuildSfx(sfxEnabled);
          }}
          onClose={() => setCfgOpen(false)}
        />
      )}
    </div>
  );
}

interface DockButtonProps {
  icon: Parameters<typeof AppIcon>[0]['icon'];
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
}

const DockButton: React.FC<DockButtonProps> = ({ icon, label, onClick, active, danger }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl min-w-[50px] transition-all shrink-0 ${
      active
        ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 ring-1 ring-teal-200 dark:ring-teal-800'
        : danger
        ? 'text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
    }`}
  >
    <AppIcon icon={icon} size={16} />
    <span className="text-[10px] font-medium leading-tight">{label}</span>
  </button>
);
