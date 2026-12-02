<script lang="ts">
  import { store } from '../store.svelte';
  import { DEFAULT_CUBE_COLORS } from './cube-colors';

  // A 2x2 case as a pair of layer rings: the four stickers of a face, ringed by the eight side stickers
  // of the same layer. That is every sticker a solver reads when recognising the case — on a 2x2 there
  // are no centres and no edges, so anything less cannot tell two cases apart.
  const {
    facelets, size = 96,
  }: {
    facelets: { u: number[]; d: number[]; f: number[]; b: number[]; l: number[]; r: number[] };
    size?: number;
  } = $props();

  const COL = $derived.by(() => {
    const s = store.data.settings;
    const base = s.cubeColors && s.cubeColors.length === 6 ? s.cubeColors : DEFAULT_CUBE_COLORS;
    return s.swapRO ? [base[0], base[1], base[3], base[2], base[4], base[5]] : base;
  });
  const GRAY = '#4A5160';

  const C = 20, G = 2, S = 8, M = 1;
  const W = M * 2 + S * 2 + C * 2 + G;
  const H = W;

  /** one layer: the face's four stickers, then the eight side stickers clockwise from the front-left.
   *  f/b/l/r arrive row-major as seen from outside, the up row first, so the ring reads straight off. */
  function layer(face: number[], sides: number[]) {
    const [f0, f1, f2, f3, b0, b1, b2, b3, l0, l1, l2, l3, r0, r1, r2, r3] = sides;
    void f2; void f3; void b2; void b3; void l2; void l3; void r2; void r3;
    return {
      face,
      ring: [f0, f1, r0, r1, b0, b1, l0, l1],
    };
  }

  const top = $derived(layer(facelets.u, [
    ...facelets.f, ...facelets.b, ...facelets.l, ...facelets.r,
  ]));
  const bottom = $derived(layer(facelets.d, [
    ...facelets.f, ...facelets.b, ...facelets.l, ...facelets.r,
  ]));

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
