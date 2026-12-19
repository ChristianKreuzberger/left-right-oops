import { CardType, DIRS, GameState, StepResult, inBounds } from './types';

function planPop({ turtle, grid }: GameState) {
  const { dr, dc } = DIRS[turtle.dir];
  const at = { row: turtle.row + dr, col: turtle.col + dc };
  return grid[at.row]?.[at.col]?.kind === 'balloon'
    ? { type: 'pop', at } as const
    : { type: 'blocked', reason: 'fizzle', at } as const;
}

export function canPop(state: GameState): boolean {
  return state.cards.includes('pop') && planPop(state).type === 'pop';
}

/** Look ahead without moving. A loop can stop without playing a bump. */
export function planForward({ turtle, grid }: GameState) {
  const { dr, dc } = DIRS[turtle.dir];
  const from = { row: turtle.row, col: turtle.col };
  const to = { row: from.row + dr, col: from.col + dc };
  if (!inBounds(to.row, to.col)) return { type: 'blocked', reason: 'edge', at: to } as const;
  const cell = grid[to.row][to.col];
  if (cell.kind === 'stone' || cell.kind === 'balloon') {
    return { type: 'blocked', reason: 'wall', at: to } as const;
  }
  if (cell.kind === 'crate') {
    const crateTo = { row: to.row + dr, col: to.col + dc };
    const far = grid[crateTo.row]?.[crateTo.col];
    if (far?.kind !== 'empty' && far?.kind !== 'confetti') {
      return { type: 'blocked', reason: 'crate-blocked', at: to } as const;
    }
    return { type: 'push', crateFrom: to, crateTo, from, to } as const;
  }
  return { type: 'move', from, to } as const;
}

/**
 * Apply one card to the state (mutates `state`) and return the atomic
 * StepResults for the animator. Pure rules — no rendering, no I/O.
 *
 * program.ts handles Frog and Loop before execution.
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
      const step = planForward(state);
      steps.push(step);
      if (step.type === 'blocked') break;
      if (step.type === 'push') {
        state.grid[step.crateTo.row][step.crateTo.col] = { kind: 'crate' };
        state.grid[step.to.row][step.to.col] = { kind: 'empty' };
      }
      t.row = step.to.row;
      t.col = step.to.col;
      break;
    }
    case 'pull':
    case 'vault': {
      const from = { row: t.row, col: t.col };
      const ahead = { row: t.row + dr, col: t.col + dc };
      const required = card === 'pull' ? 'crate' : 'balloon';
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
      if (landing === 'stone' || landing === 'balloon' || landing === 'crate') {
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
    case 'pop': {
      const step = planPop(state);
      if (step.type === 'pop') state.grid[step.at.row][step.at.col] = { kind: 'confetti' };
      steps.push(step);
      break;
    }
    case 'frog':
    case 'loop':
      throw new Error(`engine.applyCard: "${card}" must be expanded by program.ts first.`);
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
