/** Pure grading logic. No DOM imports. */

export type Grade = 'S' | 'A+' | 'A' | 'B' | 'C';

const RANK: Record<Grade, number> = { S: 4, 'A+': 3, A: 2, B: 1, C: 0 };

/**
 * Grade a run: S for beating the known minimum (someone found a better
 * algorithm!), A+ for matching it, A within +2, B within +4, C otherwise.
 * Unknown minimum grades everything A+ (nothing to compare to).
 */
export function gradeFor(moves: number, minMoves?: number): Grade {
  if (minMoves === undefined) return 'A+';
  if (moves < minMoves) return 'S';
  if (moves === minMoves) return 'A+';
  if (moves <= minMoves + 2) return 'A';
  if (moves <= minMoves + 4) return 'B';
  return 'C';
}

export function betterGrade(a: Grade, b: Grade): Grade {
  return RANK[a] >= RANK[b] ? a : b;
}
