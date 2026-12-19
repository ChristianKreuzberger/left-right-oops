# Levels

Robot Turtles is played in levels. Each level unlocks new elements.
Introduce them **one at a time**, in the order below, and let Turtle
Masters play a few games at each level before moving on.

| # | Level | New elements | Programming concept |
|---|---|---|---|
| 1 | [Basic Game](level-1-basic-game.md) | Turtles, Jewels | Sequencing — one instruction at a time |
| 2 | [Ice Walls](level-2-ice-walls.md) | Ice Wall tiles | Obstacles, blocked moves |
| 3 | [Lasers](level-3-lasers.md) | Laser card | Tools that change the world |
| 4 | [Stone Walls](level-4-stone-walls.md) | Stone Wall tiles | Permanent constraints |
| 5 | [Crates](level-5-crates.md) | Crate tiles | Pushable state, planning ahead |
| 6 | [Write Program](level-6-write-program.md) | Whole-program turns | Writing and running a full program |
| 7 | [Function Frog](level-7-function-frog.md) | Function Frog card | Functions / reusable sub-programs |

## Tips for introducing levels

- Add each unlockable one at a time.
- Allow a few games at each level before introducing the next.
- Start with just a few obstacle tiles; add more in later games.
- Any previously unlocked elements may be included in later levels.
- Place obstacles before the game begins, however you like — as long
  as no Turtle or Jewel is trapped at the start.
- Level 6 (Write Program) **resets the board** — play it first with
  only Turtles and Jewels, then re-unlock obstacles one by one.

## Level file format

Each level file describes:

- **Unlocked by** — what must be mastered first
- **New elements** — what this level adds
- **Board setup** — what goes on the board
- **Card set** — which cards are in play
- **How a turn works** — the play loop at this level
- **Win condition** — how the level ends
- **Advance when** — signs the players are ready for the next level
