# Left, Right, Oops

Line up cards to guide your character to the pot of gold. A turn only changes
which way you face. Forget the next step? That's what Undo is for.

## How to play

Pick a character at launch. The robot is selected by default, and the
game remembers your last choice. Tap the portrait to switch during play.
All characters follow the same rules.

You start on **First Steps** in **Easy** mode. Tap a card to play
it immediately. Finish the first puzzle to unlock the level picker.
Each win unlocks the next puzzle.

Level 6 introduces **Coder** mode. Plan your route, then press **Run**
to play all your cards. You can switch back to Easy for level 6 and
later from the top-right menu or the level picker. Switching modes
restarts the current puzzle.

[Getting started](rules/) | [Puzzle guide](levels/) | [Card reference](cards/)

## Print and play

Download all levels from the character or level picker, or choose a PDF:
[English](public/left-right-oops-en.pdf) | [Deutsch](public/left-right-oops-de.pdf) | [Italiano](public/left-right-oops-it.pdf).
Print single-sided at the same scale throughout. After the boards you'll find
the rules and pieces, a sheet for longer programs and 88 reusable cards.
Cut out the cards or write their codes in the boxes.

After changing maps, level order or print text, run `npm run boards` and
include the updated PDFs. This uses Playwright's Chromium or `CHROMIUM_PATH`.

## Running the game

The game runs in a WebGL browser using Vite, TypeScript and Three.js.

```bash
npm install
npm run dev        # → http://localhost:5173
```

Character customization and item prompts are off by default. Set
`VITE_CHARACTER_CUSTOMIZATION=true` when starting Vite or building to enable them.

For playtesting, open `http://localhost:5173/?unlockAll=1` to make every
level selectable. Remove `?unlockAll=1` to restore normal level locks. The
override does not mark levels completed or change saved progress; finishing
levels still records grades and unlocks levels normally.

After Balloon Stairs, three challenges introduce two new cards:

- **Pull**: Face a crate and step backward, dragging it into your old square.
- **Vault**: Jump over one adjacent balloon without popping it.

Both keep you facing the same way. Land on open ground, confetti, or the
pot of gold. If the required obstacle is missing or the landing is blocked, you
stay put.

Before the final puzzle, [Fatal Bug](levels/#puzzle-18), three [loop puzzles](levels/#puzzle-15) introduce
[Repeat](cards/loop.md). One card repeats Forward until the way is blocked.
Try the same program on the first two boards, then look for an early turn.

Other commands:

```bash
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build
npm test           # engine + map unit tests (vitest)
```

- `src/game/` — pure rules engine (no Three.js), unit-tested
- `src/render/`, `src/audio/`, `src/ui/` — WebGL board, synthesized
  music/SFX, and the kid-friendly DOM UI
- `public/maps/` — one JSON file per level (ASCII-art board layouts)
