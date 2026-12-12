<p align="center">
  <img src="public/logo.png" alt="Statecraft Logo" width="88" />
</p>

<h1 align="center">Statecraft</h1>

<p align="center">
  <strong>Craft formal machines. Trace every state.</strong><br />
  An interactive, local-first visual studio for designing, converting, compiling, and stepping through finite automata and pushdown automata.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-0f766e?style=flat-square" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-0f766e?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-0f766e?style=flat-square" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Icons-Hugeicons-0f766e?style=flat-square" alt="Hugeicons" />
  <img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="MIT License" />
</p>

---

## Promotional Film & Screenshots

### Official Product Promo (60 s · 1080p · Kokoro TTS · 30-Bar 120 BPM Score · Foley SFX)
Code-rendered in `promo/` using the Lemo-Opuscar pipeline (Three.js + bespoke 3D state pucks + DOM kinetic typography + pixel-locked animated cursor & glowing comet choreography + offline Kokoro `af_heart` narration + −14.0 LUFS loudness mastering) and embedded as a fast-loading autoplaying `<video>` right on the landing page (`public/videos/statecraft-promo.mp4`, 8.75 MB, `+faststart`, WebVTT captions).

![Statecraft Promotional Film Poster](public/videos/statecraft-promo-poster.jpg)

### Interactive Automata Studio
Full-viewport blueprint canvas with floating tape execution controls, contextual state/edge inspectors, and a spatial bottom dock.

![Statecraft Automata Studio](docs/screenshot-studio.png)

### Landing Page & Interactive Regex Workbench
Centered monument hero with an embedded live Regex-to-Automaton workbench (DFA / NFA / ε-NFA) and instant tape tracing.

![Statecraft Landing Page](docs/screenshot-landing.png)

### Large 25-State Minimized DFA from Regular Expression
Compiles complex textbook regular expressions like `(aa+bb)(a+b)*(aba+bab+bbb+aaa)(ab+ba)*(bb+aa)(a+b)*(a*ba*ba*)(bab+bba+bbb+aba)(a+b)*` in milliseconds with clean layered layout and auto-discovered accepted inputs.

![Statecraft 25-State Regex DFA](docs/screenshot-regex-25.png)

### Pricing — Free Web + $10 USD Pro (Apple App Store IAP)
Free web studio with account creation and one-time $10 USD Pro upgrades via Apple In-App Purchase.

![Statecraft Pricing](docs/screenshot-pricing.png)

### Pushdown Automaton (PDA) with Live Stack Tracing
Automatic stack frame visualization tracking pushes, pops, and the bottom sentinel (`$`) symbol by symbol.

![Statecraft PDA Mode](docs/screenshot-pda.png)

---

## Core Features

- **Direct Blueprint Canvas Authoring**
  - Double-click anywhere (or press `S`) to place states; drag smoothly with snap-to-grid alignment, pan, zoom, and fit-to-screen.
  - Shift-drag between states (or toggle `Edge` / `E`) to draw directed curved transitions and clean self-loops.
  - Contextual inspectors open directly beside the selected state or transition—no permanent sidebars obscuring your graph.
- **Live Symbol-by-Symbol Tape Execution**
  - Interactive dark tape control bar with editable symbol cells, Play/Pause (`Space`), Step Forward (`→`), Step Back (`←`), and Reset (`R`).
  - Supports deterministic stepping (**DFA**), parallel active state sets & ε-closure (**NFA / ε-NFA**), and bounded configuration search with a live stack panel (**PDA**).
- **Pure TypeScript Regex-to-Automaton Compiler**
  - Compiles regular expressions (supporting `+`/`|`, concatenation, `*`, `?`, `( )`, and `ε`/`$`) via Thompson's construction into an editable **ε-NFA**, **NFA**, or **Minimized DFA** with automatic layered graph layout.
- **Formal Conversions & Batch Testing**
  - One-click **ε-NFA → NFA**, **NFA → DFA** (subset construction), **DFA Minimization** (partition refinement), and **Auto-Layout**.
  - Built-in **Batch Test Suite** to evaluate multiple strings simultaneously and one-click trace any test case on the tape.
- **Local-First Workspace, Exports & Sharing**
  - Multi-tab workspace persisted automatically in `localStorage`, with full **Undo / Redo** (`⌘Z` / `⇧⌘Z`) history and a live **Formal Definition & `δ` Transition Table** drawer (`T`).
  - Export diagrams as **2× PNG**, **SVG**, **LaTeX / TikZ**, **Graphviz DOT**, or **JSON**, import saved JSON machines, or copy a compact `lz-string` share URL.
  - WebGL shader `<Loader />` strictly inside Studio compilation/conversion states (zero loading spinners on static pages).
  - Command Palette (`⌘K` / `Ctrl+K`) for instant keyboard access to every action.
- **Study Modules, Articles & Legal Pages**
  - Built-in learning modules (`/learn`), visual field notes (`/articles`), Terms of Service (`/terms`), and Privacy Policy (`/privacy`).

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Double-click` or `S` | Place a new state |
| `Shift + Drag` or `E` | Draw a transition edge |
| `Space` | Play / Pause simulation |
| `→` / `←` | Step forward / backward |
| `R` | Reset tape to step 0 |
| `Delete` / `Backspace` | Delete selected state or transition |
| `⌘K` / `Ctrl+K` | Open Command Palette |

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Local Development

```bash
git clone https://github.com/rcconstante/Automata-Tailwind.git
cd Automata-Tailwind
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## Project Structure

```text
├── docs/                     # README screenshots
├── public/                   # Brand logo, SVG favicon, Netlify redirects
└── src/
    ├── components/
    │   ├── studio/           # AutomataCanvas, TapeBar, StudioModals, edge geometry
    │   ├── AppIcon.tsx       # Hugeicons wrapper
    │   ├── BrandLogo.tsx     # Statecraft vector brand mark
    │   ├── Header.tsx        # Top navigation bar
    │   └── Footer.tsx        # Minimalist footer with legal links
    ├── engine/
    │   ├── types.ts          # Core automaton & simulation types
    │   ├── automataEngine.ts # DFA/NFA/eNFA/PDA simulation, conversions, minimization, auto-layout
    │   ├── regexEngine.ts    # Recursive-descent regex parser & Thompson compiler
    │   └── examples.ts       # Curated worked examples
    └── pages/
        ├── Home.tsx          # Landing page with live interactive hero sandbox
        ├── Simulator.tsx     # Full-viewport Automata Studio
        ├── Learn.tsx         # Study curriculum modules
        ├── Articles.tsx      # Articles index
        ├── Article.tsx       # Article reader
        ├── Terms.tsx         # Terms of Service
        └── Privacy.tsx       # Privacy Policy
```

---

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** for styling & responsive dark/light themes
- **Hugeicons** (`@hugeicons/react` & `@hugeicons/core-free-icons`) for iconography
- **Pure TypeScript Automata & Regex Engine** (zero external Graphviz/CDN runtime dependencies)

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
