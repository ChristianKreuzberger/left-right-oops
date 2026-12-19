# Left, Right, Oops

Line up Code Cards to guide your animal to the jewel. This web game is
based on **Robot Turtles** (Dan Shapiro / ThinkFun, 2013). This repo also
documents the original board game.

## Structure

- [`rules/`](rules/) — the rulebook, step by step, level by level
- [`levels/`](levels/) — per-level specs: unlocks, setup, win conditions
- [`cards/`](cards/) — reference for every Code Card and tile

## The game in one paragraph

Kids (Turtle Masters) lay down Code Cards — Step Forward, Turn Left,
Turn Right — to program their turtle to its matching Jewel. A grown-up
(the Turtle Mover) executes the cards on the board. New elements unlock
level by level: Ice Walls, Lasers, Stone Walls, Crates, Write Program
mode, and the Function Frog. Everyone who reaches their Jewel wins.

## Running the game

This repo also contains a playable WebGL version of the game
(Vite + TypeScript + Three.js, all visuals and audio generated in code —
no assets).

```bash
npm install
npm run dev        # → http://localhost:5173
```

For playtesting, open `http://localhost:5173/?unlockAll=1` to make every
level selectable. Remove `?unlockAll=1` to restore normal level locks. The
override does not mark levels completed or change saved progress; finishing
levels still records grades and unlocks levels normally.

After Frozen Stairs, three web-only challenges introduce two new cards.
They are not part of the tabletop deck:

- **Pull**: Face a crate and step backward, dragging it into your old square.
- **Vault**: Jump over one adjacent ice wall without melting it.

Both keep you facing the same way. Land on open ground, a puddle, or the
jewel. If the required obstacle is missing or the landing is blocked, you
stay put.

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
