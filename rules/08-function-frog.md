# Level 7 — Function Frog

The most complex element of the game — and a key part of real
programming: functions.

## The new goal

Write a program with **as few cards as possible** that gets your Turtle
to its Jewel.

## New element

**Function Frog Code Card.** The Frog is a friend of the Robot
Turtles. One Frog card stands in for a whole repeating sequence of
moves — a function.

## How it works

1. Look at your program and find a **repeating sequence** in it.
2. Write that sequence as a **separate program** for the Frog — the
   "function definition".
3. In your **main program**, play one Function Frog card wherever that
   sequence would go.
4. Whenever a Turtle Master plays a Frog card, the Turtle Mover acts
   out the whole stored sequence — every move in the Frog's program,
   in order — then continues with the main program.

## What a player must show

Two programs, side by side:

- **Main Program** — the card sequence including Function Frog cards.
- **Function Frog program** — the sequence the Frog stands for.

Example: if a program repeats `Forward, Forward, Turn Left` three
times, define the Frog as `Forward, Forward, Turn Left` and write the
main program as `Frog, Frog, Frog` — a fraction of the cards.

## Rules

- Played within Write Program mode — say "Run Program!" and the Turtle
  Mover executes everything, expanding Frog cards into their sequences.
- If the run fails, Bug rewinds the whole thing (including Frog moves)
  and the program can be adjusted next turn.
