# Puzzle 11: Frozen Stairs

[Map](../public/maps/level-11-frozen-stairs.json) | [All puzzles](README.md)

- **Unlocked by:** Level 10 — The Snake
- **Map:** a diagonal staircase where every step cell is Ice, surrounded
  by Stone; pot of gold at the bottom corner.
- **Cards:** Step Forward, Turn Left, Turn Right, Laser, Frog.
- **Lesson:** Teach Frog the moves for one frozen stair
  (Laser, Forward, Right, Laser, Forward, Left) and call it seven times.
  Without Frog, the same route takes 42 cards.
- **Minimum:** 13 cards total — 7 program cards + 6-card frog program
  (verified by `tools/solve.ts --frogdef Z,F,R,Z,F,L`).
