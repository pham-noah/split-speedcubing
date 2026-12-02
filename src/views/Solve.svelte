<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { nav } from '../lib/nav.svelte';
  import TimerPad from '../lib/ui/TimerPad.svelte';
  import History from './History.svelte';
  import Sessions from '../lib/ui/Sessions.svelte';
  import ScrambleWalk from '../lib/ui/ScrambleWalk.svelte';
  import Deltas from '../lib/ui/Deltas.svelte';
  import ShortcutsSide from '../lib/ui/ShortcutsSide.svelte';
  import { media } from '../lib/ui/screen.svelte';
  import { ScrambleQueue } from '../lib/core/scramble';
  import { averageOf, best, effective, formatDelta, formatTime, mean, phaseLabels, phaseMeans, worstPhase, type Penalty, type Solve } from '../lib/core/stats';

  // The puzzle comes from the session: every session times exactly one, so switching the event switches
  // sessions and the history, the averages and the scrambles all follow it.
  const event = $derived(store.session.event ?? '333');
  const EVENT_NAME: Record<string, string> = { '333': '3x3', '222': '2x2' };
  let queue = new ScrambleQueue('333');   // replaced by the effect below, which reads the current event
  let scramble = $state('Generating scramble…');
  // History asks for a scramble to be re-timed ("retry this scramble"). Solve stays mounted while
  // History is open, so this has to be an effect on the store rather than a read at init.
  $effect(() => {
    const r = store.retry;
    if (!r) return;
    scramble = r;
    store.retry = null;
  });
  // a new queue per puzzle: a 2x2 scramble must never be the one a 3x3 solve is timed against
  $effect(() => {
    const e = event;
    queue = new ScrambleQueue(e);
    scramble = 'Generating scramble…';
    queue.take().then((s) => {
      if (scramble.startsWith('Generating')) scramble = s;
    });
  });

  const solves = $derived(store.solves);
  const last = $derived(solves.at(-1));
  // the last solve's phase split (opt-in; absent on any solve timed with the setting off) and the
  // per-phase averages it is measured against
  const split = $derived(last?.splits?.length ? last.splits : []);
  // compared against solves split the same way: a two-mark solve is Cross · F2L · Rest, and its
  // "Rest" must not land in the OLL average of a four-phase solve
  const phaseAvg = $derived(phaseMeans(solves, 12, split.length));
  // a delta against one solve is always zero: it only means something from the second split solve on
  const comparable = $derived(solves.filter((x) => x.pen !== 'DNF' && x.splits?.length).length > 1);
  /** where the time went: the biggest phase of this solve that a trainer can take (never a Rest tail) */
  const worst = $derived(worstPhase(split));
  function drill(label: string) {
    if (label === 'Cross') { nav.drillMode = 'cross'; nav.go('drills'); return; }
    if (label === 'F2L' || label === 'OLL' || label === 'PLL') { nav.trainSet = label; nav.go('train'); }
  }
  // how the last solve compares with the session average (finished solves only)
  const vsAvg = $derived.by(() => {
    const done = solves.map(effective).filter(Number.isFinite);
    if (done.length < 2 || !last) return null;
    const t = effective(last);
    if (!Number.isFinite(t)) return null;
    const avg = mean(done) ?? 0;
    return t - avg;
  });
  let history = $state(false);
  /** The first-run nudge's one tap: turn the feature on, then show where the switch lives. */
  function enableSplits() {
    // turn it on and stay on the timer: the pad is where the thing you just switched on happens, and the
    // gesture is the stop tap, so there is nothing left to read in Settings before trying it
    store.update({ splits: true, splitNudgeSeen: true });
  }
  let walkIndex = $state(0);
  let undone = $state<{ solve: Solve; index: number } | null>(null);
  let undoT: ReturnType<typeof setTimeout> | undefined;
  const scrTokens = $derived(scramble.split(/\s+/).filter(Boolean));
  let sessions = $state(false);

  async function newScramble() {
    scramble = 'Generating scramble…';
    scramble = await queue.take();
  }
  async function finish(r: { ms: number; pen: Penalty; splits?: number[] }) {
    store.addSolve(r.ms, scramble, r.pen, r.splits);
    await newScramble();
  }
  // deleting is undoable for a few seconds, so a stray C does not cost you a solve
  function removeLast() {
    const list = store.solves;
    const newest = list.at(-1);
    if (!newest) return;
    // the undo index is a position in the whole solve list, not in this session
    const index = store.data.solves.findIndex((x) => x.id === newest.id);
    store.deleteLast();
    undone = { solve: newest, index };
    clearTimeout(undoT);
    undoT = setTimeout(() => (undone = null), 6000);
  }
  function undoDelete() {
    if (!undone) return;
    store.restoreSolve(undone.solve, undone.index);
    undone = null;
    clearTimeout(undoT);
  }
  const typing = (e: Event) => /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName);
  function onKey(e: KeyboardEvent) {
    if (typing(e) || history || sessions) return;
    if (store.timerRunning) return; // the timer owns the keyboard while it runs
    if (store.is(e, 'plus2')) store.setPenalty('+2');
    else if (store.is(e, 'dnf')) store.setPenalty('DNF');
    else if (store.is(e, 'deleteLast')) removeLast();
    else if (store.is(e, 'history')) history = true;
    else if (store.is(e, 'sessions')) sessions = true;
    else if (store.is(e, 'scramble')) newScramble();
  }
  // the walkthrough eats the space the timer needs on a desktop-sized window
  let wide = $state(false);
  $effect(() => {
    const m = matchMedia('(min-width:1100px)');
    const on = () => (wide = m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  });
  // app.css makes the 3D cube a desktop tool (display:none under 900px), so the control that brings it
  // back must not be offered where it cannot work
  const cubeOk = media('(min-width:900px)');

  // Back closes history / sessions first
  $effect(() => {
    if (history || sessions)
      return nav.onBack(() => {
        history = false;
        sessions = false;
        return true;
      });
  });
</script>

<svelte:window onkeydown={onKey} />

{#if sessions}<Sessions onClose={() => (sessions = false)} />
{:else if history}<History onBack={() => (history = false)} />
{:else}
  <main class="page wide solve fill">
    <h1 class="sr">Solve</h1>
    <div class="split">
      <div class="col solve-col">
        <div class="row sp">
          <button
            class="chip"
            style="color:inherit;cursor:pointer"
            onclick={() => {
              if (!store.timerRunning) sessions = true;
            }}
            aria-label="{EVENT_NAME[event]} · {store.session.name}. Open sessions">{EVENT_NAME[event]} ·
            <span class="chip-name">{store.session.name}</span> ▾</button
          >
          <button class="btn history-btn" aria-disabled={store.timerRunning}
            onclick={() => {
              if (store.timerRunning) nav.refuse('Stop the timer first');
              else history = true;
            }}>History · {solves.length}</button>
        </div>
        {#if store.shown('solve.scramble')}
          <div class="scr" aria-label="Scramble" aria-live="polite">
            {#key scramble}
              {#each scrTokens as t, idx (idx)}<span class:now={idx === walkIndex} style="--i:{idx}">{t}</span>{' '}{/each}
            {/key}
          </div>
        {/if}
        <div class="setup-row">
          <div class="seg" role="group" aria-label="Puzzle">
            {#each ['333', '222'] as e (e)}
              <button class:on={event === e} aria-pressed={event === e} onclick={() => store.setEvent(e as '333' | '222')}
                >{EVENT_NAME[e]}</button
              >
            {/each}
          </div>
          {#if store.shown('solve.scramble')}
            <button class="btn new-scramble" onclick={newScramble}>New scramble</button>
          {/if}
        </div>
        {#if event === '333' && store.shown('solve.cube') && !store.cubeHidden && scramble.includes(' ') && !scramble.startsWith('Generating')}
          <div class="card cube-panel" style="display:flex;justify-content:center">
            <ScrambleWalk
              size={wide ? 58 : 90}
              alg={scramble}
              autoplay={store.data.settings.walkAutoplay}
              speed={store.data.settings.walkSpeed}
              onIndex={(i) => (walkIndex = i)}
              onClose={() => (store.cubeHidden = true)}
            />
          </div>
        {:else if event === '333' && cubeOk.on}
          <button
            class="btn"
            style="align-self:center;min-height:0;padding:6px 12px;font-size:.8rem"
            onclick={() => (store.cubeHidden = false)}>Show the cube</button
          >
        {/if}
        {#if undone}
          <div class="card row sp" role="status" aria-live="polite" style="border-color:var(--am)">
            <span class="mu">Deleted {formatTime(undone.solve.ms)}</span>
            <button class="btn" onclick={undoDelete}>Undo</button>
          </div>
        {/if}
        <div class="timer-slot">
          {#if vsAvg != null}
            <span
              class="vs-avg"
              class:good={vsAvg < 0}
              class:bad={vsAvg >= 0}
            >
              <!-- the sign alone says better or worse but not against what -->
              <span class="mu" style="font-size:.62rem;letter-spacing:.04em">vs avg</span>
              {formatDelta(vsAvg)}
            </span>
          {/if}
          <TimerPad
            holdMs={store.data.settings.holdMs}
            tapStart={store.data.settings.tapStart}
            hideTime={store.data.settings.hideTime}
            inspection={store.data.settings.inspection}
            beeps={store.data.settings.beeps}
            shown={last ? effective(last) : null}
            cover={store.data.settings.coverOn}
            coverColor={store.data.settings.coverColor}
            splits={store.data.settings.splits === true && event === '333'}
            onfinish={finish}
          />
        </div>
        {#if !solves.length}
          <!-- the pad already says "Hold to start", then "Release!", then "Tap to stop": printing those
               three steps underneath it repeats what the screen is already showing -->
          <div class="empty" style="padding:0">
            <b>Ready for your first solve</b>
          </div>
        {/if}
        {#if store.shown('solve.penalties')}
          <div class="row pens" style="justify-content:center">
            <button
              class="btn"
              class:on={last?.pen === '+2'}
              aria-pressed={last?.pen === '+2'}
              disabled={!last || store.timerRunning}
              onclick={() => store.setPenalty('+2')}>+2</button
            >
            <button
              class="btn"
              class:on={last?.pen === 'DNF'}
              aria-pressed={last?.pen === 'DNF'}
              disabled={!last || store.timerRunning}
              onclick={() => store.setPenalty('DNF')}>DNF</button
            >
            <button class="btn" disabled={!last || store.timerRunning} onclick={removeLast}>Delete</button>
          </div>
        {/if}
        {#if split.length}
          <div class="card phases-card" aria-label="Phase splits for the last solve">
            <div class="phbar" aria-hidden="true">
              {#each split as ms, i (i)}<span style="flex:{ms};opacity:{1 - i * 0.19}"></span>{/each}
            </div>
            <div class="pc-row">
              <div class="phrow" style="grid-template-columns:repeat({split.length},minmax(0,1fr))">
                {#each split as ms, i (i)}
                  {@const avg = phaseAvg[i]}
                  {@const d = avg == null ? null : ms - avg}
                  <div>
                    <div class="ph-l">{phaseLabels(split.length)[i]}</div>
                    <b class="ph-t mono" class:worst={worst?.label === phaseLabels(split.length)[i]}>{formatTime(ms)}</b>
                    {#if comparable && d != null && Math.abs(d) >= 60}
                      <span class="ph-d mono" style="color:{d < 0 ? 'var(--good)' : 'var(--bad)'}">
                        {formatDelta(d)}
                      </span>
                    {/if}
                  </div>
                {/each}
              </div>
              {#if worst}
                <button class="btn pc-drill" onclick={() => drill(worst.label)}
                  aria-label="{worst.label} is {worst.share}% of this solve. Drill {worst.label}.">
                  <b>Drill {worst.label}</b><span>{worst.share}%</span>
                </button>
              {/if}
            </div>
          </div>
        {/if}
        <!-- The nudge disappeared the moment the session had one solve in it, so a user with any history
             never learned split timing existed. It now stays until a solve actually carries splits, and it
             explains the taps once splits are already on — that screen used to show nothing at all about the
             four taps that were waiting. -->
        {#if event === '333' && !solves.some((s) => s.splits?.length) && (store.data.settings.splits || (!solves.length && !store.data.settings.splitNudgeSeen))}
          <div class="card split-nudge">
            {#if store.data.settings.splits}
              <span class="sn-txt"
                ><b>Phase timing is on.</b><br />One tap each: CROSS → F2L → OLL → PLL, then once more to
                stop.</span
              >
            {:else}
              <span class="sn-txt"><b>Want the phase breakdown?</b><br />Cross · F2L · OLL · PLL, one tap each.</span>
              <button class="btn" aria-label="Turn on split timing" onclick={enableSplits}>Turn on</button>
            {/if}
          </div>
        {/if}
        <!-- Best/ao5/ao12 is the standing readout of the session, not a stand-in for the split card: it
             was inside the else of the nudge, so the first split solve removed the session stats from the
             screen — and on a phone the aside that repeats them is display:none, leaving the numbers gone
             for good. Both cards now render on their own terms. -->
        {#if store.shown('solve.stats')}
          <div class="card stats-dock stats-bar" role="group" aria-label="Session statistics">
            <div>
              <span class="mu">Best</span>
              {#key formatTime(best(solves))}<b class="mono num">{formatTime(best(solves))}</b>{/key}
            </div>
            <div>
              <span class="mu">ao5</span>
              {#key formatTime(averageOf(solves, 5))}<b class="mono num">{formatTime(averageOf(solves, 5))}</b>{/key}
            </div>
            <div>
              <span class="mu">ao12</span>
              {#key formatTime(averageOf(solves, 12))}<b class="mono num">{formatTime(averageOf(solves, 12))}</b>{/key}
            </div>
          </div>
        {/if}
      </div>
      <aside class="side" aria-label="Recent solves">
        {#if store.shown('solve.recent')}
          <Deltas times={solves.map(effective)} title="Recent solves" />
        {/if}
        <ShortcutsSide view="solve" inline />
      </aside>
    </div>
  </main>
{/if}
