<script lang="ts">
  import { applyAlg, solved, tokens, type Sticker, type V } from '../core/cube';
  import { store } from '../store.svelte';
  import { DEFAULT_CUBE_COLORS } from './cube-colors';

  // A 2x2 case drawn from its algorithm, never from a stored picture: the state the alg solves is the state
  // the diagram shows, so an edited alg can never leave a wrong picture behind. Two rings, one per layer —
  // on a 2x2 there are no centres or edges, so a face's four stickers plus the eight beside them is
  // everything a solver reads.
  const { alg, size = 96 }: { alg: string; size?: number } = $props();

  const invert = (a: string) =>
    tokens(a).reverse().map(m => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`)).join(' ');
  const state = $derived(applyAlg(solved(), invert(alg)));

  const COL = $derived.by(() => {
    const s = store.data.settings;
    const base = s.cubeColors && s.cubeColors.length === 6 ? s.cubeColors : DEFAULT_CUBE_COLORS;
    return s.swapRO ? [base[0], base[1], base[3], base[2], base[4], base[5]] : base;
  });
  const GRAY = '#4A5160';

  const C = 20, G = 2, S = 8, M = 1;
  const W = M * 2 + S * 2 + C * 2 + G;
  const H = W;

  // which way each face reads: `r` runs right along it, `d` runs down, both seen from outside that face
  const N: Record<string, V> = { u: [0, 1, 0], d: [0, -1, 0], f: [0, 0, 1], b: [0, 0, -1], r: [1, 0, 0], l: [-1, 0, 0] };
  const RIGHT: Record<string, V> = { u: [1, 0, 0], d: [1, 0, 0], f: [1, 0, 0], b: [-1, 0, 0], r: [0, 0, -1], l: [0, 0, 1] };
  const DOWN: Record<string, V> = { u: [0, 0, 1], d: [0, 0, -1], f: [0, -1, 0], b: [0, -1, 0], r: [0, -1, 0], l: [0, -1, 0] };
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const corner = (s: Sticker) => Math.abs(s.p[0]) === 1 && Math.abs(s.p[1]) === 1 && Math.abs(s.p[2]) === 1;

  /** the four stickers of one face, row-major as seen from outside it */
  function cells(face: string): number[] {
    const n = N[face], r = RIGHT[face], d = DOWN[face];
    return state
      .filter(s => corner(s) && s.n.join() === n.join())
      .sort((a, b) => dot(d, a.p) - dot(d, b.p) || dot(r, a.p) - dot(r, b.p))
      .map(s => s.c);
  }

  const F = $derived({ u: cells('u'), d: cells('d'), f: cells('f'), b: cells('b'), l: cells('l'), r: cells('r') });

  /** one layer: its face, then the eight side stickers belonging to it — the row nearest that face */
  function layer(face: number[], near: boolean) {
    const row = (a: number[]) => (near ? [a[0], a[1]] : [a[2], a[3]]);
    return { face, ring: [...row(F.f), ...row(F.r), ...row(F.b), ...row(F.l)] };
  }
  const top = $derived(layer(F.u, true));
  const bottom = $derived(layer(F.d, false));

  const faceX = (i: number) => M + S + i * (C + G);
  const faceY = (i: number) => M + S + i * (C + G);
  /** ring cell k runs clockwise from the front-left: front (0,1), right (2,3), back (4,5), left (6,7) */
  function ringRect(k: number) {
    const along = k % 2 === 0 ? 0 : 1;            // first or second cell along that side
    const x0 = M + S + along * (C + G);
    const y0 = M + S + along * (C + G);
    switch (k >> 1) {
      case 0: return { x: x0, y: M + S + C * 2 + G, w: C, h: S };     // front, nearest the viewer
      case 1: return { x: M + S + C * 2 + G, y: y0, w: S, h: C };      // right
      case 2: return { x: x0, y: M, w: C, h: S };                      // back
      default: return { x: M, y: y0, w: S, h: C };                     // left
    }
  }
</script>

<svg
  width={size * 2 + 8} height={size + 4} viewBox={`-2 -2 ${W * 2 + 4} ${H + 4}`}
  role="img"
  aria-label="The two layers of this case, drawn from the same state the algorithm solves"
  class="ring2"
>
  {#each [{ l: top, dx: 0 }, { l: bottom, dx: W + 2 }] as { l, dx } (dx)}
    <g transform={`translate(${dx} 0)`}>
      {#each l.face as c, i (i)}
        <rect
          x={faceX(i % 2)} y={faceY(Math.floor(i / 2))} width={C} height={C} rx="2"
          fill={COL[c] ?? GRAY}
        />
      {/each}
      {#each l.ring as c, k (k)}
        {@const r = ringRect(k)}
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="1.5" fill={COL[c] ?? GRAY} opacity="0.9" />
      {/each}
    </g>
  {/each}
</svg>

<style>
  .ring2 { display: block; }
</style>
