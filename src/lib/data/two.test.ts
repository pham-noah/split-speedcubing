import { describe, expect, it } from 'vitest';
import { TWO } from './two';
import { applyAlg, isSolved, solved, tokens, type State } from '../core/cube';
import type { Case2 } from './two';

/** the state a case is recognised from: apply the inverse of the algorithm to a solved cube */
const invert = (alg: string) =>
  tokens(alg).reverse().map(m => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`)).join(' ');
/** a 2x2 is the corners of the 3x3 model: edges and centres are scrambled by the same moves but do not
 *  exist on the puzzle, so every face check has to mask to them */
const cornerStickers = (st: State) => st.filter(s => Math.abs(s.p[0]) === 1 && Math.abs(s.p[1]) === 1 && Math.abs(s.p[2]) === 1);
const caseOf = (c: Case2) => applyAlg(solved(), invert(c.alg));

describe('2x2 Ortega tables', () => {
  it('ships the seven OLL and six PBL cases', () => {
    expect(TWO.OLL).toHaveLength(7);
    expect(TWO.PBL).toHaveLength(6);
  });

  it('names every case once', () => {
    const all = [...TWO.OLL, ...TWO.PBL];
    expect(new Set(all.map(c => c.id)).size).toBe(all.length);
    for (const c of all) {
      expect(c.name.length).toBeGreaterThan(0);
      expect(c.set).toMatch(/^PBL 2x2$|^OLL 2x2$/);
    }
  });

  it('every algorithm solves the state it is paired with', () => {
    for (const c of [...TWO.OLL, ...TWO.PBL]) {
      const st = caseOf(c);
      expect(isSolved(st), `${c.id} starts solved`).toBe(false);
      expect(isSolved(applyAlg(st, c.alg)), `${c.id}: ${c.alg}`).toBe(true);
    }
  });

  it('every PBL case has both faces built', () => {
    for (const c of TWO.PBL) {
      const st = cornerStickers(caseOf(c));
      const white = st.filter(s => s.n[1] === -1).every(s => s.c === 1);
      const yellow = st.filter(s => s.n[1] === 1).every(s => s.c === 0);
      expect(`${c.id} ${white ? 'white' : `white=[${st.filter(s => s.n[1] === -1).map(s => s.c)}]`} ${yellow ? 'yellow' : `yellow=[${st.filter(s => s.n[1] === 1).map(s => s.c)}]`}`)
        .toBe(`${c.id} white yellow`);
    }
  });

  it('every OLL case has the white face built and the top twisted', () => {
    for (const c of TWO.OLL) {
      const st = cornerStickers(caseOf(c));
      expect(st.filter(s => s.n[1] === -1).every(s => s.c === 1), `${c.id} white face`).toBe(true);
      const twisted = st.filter(s => s.n[1] === 1 && s.c !== 0);
      expect(twisted.length, `${c.id} top`).toBeGreaterThan(0);
    }
  });

  it('carries no whole-cube turns, so the diagram stays upright', () => {
    for (const c of [...TWO.OLL, ...TWO.PBL]) {
      for (const alg of [c.alg, ...(c.alts ?? [])]) {
        expect(tokens(alg).some(m => /^[xyz]/.test(m)), `${c.id}: ${alg}`).toBe(false);
      }
    }
  });

  it('offers alternates that also solve it', () => {
    for (const c of [...TWO.OLL, ...TWO.PBL]) {
      for (const alt of c.alts ?? []) {
        expect(isSolved(applyAlg(caseOf(c), alt)), `${c.id} alt: ${alt}`).toBe(true);
      }
    }
  });
});
