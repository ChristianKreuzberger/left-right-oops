# AGENTS

Left, Right, Oops is a WebGL puzzle game (Vite + TypeScript + Three.js).

## Commands

- `npm install` — install dependencies
- `npm run dev` — dev server at http://localhost:5173
- `npm run build` — type-check (`tsc --noEmit`) + production build to `dist/`
- `npm run preview` — serve the built app
- `npm test` / `npx vitest run` — unit tests for the engine, shipped maps and music composer
- `npx vite-node tools/solve.ts public/maps/<file>` — BFS solver; prints the
  minimum-card winning route (use `--frogdef F,R,F,L` for frog maps,
  `--max N` for long solutions). `minMoves` in each map JSON should match.
- `npm run typecheck` — `tsc --noEmit` only
- `node test/browser-smoke*.mjs` — headless-browser smoke tests
  (needs `npm run dev` running + playwright-core + a chromium
  headless-shell under `~/.cache/ms-playwright/`)

## Conventions

- Keep docs short and precise; match the game engine and shipped maps.
- `rules/` — rulebook text, one file per level (`02-` through `08-`),
  numbered and cross-linked.
- `levels/` — puzzle guides with map links, available cards and targets.
- `cards/` — card effects, controls and edge cases.
- Cross-link files between the three folders (rules ↔ levels ↔ cards).
- Each map lists its available cards. Undo is a control, not a card.
- When adding, removing, reordering or changing levels, or changing printed
  rules or translations, run `npm run boards` (Playwright Chromium or
  `CHROMIUM_PATH`). Check that each language has one page per level in menu
  order plus the rules and pieces, long program and cutout card pages. Include the regenerated
  `public/left-right-oops-*.pdf` files in the same PR.

## Code layout

- `src/game/` — **pure** game engine. No Three.js or DOM imports allowed
  here; `engine.applyCard(state, card)` returns `StepResult[]` for the
  animator. Map files are validated by `mapLoader.levelToState`.
  `preview.previewProgram` dry-runs a program on a cloned state for the
  Coder-mode 💡 help (drawn by `src/render/preview.ts`).
- `src/render/` — Three.js scene, board/turtle/obstacle meshes
  (procedural primitives + CanvasTextures), tween animation, particles.
- `src/audio/` — WebAudio only: generative background music (`song.ts`
  composes bars — pure, unit-tested; `music.ts` schedules + synthesizes
  them) + synthesized SFX. AudioContext must be created on a user gesture.
- `src/ui/` — DOM UI: card palette, program-line chips, screens,
  `GameController` orchestration.
- `public/maps/*.json` — level maps: 8×8 `rows` of ASCII cells
  (`. # I C ~ J` and `T> T^ T< Tv` for the turtle; the facing char is a
  2-char token occupying its own empty cell), plus `mode`, `cards`,
  `frogEnabled`, `legendNote`.
- `test/` — vitest: engine rules + a scripted winning route per map.
