import { describe, expect, it } from 'vitest';
import { betterGrade, gradeFor, scoreFor } from '../src/game/grades';
import { Program } from '../src/game/program';

describe('Frog grading bonus', () => {
  it('counts only played turns and distinguishes Frog use from a bonus', () => {
    const p = new Program();
    p.cards = ['loop', 'frog', 'left'];
    p.frogDef = ['forward', 'right'];
    p.recordStep(0, 'loop');
    expect(p.usedFrog).toBe(false);
    p.recordStep(1, 'forward');
    p.recordStep(1, 'right');
    expect(p.turns).toBe(2);
    expect(p.usedFrog).toBe(true);
    expect(p.frogBonus).toBe(0);
    p.rewindFrom(1);
    expect(p.turns).toBe(1);
    expect(p.usedFrog).toBe(false);
  });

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
  it('awards 100 at target, ten per card saved and at least ten for any win', () => {
    expect(scoreFor(9, 9)).toBe(100);
    expect(scoreFor(8, 9)).toBe(110);
    expect(scoreFor(10, 9)).toBe(90);
    expect(scoreFor(99, 9)).toBe(10);
  });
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
