# Level 5 — Crates

The final obstacle: pushable, but with strict rules.

## New element

**Crate tiles.** A Crate blocks the square it's on, but a Turtle can
push it.

## Board setup

- Turtles in corners, Jewels in the center.
- Place Crates — plus any previously unlocked obstacles (Ice Walls,
  Stone Walls) — before play begins.
- Don't trap a Turtle or a Jewel.

## Pushing rules

When a Turtle Steps Forward into a Crate, the Crate is pushed one
square — **if** the square on the far side is free.

A Crate can be pushed onto:

- An empty square
- A puddle (a melted Ice Wall)

A Crate **cannot** be pushed if the far square holds:

- A Stone Wall or Ice Wall
- Another Crate
- A Turtle
- A Jewel

More rules:

- Pushing a Crate off the edge of the board is **illegal**. The move
  is blocked.
- Crates can only be pushed, never pulled.
- If a push is illegal, the Turtle Mover wiggles the Turtle and makes a
  funny noise; the Turtle Master can call **"Bug!"** and try again.

## How it ends

Same as before: every Turtle Master who reaches their matching Jewel
wins.

## Moving on

Once all obstacles are unlocked, Turtle Masters can tackle
[Write Program](07-write-program.md) — the advanced mode.
