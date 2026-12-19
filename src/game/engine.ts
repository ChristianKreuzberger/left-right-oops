import { CardType, DIRS, GameState, StepResult, inBounds } from './types';

/**
 * Apply one card to the state (mutates `state`) and return the atomic
 * StepResults for the animator. Pure rules — no rendering, no I/O.
 *
 * 'frog' is never handled here; program.ts expands it before execution.
 */
export function applyCard(state: GameState, card: CardType): StepResult[] {
  const steps: StepResult[] = [];
  const t = state.turtle;
  const { dr, dc } = DIRS[t.dir];

  switch (card) {
    case 'left': {
      t.dir = ((t.dir + 3) % 4) as typeof t.dir;
      steps.push({ type: 'turn', dir: t.dir });
      break;
    }
    case 'right': {
      t.dir = ((t.dir + 1) % 4) as typeof t.dir;
      steps.push({ type: 'turn', dir: t.dir });
      break;
    }
    case 'forward': {
      const nr = t.row + dr;
      const nc = t.col + dc;
      const from = { row: t.row, col: t.col };
      const to = { row: nr, col: nc };

      if (!inBounds(nr, nc)) {
        steps.push({ type: 'blocked', reason: 'edge', at: to });
        break;
      }
      const cell = state.grid[nr][nc];
      switch (cell.kind) {
        case 'stone':
        case 'ice':
          steps.push({ type: 'blocked', reason: 'wall', at: to });
          break;
        case 'crate': {
          // Push one square if the far cell is in-bounds empty/puddle.
          const fr = nr + dr;
          const fc = nc + dc;
          if (!inBounds(fr, fc)) {
            steps.push({ type: 'blocked', reason: 'crate-blocked', at: to });
            break;
          }
          const far = state.grid[fr][fc];
          if (far.kind === 'empty' || far.kind === 'puddle') {
            state.grid[fr][fc] = { kind: 'crate' };
            state.grid[nr][nc] = { kind: 'empty' };
            t.row = nr;
            t.col = nc;
            steps.push({ type: 'push', crateFrom: to, crateTo: { row: fr, col: fc }, from, to });
          } else {
            // stone, ice, crate, jewel — cannot push
            steps.push({ type: 'blocked', reason: 'crate-blocked', at: to });
          }
          break;
        }
        case 'jewel': {
          t.row = nr;
          t.col = nc;
          state.won = true;
          steps.push({ type: 'move', from, to });
          steps.push({ type: 'win' });
          break;
        }
        case 'empty':
        case 'puddle': {
          t.row = nr;
          t.col = nc;
          steps.push({ type: 'move', from, to });
          break;
        }
      }
      break;
    }
    case 'laser': {
      const nr = t.row + dr;
      const nc = t.col + dc;
      const at = { row: nr, col: nc };
      if (inBounds(nr, nc) && state.grid[nr][nc].kind === 'ice') {
        state.grid[nr][nc] = { kind: 'puddle' };
        steps.push({ type: 'melt', at });
      } else {
        steps.push({ type: 'blocked', reason: 'fizzle', at });
      }
      break;
    }
    case 'frog':
      throw new Error('engine.applyCard: "frog" must be expanded by program.ts first.');
  }
  return steps;
}
