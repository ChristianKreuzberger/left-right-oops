/**
 * BFS solver: computes the minimum number of cards needed to win a map.
 *
 * Usage:
 *   npx vite-node tools/solve.ts <map.json> [--frogdef F,R,F,L] [--max N]
 *
 * 'frog' cards expand into the frogDef given by --frogdef (each frog card
 * still counts as ONE card in the program). Without --frogdef, 'frog' cards
 * are excluded from the action set.
 */
import { readFileSync } from 'node:fs';
import { levelToState } from '../src/game/mapLoader';
import { canTeach, playCard } from '../src/game/program';
import {
  CardType,
  CellKind,
  GameState,
  LevelDef,
  cloneState,
} from '../src/game/types';

const SHORT: Record<string, CardType> = {
  F: 'forward', L: 'left', R: 'right', Z: 'pop', G: 'frog', P: 'pull', V: 'vault', U: 'loop',
};
const LETTER: Record<CardType, string> = {
  forward: 'F', left: 'L', right: 'R', pop: 'Z', frog: 'G', pull: 'P', vault: 'V', loop: 'U',
};

function signature(s: GameState): string {
  // Only mutable cells matter: balloon/confetti/crate/jewel (stone & empty are static).
  let g = '';
  for (const row of s.grid) for (const c of row) g += c.kind === 'confetti' ? '.' : c.kind[0];
  return `${s.turtle.row},${s.turtle.col},${s.turtle.dir}|${g}`;
}

export function solve(
  def: LevelDef,
  frogDef: CardType[] = [],
  maxDepth = 30,
): { cards: CardType[] } | null {
  const start = levelToState(def);
  if (!frogDef.every(canTeach)) throw new Error('Frog cannot repeat Frog or Loop.');
  const actions: CardType[][] = [];
  for (const c of start.cards) {
    if (c === 'frog') {
      if (frogDef.length) actions.push(frogDef);
    } else actions.push([c]);
  }
  if (!actions.length) return null;

  const seen = new Set<string>([signature(start)]);
  type Node = { state: GameState; cards: CardType[]; frogCount: number };
  let frontier: Node[] = [{ state: start, cards: [], frogCount: 0 }];

  for (let depth = 0; depth < maxDepth; depth++) {
    const next: Node[] = [];
    for (const node of frontier) {
      for (const seq of actions) {
        const st = cloneState(node.state);
        for (const c of seq) {
          for (const _beat of playCard(st, c)) { /* Run without animation. */ }
          if (st.won || st.crashed) break;
        }
        if (st.crashed) continue;
        const isFrog = seq === frogDef && seq.length > 0 && start.cards.includes('frog');
        const cards = [...node.cards, ...(isFrog ? (['frog'] as CardType[]) : seq)];
        if (st.won) return { cards };
        const sig = signature(st);
        if (!seen.has(sig)) {
          seen.add(sig);
          next.push({ state: st, cards, frogCount: node.frogCount });
        }
      }
    }
    frontier = next;
    if (!frontier.length) return null;
  }
  return null;
}

const cliMap = process.argv.find((a) => a.endsWith('.json'));
if (cliMap) {
  const mapPath = cliMap;
  const rest = process.argv.slice(process.argv.indexOf(cliMap) + 1);
  const def = JSON.parse(readFileSync(mapPath, 'utf8')) as LevelDef;
  const fi = rest.indexOf('--frogdef');
  const frogDef: CardType[] =
    fi >= 0 ? rest[fi + 1].split(',').map((x) => SHORT[x.trim()]) : [];
  const mi = rest.indexOf('--max');
  const maxDepth = mi >= 0 ? parseInt(rest[mi + 1], 10) : 30;

  const sol = solve(def, frogDef, maxDepth);
  if (!sol) {
    console.log(`${def.name}: UNSOLVABLE within ${maxDepth} cards`);
    process.exit(1);
  }
  const total = sol.cards.length + frogDef.length;
  console.log(
    `${def.name}: min program = ${sol.cards.length} cards` +
      (frogDef.length ? ` (+${frogDef.length} frogDef = ${total} total)` : '') +
      `\n  ${sol.cards.map((c) => LETTER[c]).join(' ')}`,
  );
}
