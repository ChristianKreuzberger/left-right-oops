# Left, Right, Oops

Line up cards to guide your animal to the jewel. A turn only changes
which way you face. Forget the next step? That's what Undo is for.

## How to play

Choose **Easy** to play one card at a time or **Coder** to plan a route
and run it all at once. Finish a puzzle to unlock the next one. Try it
again with fewer cards to improve your grade.

[Getting started](rules/) | [Puzzle guide](levels/) | [Card reference](cards/)

## Running the game

The game runs in a WebGL browser using Vite, TypeScript and Three.js.

```bash
npm install
npm run dev        # → http://localhost:5173
```

For playtesting, open `http://localhost:5173/?unlockAll=1` to make every
level selectable. Remove `?unlockAll=1` to restore normal level locks. The
override does not mark levels completed or change saved progress; finishing
levels still records grades and unlocks levels normally.

After Frozen Stairs, three challenges introduce two new cards:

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
