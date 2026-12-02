// Ortega's 2x2 case tables. The algorithms are not invented here: they are the published ones from
// speedcubedb (scripts/data/ortega222-speedcubedb.json, scraped 2026-12-03, the same site the 3x3 OLL/PLL
// tables come from). This script only checks each one against Split's own simulator and writes
// src/lib/data/two.ts. A row that does not check out is dropped with a note, never patched into place.
import { readFileSync, writeFileSync } from 'node:fs';
import { applyAlg, isSolved, solved, tokens, type State } from '../src/lib/core/cube';

interface Source { OLL: Record<string, string[]>; PBL: Record<string, string[]> }
const src = JSON.parse(readFileSync('scripts/data/ortega222-speedcubedb.json', 'utf8')) as Source;

const corners = (st: State) => st.filter(s => Math.abs(s.p[0]) === 1 && Math.abs(s.p[1]) === 1 && Math.abs(s.p[2]) === 1);
const invert = (alg: string) =>
  tokens(alg).reverse().map(m => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`)).join(' ');
/** white face built — every sticker on the bottom is white, whatever the pieces behind it are */
const whiteFace = (st: State) => corners(st).every(s => s.n[1] !== -1 || s.c === 1);
/** both faces built: the state a PBL case is recognised from */
const bothFaces = (st: State) =>
  corners(st).every(s => (s.n[1] === 1 ? s.c === 0 : s.n[1] === -1 ? s.c === 1 : true));
const rotation = (alg: string) => tokens(alg).some(m => /^[xyz]/.test(m));

// The site's algs often start with a whole-cube turn, which this model treats as a real state change, so
// the diagram would come out sideways. On a 2x2 a rotation of the whole cube is the same corner permutation
// as turning both its layers together: y = U D', x = R L', z = F B' and the mirror for the other direction.
// The substitution is proved once at startup against the rotation itself, not assumed.
const PAIR: Record<string, [string, string]> = { y: ['U', 'D'], x: ['R', 'L'], z: ['F', 'B'] };
const sig = (st: State) => corners(st).map(s => `${s.p.join(',')}|${s.n.join(',')}|${s.c}`).sort().join(' ');
const EXPAND: Record<string, string> = {};
for (const [r, [a, b]] of Object.entries(PAIR)) {
  for (const q of ['', "'", '2']) {
    const target = sig(applyAlg(solved(), r + q));
    const qa = q === '2' ? '2' : q === "'" ? "'" : '';
    const qb = q === '2' ? '2' : q === "'" ? '' : "'";
    const cands = [`${a}${qa} ${b}${qb}`, `${a}${qb} ${b}${qa}`];
    const hit = cands.find(c => sig(applyAlg(solved(), c)) === target);
    if (!hit) throw new Error(`no two-layer expansion for ${r}${q}`);
    EXPAND[r + q] = hit;
  }
}
/** rewrite whole-cube turns as two-layer turns so the case stays upright and the alg stays honest */
const upright = (alg: string) =>
  tokens(alg).map(m => EXPAND[m] ?? m).join(' ');


const NAMES: Record<string, string> = {
  Adj: 'Adjacent', Opp: 'Opposite', 'Opp Opp': 'Opposite / Opposite', 'Adj Adj': 'Adjacent / Adjacent',
  'Adj Opp': 'Adjacent / Opposite', 'Opp Adj': 'Opposite / Adjacent',
  Sune: 'Sune', 'Anti Sune': 'Anti-Sune', Pi: 'Pi', P: 'P', L: 'L', T: 'T', H: 'H',
};

const notes: string[] = [];
function pick(group: keyof Source): { id: string; set: string; name: string; alg: string; alts: string[] }[] {
  const ok = group === 'PBL' ? bothFaces : whiteFace;
  const out = [];
  for (const [key, algs] of Object.entries(src[group])) {
    const valid = algs
      // whole-cube turns become two-layer turns so the diagram stays upright (see `upright`)
      .map(upright)
      .filter(a => !rotation(a))
      .filter(a => {
        const st = applyAlg(solved(), invert(a));
        if (!ok(st)) { notes.push(`${group} ${key}: "${a}" does not build the case it claims`); return false; }
        if (!isSolved(applyAlg(st, a))) { notes.push(`${group} ${key}: "${a}" does not solve it`); return false; }
        return true;
      });
    if (!valid.length) { notes.push(`${group} ${key}: no usable algorithm`); continue; }
    const name = NAMES[key] ?? key;
    // an alternate is only an alternate if it solves this exact state: the site lists algs for the case
    // under different AUFs, and those do not transfer to the state the first alg builds
    const caseState = applyAlg(solved(), invert(valid[0]));
    const alts = valid.slice(1).filter(a => isSolved(applyAlg(caseState, a))).slice(0, 2);
    out.push({
      id: `${group.toLowerCase()}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
      set: group === 'PBL' ? 'PBL 2x2' : 'OLL 2x2',
      name,
      alg: valid[0],
      alts,
    });
  }
  return out;
}

const tables = { OLL: pick('OLL'), PBL: pick('PBL') };
const ids = new Set<string>();
for (const list of Object.values(tables)) for (const c of list) {
  if (ids.has(c.id)) throw new Error(`duplicate case id ${c.id}`);
  ids.add(c.id);
}
for (const n of notes) console.error(`  ${n}`);

// the emitted table is checked again as a whole, the way the app will read it
for (const [g, list] of Object.entries(tables)) {
  for (const c of list) {
    const st = applyAlg(solved(), invert(c.alg));
    if (!isSolved(applyAlg(st, c.alg))) throw new Error(`${c.id}: alg does not solve its own state`);
    if (!(g === 'PBL' ? bothFaces(st) : whiteFace(st))) throw new Error(`${c.id}: not a ${g} case`);
  }
}

const body = JSON.stringify(tables, null, 2);
const file = `// Generated by scripts/gen-2x2-cases.ts — do not edit by hand.
// Ortega 2x2: 7 OLL cases and 6 PBL cases, algorithms from speedcubedb (see scripts/data/
// ortega222-speedcubedb.json), each one re-checked against Split's own simulator before it is written.
// These are not CaseSet members yet: a 2x2 case has no slot and no 3x3 targets, so the trainer gets its
// own small type until the 2x2 screens are built against it.

export type Case2Set = 'OLL 2x2' | 'PBL 2x2';
export interface Case2 { id: string; set: Case2Set; name: string; alg: string; alts: string[] }

export const TWO: { OLL: Case2[]; PBL: Case2[] } = ${body};
`;
writeFileSync('src/lib/data/two.ts', file);
for (const [g, list] of Object.entries(tables)) {
  console.log(`\n${g}: ${list.length} cases`);
  for (const c of list) console.log(`  ${c.id.padEnd(22)} ${c.alg.padEnd(34)} ${c.name}`);
}
console.log('\nwrote src/lib/data/two.ts');
