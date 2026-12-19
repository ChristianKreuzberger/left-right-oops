import { describe, expect, it } from 'vitest';
import { betterGrade, gradeFor } from '../src/game/grades';
import { Program } from '../src/game/program';

describe('Frog grading bonus', () => {
  it('requires savings after counting the definition and calls, even on a partial last replay', () => {
    const p = new Program();
    p.frogDef = ['forward', 'forward', 'forward'];
    p.cards = ['frog', 'right', 'frog'];
    for (const card of p.frogDef) p.recordStep(0, card);
    expect(p.frogBonus).toBe(0);
    p.recordStep(2, 'forward');
    p.recordStep(2, 'forward');
    expect(p.frogBonus).toBe(0);
    p.recordStep(2, 'forward');
    expect(p.frogBonus).toBe(1);
    p.frogDef[0] = 'left';
    expect(p.frogBonus).toBe(0);
    p.frogDef[0] = 'forward';
    p.rewindFrom(2);
    expect(p.frogBonus).toBe(0);
  });
});

describe('gradeFor', () => {
  it('grades S when beating the known minimum', () => {
    expect(gradeFor(4, 5)).toBe('S');
  });
  it('grades A+ for matching the minimum', () => {
    expect(gradeFor(5, 5)).toBe('A+');
  });
  it('grades A within +2, B within +4, C beyond', () => {
    expect(gradeFor(7, 5)).toBe('A');
    expect(gradeFor(9, 5)).toBe('B');
    expect(gradeFor(10, 5)).toBe('C');
  });
  it('grades A+ when no minimum is known', () => {
    expect(gradeFor(99)).toBe('A+');
  });
});

describe('betterGrade', () => {
  it('ranks S above A+', () => {
    expect(betterGrade('S', 'A+')).toBe('S');
    expect(betterGrade('B', 'S')).toBe('S');
  });
});
