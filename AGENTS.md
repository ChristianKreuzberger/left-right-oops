# AGENTS

Documentation-only repo describing the board game Robot Turtles.
Markdown files, no code, no build, no tests.

## Conventions

- Keep docs short and precise; match the official ThinkFun rules.
- `rules/` — rulebook text, one file per level (`02-` through `08-`),
  numbered and cross-linked.
- `levels/` — per-level specs using the format in `levels/README.md`
  (unlocked by, new elements, setup, card set, turn, win, advance when).
- `cards/` — one file per card/tile: type, color, count per deck,
  unlock level, effect, edge cases.
- Cross-link files between the three folders (rules ↔ levels ↔ cards).
- The deck is 44 cards: 18 Step Forward, 8 Turn Left, 8 Turn Right,
  5 Laser, 5 Function Frog. Bug is a tile, not a card.
