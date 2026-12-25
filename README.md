<p align="center">
<img alt="Split on a laptop: the Solve screen, a 3x3 scramble above the timer, 11.53 in the middle, Best 10.08 · ao5 11.20 · ao12 11.58 along the foot, a Recent solves table on the right above that screen's shortcuts." src="docs/readme/cover.png" width="100%">
</p>

<p align="center">
<b>A speedcubing timer that keeps everything on the device: no account, no backend, no tracking.</b><br>
Times 3x3 and 2x2 with inspection, WCA penalties and a session of their own; trains 591 last-layer and F2L<br>
cases with recognition and execution timing, FSRS scheduling, and diagrams drawn from the algorithms themselves.<br>
One Svelte 5 + TypeScript codebase, three shells: Android, desktop, browser/PWA.
</p>

<p align="center">
<a href="https://github.com/pham-noah/split-speedcubing/releases/latest"><img alt="Latest release" src="docs/readme/badge-release.svg"></a>
<img alt="Android, desktop and web" src="docs/readme/badge-platform.svg">
<img alt="854 tests passing" src="docs/readme/badge-tests.svg">
<a href="LICENSE"><img alt="GPL-3.0-or-later" src="docs/readme/badge-licence.svg"></a>
<img alt="No account, no telemetry" src="docs/readme/badge-privacy.svg">
<a href="https://discord.gg/tz42eZyNtD"><img alt="Discord" src="https://img.shields.io/badge/Discord-join-5865F2?style=flat&labelColor=555&logo=discord&logoColor=white"></a>
</p>

<p align="center">
<a href="https://github.com/pham-noah/split-speedcubing/releases/latest/download/Split-0.11.0-android.apk"><img alt="Download Split 0.11.0 for Android — 5.1 MB" src="docs/readme/button-android.svg"></a>
<a href="https://github.com/pham-noah/split-speedcubing/releases/latest"><img alt="Download Split 0.11.0 for desktop" src="docs/readme/button-desktop.svg"></a>
<br>
<sub>Free software under the GPL. Made by one person — <a href="https://discord.gg/tz42eZyNtD">the Discord</a> is where questions, bug reports and release news go.</sub>
</p>

| **The clock is the point** | **The trainer remembers** | **Nothing phones home** |
| --- | --- | --- |
| Hold to start, release to stop. Inspection warns at 8 s and 12 s, +2 at 15, DNF at 17. Turn splits on and the tap that would stop becomes a phase mark, so a solve reads Cross · F2L · OLL · PLL. | Today says what is due and what is new, and rates recognition against execution. Scheduling is FSRS over per-case stability, aimed at the recall rate you set. | No account, no backend, no telemetry. The GitHub build asks the network for one thing only, an opt-in update check; the store build does not even declare that. |

<p align="center">
<img src="docs/readme/shot-solve.png" width="29%" alt="The timer on a phone: a two-line scramble, 11.53 with a versus-average pill beside it, the round Hold to start pad, +2 / DNF / Delete, and Best 10.08 · ao5 11.20 · ao12 11.58 along the foot above the tab bar.">
<img src="docs/readme/shot-today.png" width="29%" alt="Today on a phone: 5 cases due with 8 new available and a Start review button, this week's recognition 1.83 s and execution 2.81 s, last 30 days of 54 solves and 78 training attempts, and a progress list of the four sets with their counts.">
<img src="docs/readme/shot-library.png" width="29%" alt="The PLL library on a phone: All / New / Learning / Mastered / Due chips, a search field, the line 5 mastered · 8 learning · 8 new · 5 due now, and 21 case tiles drawn with their arrows, mastered ones outlined solid green and new ones dashed.">
</p>

<p align="center"><sub><b>Left:</b> the timer. <b>Middle:</b> what is due today. <b>Right:</b> the PLL library, each case drawn from its own
algorithm. All three are screenshots of the built app at 390×844 with a demo session seeded — the same pipeline that makes
the store listings.</sub></p>

## What it does

- **Solve.** Hold to start, optional 15 s inspection, penalties, best/ao5/ao12, sessions with their own history, undoable
  deletes, a scramble cube you can play back.
- **Splits (opt-in).** A solve reads Cross · F2L · OLL · PLL, each phase against your last twelve, kept on the solve and
  totalled on History. The longest phase is one button from the set that trains it.
- **2x2.** A puzzle switch on the timer. Each puzzle has its own sessions, random-state scrambles and history, so the two
  never mix averages.
- **Train.** Today (due, new, week averages, weak spots, lapses), then per-set drills with recognition and execution timing,
  attempt grading and FSRS scheduling.
- **Library.** 591 cases — PLL 21, OLL 57, F2L 41 across four slots, ZBLL 472 — with several algorithms each, your default,
  your own additions (machine-checked) and per-algorithm stats. Mastery is shown by border thickness first, colour second.
- **Drills.** Cross, 2-look OLL, 2-look PLL, BLD memo.
- **History.** Best, mean, spread, best ao5/ao12/ao50/ao100, a 50-solve chart and every solve, 200 rows at a time with
  *Show older* paging back through a session of any length.
- **Import / export.** csTimer, CubeDesk, CSV and plain time lists come in; Settings → Data writes the history back out in
  csTimer's own file shape, so leaving is a round trip rather than a one-way door.
- **Keyboard and offline.** 26 named, rebindable commands, arrows that walk the screen by position, and a web build whose
  worker caches the app, the fonts and the scrambles.

<details>
<summary><b>Every feature in detail</b></summary>

**Solve.** Hold the pad to start, release to stop. Inspection warns at 8 s and 12 s, +2 at 15 s, DNF at 17 s. Penalties,
best/ao5/ao12 in the foot bar, sessions each with their own history and scramble, deletes that can be undone, and a
scramble cube you can play through before you start.

**Splits.** `Solve.splits` is an array of segment lengths, so a solve reads Cross · F2L · OLL · PLL with each segment
measured against your last twelve. The stop gesture is the mark: the tap that would stop the clock ends the phase instead,
four phases cost three marks and the fourth tap stops the solve exactly like a normal stop. A mistimed mark is undoable
while the clock runs and clearable from History. The phase that took the longest is one button from the set that trains it
— `worstPhase()` never names Rest, because Rest trains nothing.

**Train.** Today opens with what is due, what is new, the week's recognition and execution averages, the last 30 days and a
progress list per set. Drills time the two halves separately: recognition until you say the cases, execution until the cube
is solved, and each attempt is graded (again / hard / good / easy) into FSRS.

**Library.** Each set is a grid of cases. A case is drawn by the simulator applying its inverse algorithm, so the picture
matches the text — including your own edits. Case state encodes by thickness first (1 px solid mastered, 2 px solid
learning, 2 px dashed new), hue second, so colour is never the only cue. F2L lists its 41 cases once and rotates them
across front-right, front-left, back-left, back-right; ZBLL lists its 472 filtered by the seven subsets.

<img alt="The PLL library on a laptop: 21 case tiles with drawn diagrams and their codes, the line 5 mastered · 8 learning · 8 new · 5 due now above them, and a right rail that opens a case's attempts." src="docs/readme/library-desktop.png" width="100%">

**History.** Best, mean, spread, best ao5/ao12/ao50/ao100, a 50-solve chart, and every solve 200 rows at a time. Each row
carries its previous solve, its ao5 and its ao12; a split solve expands into its phases.

**Import.** csTimer, CubeDesk, CSV and plain time lists. Files over 5 MB are refused rather than parsed on the main thread,
other puzzles are skipped with a note, and duplicate solves are skipped by time + scramble + date.

**Settings.** Three themes, text size to 130 %, hold time, inspection on or off, split timing, recall target, personalised
scheduling, backup export and restore, and per-panel screen layout.

**Accessibility.** Labelled landmarks, one live region narrating the timer ("Ready, release to start" / "Timer running" /
"Time 1.25" / "Too short, not saved"), a focus trap on the intro and reduced motion honoured everywhere. `npm run audit:a11y`
walks every screen at phone and desktop size in a real Chrome; see the limits below for what an audit is not.

</details>

## Install

**Android, from this page.** [Download `Split-0.11.0-android.apk`](https://github.com/pham-noah/split-speedcubing/releases/latest/download/Split-0.11.0-android.apk)
(5.1 MB) and open it; Android asks you to allow installs from the browser once. This is the build with the opt-in update
check.

**Android, from a store.** The `store` flavour is the same app and installs over the other one; it adds no network
permission at all and gets its updates from the store instead. The latest one is attached to each release as
`Split-<version>-store.apk`.

**Desktop.** Windows `Split_0.11.0_x64-setup.exe` (2.6 MB) or `.msi` (3.6 MB), macOS `.dmg` (4.1 MB), Linux `.deb` /
`.rpm` (4.7 MB) or the `.AppImage` (79.3 MB). All of them on the
[releases page](https://github.com/pham-noah/split-speedcubing/releases/latest) — the sizes are the files attached to
0.11.0.

**Browser.** Serve `dist-web/` and install it from the tab; the worker caches the app, the fonts and the scrambles.

> **Releases on this repository are the only builds signed with the release key.** The update check reads
> `api.github.com` for the newest release here and nothing else.

<details>
<summary><b>Run the checks</b></summary>

```bash
npm install
npm run gate             # version, lint, types and the unit suite — one command, ~30 s
npm test                 # 855 tests in 29 files (854 pass, 1 skipped)
npm run check            # svelte-check: types
npm run lint             # eslint, which also enforces the platform seam
npm run version:check    # package.json, Cargo.toml, tauri.conf.json, build.gradle and CHANGELOG agree
```

The two suites that drive a real Chrome need a build served and a browser to drive:

```bash
npm run build:web && npm run preview     # :4173, in another terminal
CHROME_PATH=<a Chrome> npm run e2e       # 55 checks; the offline build adds three, for 58
CHROME_PATH=<a Chrome> npm run e2e:offline
npm run audit:a11y                       # axe-core over every screen, phone and desktop, fails on serious
```

`npm run e2e` does not start a server. If no Chrome is installed, `npx @puppeteer/browsers install chrome@stable` prints
one to pass in `CHROME_PATH`; the scripts pick a Playwright cache build when they can find one. Firefox will not do:
the scripts drive Chrome through puppeteer-core. CI runs lint, unit, e2e and an Android debug build on every push, as four
independent jobs.

</details>

<details>
<summary><b>Build from source</b></summary>

Needs Node 20+ and, per target, Android Studio (SDK + JDK 17+) or Rust with the Tauri prerequisites.

```bash
npm run dev             # http://localhost:5173
npm run build:web       # dist-web/       PWA + service worker
npm run build:android   # dist-android/   then copied into android/
npm run build:desktop   # dist-desktop/   what Tauri packages

npm run android:store   # flavour store  → android/app/build/outputs/apk/store/release/
npm run android:github  # flavour github → android/app/build/outputs/apk/github/release/
npm run desktop:build   # installers in src-tauri/target/release/bundle/
```

**Release signing.** `android/app/build.gradle` reads `android/keystore.properties` (gitignored) and signs with
`android/app/split-release.jks`. Back both up permanently: lose the key and nobody who installed the app can be updated
again. Without the properties file a release build falls back to the debug key, which still builds but cannot be updated
in place. `docs/fdroid/com.noah.split.yml` is the F-Droid inclusion template; `docs/RELEASING.md` is the release checklist.

Icons and the splash come from `scripts/make-icons.py` (`npm run icons`).

</details>

## Under the hood

<details>
<summary><b>Three builds, one seam</b></summary>

`vite --mode <target>` swaps the adapter in `src/lib/platform/` through a `$platform` alias, and eslint refuses a
`@capacitor/*` or `@tauri-apps/*` import anywhere else, so no shell's dependencies reach another shell's bundle. What a
shell cannot do is hidden (`platform.caps.*`), never disabled.

| Capability | web | android | desktop |
| --- | --- | --- | --- |
| Hardware Back | – | Capacitor `backButton` | – |
| Service worker | yes | no | no |
| Release check | – | GitHub build only | yes |
| Fullscreen | – | – | F11, or the button in Settings |

Saving and restoring a backup is the same anchor + `<input>` in all three.

`aapt2 dump badging` on 0.11.0 is what the permission claim rests on: the GitHub build lists `INTERNET` and the store
build does not. Both declare `REQUEST_INSTALL_PACKAGES` (it arrives with the merged manifest, and lets a build install its
own update) and androidx's signature-level receiver permission — so the store build adds no capability, rather than
literally declaring nothing.

</details>

<details>
<summary><b>How it works</b></summary>

- **Diagrams** are drawn, not handmade: the simulator applies a case's inverse algorithm to a solved cube, so a diagram
  always matches its algorithm, including your own edits.
- **Trainer scrambles** are that inverse plus a random AUF, so you meet each case from different angles.
- **Scheduling** is FSRS (`ts-fsrs`) over per-case stability and difficulty, aiming at the recall rate set in Settings
  (80–95 %, default 90 %). `fsrs-optimize.ts` fits the parameters to your own history and keeps them only if they predict
  held-out cases better; that replay runs in a worker (`fsrs-worker.ts`), falling back to the main thread where there is none.
- **Storage** is IndexedDB behind one interface: settings, sessions and the drill log in one record, and every solve and
  every case in their own store, so a solve (its phase split included) writes one entry and a graded case writes one case.
  A save copies only what changed: at 10 000 solves that is 14 ms instead of 960 ms per save. Older databases migrate on
  read; `normalize()` is the only place a backup file is trusted.
- **Timer scrambles** are cubing.js random-state scrambles, loaded on demand in a worker, with a random-move fallback when
  that load fails or takes more than 8 s.
- **Updates** are opt-in, off by default, and carry no device id: one request to `api.github.com` for the newest release,
  then a version and a link. Nothing is downloaded or installed, and the desktop CSP allows exactly
  `connect-src https://api.github.com` for it. Links leave the app rather than replacing it — the system browser on
  desktop through the opener plugin's URL scope, a Custom Tabs intent on Android — and a shell that refuses shows the URL
  instead of failing silently.

</details>

<details>
<summary><b>Keyboard — 26 commands, all rebindable</b></summary>

| Screen | Command | Default |
| --- | --- | --- |
| Everywhere | Start / stop the timer | <kbd>Space</kbd> |
| Everywhere | Go back / close | <kbd>Esc</kbd> |
| Everywhere | Go to Solve · Train · Library · Drills · Settings | <kbd>3</kbd> <kbd>1</kbd> <kbd>2</kbd> <kbd>4</kbd> <kbd>5</kbd> |
| Everywhere | Show / hide the scramble cube | <kbd>End</kbd> |
| Everywhere | Previous / next tab | <kbd>Q</kbd> <kbd>E</kbd> |
| Solve | +2 on the last solve | <kbd>Z</kbd> or <kbd>P</kbd> |
| Solve | DNF on the last solve | <kbd>X</kbd> |
| Solve | Delete the last solve | <kbd>C</kbd> |
| Solve | Open history / sessions | <kbd>D</kbd> <kbd>A</kbd> |
| Solve | New scramble | <kbd>S</kbd> or <kbd>W</kbd> |
| Solve | Mark a phase split (while solving) | <kbd>/</kbd> |
| Train | Next case, previous / next set, training history | <kbd>W</kbd> <kbd>A</kbd> <kbd>D</kbd> <kbd>S</kbd> |
| Library | Type a case code, previous / next set | <kbd>F</kbd> <kbd>A</kbd> <kbd>D</kbd> |
| Drills | Next drill scramble, one look / two look | <kbd>W</kbd> or <kbd>S</kbd>, <kbd>F</kbd> |

Arrow keys walk the screen by position. Android Back and <kbd>Esc</kbd> close the top-most thing first; on the timer screen
they stop and discard the solve that is running, and no other key leaves a live solve behind.

</details>

<details>
<summary><b>Layout</b></summary>

```
src/lib/core/      pure and tested, no DOM: cube.ts (simulator), alg, stats, srs (FSRS), scramble,
                   importers, hints, shortcuts, targets, twolook, update
src/lib/data/      PLL, OLL, F2L, ZBLL and 2-look tables — generated and validated, never hand-written
src/lib/platform/  web.ts, android.ts, desktop.ts, dom.ts, types.ts — the only place a shell is touched
src/lib/storage/   Storage interface + IndexedDB / memory, and model.ts, the one trust boundary
src/lib/ui/        TimerPad, CaseDiagram, CaseCube, ScrambleWalk, panels
src/views/         Solve, Train, Library, Drills, Settings
src/lib/store.svelte.ts   the single app store (runes)
```

</details>

<details>
<summary><b>Algorithm data</b></summary>

F2L, PLL, OLL and ZBLL come from [SpeedCubeDB](https://speedcubedb.com) with its numbering and grouping, so "F2L 23" means
the case in the tutorial you are watching, and each case defaults to the algorithm that page lists first. 714 entries ship
in all: 21 PLL, 57 OLL, 41 F2L across four slots, 472 ZBLL. Every line is re-checked by the simulator before it is written:
it must keep F2L solved, solve its own case, and leave the cases distinct up to AUF. Generators are `scripts/gen-*-scdb.ts`;
a pasted list still works, and a line that names a case adds to it instead of making a duplicate. ZBLL is 472 cases rather
than the 493 usually quoted because the 21 PLL cases are their own set here.

</details>

## Known limits

- Algorithms are machine-checked starting points, not a claim about what you like executing. Swap the default per case in
  the Library.
- Not yet used on a real phone for a full session, and no TalkBack pass on a device. `npm run audit:a11y` runs axe-core in
  a real Chrome on every screen at phone and desktop size — roles, names, contrast, label-in-name — but a screen reader
  speaking the timer is not the same test as an audit of the tree.
- Personalising the schedule is a few seconds of work, not an instant: 3.1 s for 2 512 usable reviews in Chrome. It runs off
  the UI thread, and the worst frame measured during that run was 100 ms, so the timer keeps running but a phone will feel it.
- Phase splits are marked by hand, so a phase is only as accurate as the tap that ended it: they are for finding where the
  time goes, not for judging a solve. And every way of marking costs you the hand that does it — a tap, a volume key or
  `/` are the same price, because both hands are on the cube. Keeping both hands on it means a separate input: the split
  command is rebindable, so a Bluetooth foot switch or a second keyboard on the floor works today, and is why no
  phone-specific input is offered for it.
- csTimer and CubeDesk are the only importers read from the other app's own code rather than guessed: csTimer is covered by
  a file cstimer.net wrote (`src/lib/core/fixtures/cstimer-export.json`), CubeDesk by its export/import source, because
  cubedesk.io keeps export behind an account. The csTimer export is written the same way; it is not claimed to carry
  anything csTimer keeps outside a session.
- The trainer covers 3x3 last-layer and F2L cases only. A 2x2 session times solves and keeps its own statistics, but the
  PBL/OLL tables for 2x2 are in the repo and not yet exposed in the UI.

## Licence

Copyright (C) 2026 Noah Pham. Split is free software under the **GNU GPL v3 or later** (SPDX: `GPL-3.0-or-later`), with no
warranty; see `LICENSE`. Bundled third-party packages are GPL-compatible and listed in `THIRD_PARTY_LICENSES.md`.
