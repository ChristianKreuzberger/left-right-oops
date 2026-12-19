# Puzzle 11: Balloon Stairs

[Map](../public/maps/level-11-frozen-stairs.json) | [All puzzles](README.md)

- **Unlocked by:** Level 10 — The Snake
- **Map:** a diagonal staircase where every step has a balloon, surrounded
  by Stone; pot of gold at the bottom corner.
- **Cards:** Step Forward, Turn Left, Turn Right, Pop, Frog.
- **Lesson:** Teach Frog the moves for one stair
  (Pop, Forward, Right, Pop, Forward, Left) and call it seven times.
  Without Frog, the same route takes 42 cards.
- **Minimum:** 13 cards total — 7 program cards + 6-card frog program
  (verified by `tools/solve.ts --frogdef Z,F,R,Z,F,L`).
