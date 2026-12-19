import { CardType, DIRS, GameState, StepResult, inBounds } from './types';

/**
 * Apply one card to the state (mutates `state`) and return the atomic
 * StepResults for the animator. Pure rules — no rendering, no I/O.
 *
 * 'frog' is never handled here; program.ts expands it before execution.
 */
export function applyCard(state: GameState, card: CardType): StepResult[] {
  if (state.crashed || state.won) return [];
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
            // Crates cannot cover the gold or spikes.
            steps.push({ type: 'blocked', reason: 'crate-blocked', at: to });
          }
          break;
        }
        case 'jewel':
        case 'spikes':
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
    case 'pull':
    case 'vault': {
      const from = { row: t.row, col: t.col };
      const ahead = { row: t.row + dr, col: t.col + dc };
      const required = card === 'pull' ? 'crate' : 'ice';
      if (!inBounds(ahead.row, ahead.col) || state.grid[ahead.row][ahead.col].kind !== required) {
        steps.push({ type: 'blocked', reason: 'missing-target', at: ahead });
        break;
      }

      const distance = card === 'pull' ? -1 : 2;
      const to = { row: t.row + distance * dr, col: t.col + distance * dc };
      if (!inBounds(to.row, to.col)) {
        steps.push({ type: 'blocked', reason: 'edge', at: to });
        break;
      }
      const landing = state.grid[to.row][to.col].kind;
      if (landing === 'stone' || landing === 'ice' || landing === 'crate') {
        const reason = landing === 'crate' ? 'crate-blocked' : 'wall';
        steps.push({ type: 'blocked', reason, at: to });
        break;
      }

      if (card === 'pull') {
        state.grid[ahead.row][ahead.col] = { kind: 'empty' };
        state.grid[from.row][from.col] = { kind: 'crate' };
        steps.push({ type: 'push', crateFrom: ahead, crateTo: from, from, to });
      } else {
        steps.push({ type: 'move', from, to });
      }
      t.row = to.row;
      t.col = to.col;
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
  // Forward, Pull and Vault all resolve the tile under the player after moving.
  const tile = state.grid[t.row][t.col].kind;
  if (tile === 'spikes') {
    state.crashed = true;
    steps.push({ type: 'crash' });
  } else if (tile === 'jewel') {
    state.won = true;
    steps.push({ type: 'win' });
  }
  return steps;
}
