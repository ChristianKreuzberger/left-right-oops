/** Pure grading logic. No DOM imports. */

export type Grade = 'S' | 'A+' | 'A' | 'B' | 'C';

// Saves from before scoring can only guarantee the bottom of their grade band.
export const MIN_SCORE: Record<Grade, number> = { S: 110, 'A+': 100, A: 80, B: 60, C: 10 };

export function scoreFor(moves: number, minMoves = moves): number {
  return Math.max(MIN_SCORE.C, 100 + 10 * (minMoves - moves));
}

export function gradeForScore(score: number): Grade {
  if (score >= MIN_SCORE.S) return 'S';
  if (score >= MIN_SCORE['A+']) return 'A+';
  if (score >= MIN_SCORE.A) return 'A';
  if (score >= MIN_SCORE.B) return 'B';
  return 'C';
}

/**
 * Grade a run: S for beating the known minimum (someone found a better
 * algorithm!), A+ for matching it, A within +2, B within +4, C otherwise.
 * Unknown minimum grades everything A+ (nothing to compare to).
 */
export function gradeFor(moves: number, minMoves?: number): Grade {
  return gradeForScore(scoreFor(moves, minMoves));
}

export function betterGrade(a: Grade, b: Grade): Grade {
  return MIN_SCORE[a] >= MIN_SCORE[b] ? a : b;
}
