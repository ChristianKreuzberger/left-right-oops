# Step Forward

Move the Turtle one square in the direction its head is pointing —
toward the blue flower.

- **Type:** movement
- **Color:** blue (matches the blue flower on the board edge)
- **Count per deck:** 18
- **Unlocked at:** [Level 1 — Basic Game](../levels/level-1-basic-game.md)

## Effect

The Turtle moves forward exactly one square.

## Edge cases

- Moving into a Stone Wall or Ice Wall: **blocked** — turtle wiggles,
  stays put, player may call "Bug!".
- Moving into a Crate: pushes the crate one square **if** the square
  behind it is empty or a puddle; otherwise blocked.
- Moving into another Turtle or a Jewel (that isn't the player's
  target): blocked.
- Moving off the board edge: illegal.
- Moving onto a puddle (melted Ice Wall): allowed.
- Moving onto the matching Jewel: the Turtle Master wins.
