# Contributing to Statecraft

Thank you for helping make **Statecraft** (`https://automatastudio.me`) the best open-source Automata Theory studio for students, educators, and engineers!

## Quick Start

```bash
git clone https://github.com/rcconstante/Automata-Tailwind.git
cd Automata-Tailwind
npm install
npm run dev
```

## Architecture Overview

- `src/engine/` — Pure TypeScript, zero-DOM formal-language engines (`automataEngine`, `regexEngine`, `transducerEngine`, `turingEngine`, `languageOpsEngine`, `walkthroughEngine`, `cfgEngine`).
- `src/engine/__tests__/` — Vitest unit & property-based verification suites.
- `src/components/studio/` — Interactive blueprint SVG canvas, tape/stack/output/TM playback bars, walkthrough overlays, CFG parse tree canvas, and modals.
- `src/lib/` — Compact `lz-string` share URL codec, LaTeX/TikZ & Graphviz DOT exporters, Web Audio SFX, and SEO utilities.

## Submitting a Pull Request

1. Fork the repository and create a descriptive branch (`feat/...` or `fix/...`).
2. Keep engine logic pure TypeScript inside `src/engine/` and add Vitest tests under `src/engine/__tests__/`.
3. Verify all checks pass before opening your PR:
   ```bash
   npm test
   npx tsc --noEmit
   npm run build
   ```
4. Open a Pull Request describing the motivation, algorithm/UX details, and screenshots if visual changes were made.

## License

By contributing to Statecraft, you agree that your contributions will be licensed under the [MIT License](LICENSE).
