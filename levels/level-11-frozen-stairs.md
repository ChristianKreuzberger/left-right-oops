# Level 11 — Frozen Stairs (WebGL extra)

Web-only finale (`public/maps/level-11-frozen-stairs.json`).

- **Unlocked by:** Level 10 — The Snake
- **Map:** a diagonal staircase where every step cell is Ice, surrounded
  by Stone; jewel at the bottom corner.
- **Cards:** Step Forward, Turn Left, Turn Right, Laser, Function Frog.
- **Lesson:** the Function Frog is mandatory — teach it one frozen stair
  (Laser, Forward, Right, Laser, Forward, Left) and call it seven times.
  Walking raw costs 42 cards.
- **Minimum:** 13 cards total — 7 program cards + 6-card frog program
  (verified by `tools/solve.ts --frogdef Z,F,R,Z,F,L`).
