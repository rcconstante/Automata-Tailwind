<p align="center">
  <img src="public/logo.png" alt="Statecraft Logo" width="88" />
</p>

<h1 align="center">Statecraft</h1>

<p align="center">
  <strong>Craft formal machines. Trace every state.</strong><br />
  An interactive, local-first visual studio for designing, converting, compiling, and stepping through finite automata and pushdown automata.
</p>

<p align="center">
  <a href="https://automatastudio.me">
    <img src="https://img.shields.io/badge/Live-automatastudio.me-0f766e?style=flat-square" alt="Live Demo" />
  </a>
  <a href="https://github.com/rcconstante/Automata-Tailwind/stargazers">
    <img src="https://img.shields.io/github/stars/rcconstante/Automata-Tailwind?style=flat-square&color=0f766e&label=GitHub%20Stars" alt="GitHub Stars" />
  </a>
  <a href="https://buymeacoffee.com/rcconstante?l=en">
    <img src="https://img.shields.io/badge/Buy_Me_a_Coffee-Support-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=0f172a" alt="Buy Me a Coffee" />
  </a>
  <img src="https://img.shields.io/badge/React-18-0f766e?style=flat-square" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-0f766e?style=flat-square" alt="TypeScript" />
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

### Open Source & Free Web Studio (`automatastudio.me`)
All features are 100% free and open source on the web (Pro & mobile companion coming soon). Support development via [Buy Me a Coffee](https://buymeacoffee.com/rcconstante?l=en).

![Statecraft Landing & Pricing](docs/screenshot-landing.png)

### Pushdown Automaton (PDA) with Live Stack Tracing
Automatic stack frame visualization tracking pushes, pops, and the bottom sentinel (`$`) symbol by symbol.

![Statecraft PDA Mode](docs/screenshot-pda.png)

### Turing Machine (Single-Tape & Multi-Tape)
Unbounded sparse 1–3 tape simulation with live sliding read/write heads (`L`/`R`/`S`), blank symbol (`␣`), wildcard (`*`), exact cycle detection, and step-limit halting guards.

![Statecraft 2-Tape Turing Machine](docs/screenshot-tm-2tape.png)

### Mealy & Moore Finite-State Transducers
Live output ribbon synchronized symbol-by-symbol with both Mealy (edge outputs) and Moore (state outputs) machines, plus one-click Mealy ↔ Moore equivalence conversion.

![Statecraft Mealy Machine](docs/screenshot-mealy.png)

### Formal Language Operations & Equivalence Checker
Product construction (**Union**, **Intersection**, **Difference**, **Symmetric Difference**), **Complement**, **Reverse**, **Equivalence checking with shortest counterexample** (one-click Trace on Tape), emptiness/universality/finiteness checks, and **DFA → RegEx** via GNFA state elimination.

![Statecraft Language Equivalence](docs/screenshot-equivalence.png)

### Step-by-Step Animated Conversion Walkthroughs
Interactive stepping through **Thompson's Construction** (highlighted RegEx AST spans), **Subset Construction** (live subset table rows), and **DFA Minimization** (color-coded partition refinement splits).

![Statecraft Conversion Walkthrough](docs/screenshot-walkthrough.png)

### Context-Free Grammars (CFG), CNF, CYK / Earley & Parse Trees
Live grammar editor, 5-stage **Chomsky Normal Form (CNF)** conversion, interactive **CYK triangular DP table**, **Earley** parser with ambiguity detection (`Tree 1/2`), `d3-hierarchy` tidy SVG parse trees with derivation playback, and **CFG ↔ PDA** equivalence.

![Statecraft CFG & Parse Trees](docs/screenshot-cfg.png)

---

## Core Features

- **Direct Blueprint Canvas Authoring**
  - Double-click anywhere (or press `S`) to place states; drag smoothly with snap-to-grid alignment, pan, zoom, and fit-to-screen.
  - Shift-drag between states (or toggle `Edge` / `E`) to draw directed curved transitions and clean parallel self-loops.
  - Contextual inspectors open directly beside the selected state or transition—no permanent sidebars obscuring your graph.
- **Complete Automata & Formal Language Suite**
  - **DFA / NFA / ε-NFA**: Deterministic stepping, parallel active state sets & ε-closure, glowing comet transitions, and Web Audio foley SFX toggle.
  - **Pushdown Automata (PDA)**: Bounded configuration search with live stack frame panel.
  - **Mealy & Moore Transducers**: Edge vs. state output alphabets, live Output Ribbon, and bidirectional **Mealy ↔ Moore** conversion.
  - **Turing Machines (1–3 Tapes)**: Read/write/move (`L/R/S`) tapes with blank (`␣`) & wildcard (`*`), exact configuration cycle detection, and infinite-loop step guards.
  - **Context-Free Grammars (CFG)**: Grammar editor, 5-stage CNF converter, clickable CYK DP table, Earley parser with ambiguity switcher, `d3-hierarchy` tidy SVG parse trees, and **CFG ↔ PDA** conversion.
- **Pure TypeScript Regex Compiler & Step-by-Step Walkthroughs**
  - Compiles regular expressions (`+`/`|`, concatenation, `*`, `?`, `( )`, `ε`) into editable **ε-NFA**, **NFA**, or **Minimized DFA**.
  - Interactive **Step-by-Step Walkthroughs** for **Thompson's Construction**, **Subset Construction**, and **DFA Minimization** (partition refinement).
- **Formal Language Operations & Batch Testing**
  - **Equivalence Checker** with shortest counterexample string, **Emptiness / Universality / Finiteness**, **Complement**, **Reverse**, **Union / Intersection / Difference / SymDiff**, and **GNFA State Elimination (DFA → RegEx)**.
  - Built-in **Batch Test Suite** to evaluate multiple strings simultaneously and one-click trace any test case on the tape.
- **Local-First Workspace, Exports & Sharing**
  - Multi-tab workspace persisted automatically in `localStorage`, with full **Undo / Redo** (`⌘Z` / `⇧⌘Z`) history and a live **Formal Definition & `δ` Transition Table** drawer (`T`).
  - Export diagrams as **2× PNG**, **SVG**, **LaTeX / TikZ**, **Graphviz DOT**, or **JSON**, import saved JSON machines, or copy a compact `lz-string` `v2` share URL.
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

## Star History

<a href="https://star-history.com/#rcconstante/Automata-Tailwind&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=rcconstante/Automata-Tailwind&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=rcconstante/Automata-Tailwind&type=Date" />
    <img alt="Statecraft GitHub Star History" src="https://api.star-history.com/svg?repos=rcconstante/Automata-Tailwind&type=Date" />
  </picture>
</a>

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
