// Accessibility audit in a real browser.
//
// The axe pass in src/app.test.ts runs in jsdom: no layout, so `color-contrast` is switched off there and
// overlap, clipping and focus order cannot be seen at all. src/lib/contrast.test.ts checks the token pairs.
// Neither one looks at the page the user actually gets. This does — axe-core against the built web app at
// desktop and phone size, on every screen, plus the two modal states (a Library case and a running session).
//
//   npm run build && npm run preview      (dist-web on :4173)
//   npm run audit:a11y
//
// Exits 1 when anything serious or critical is found, so it can sit in a gate; moderate and minor are printed
// and listed, not enforced.
import { createRequire } from 'node:module';
import { launch, BASE, sleep, clickText } from './browser.mjs';

const require = createRequire(import.meta.url);
const AXE = require.resolve('axe-core/axe.min.js');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];
const TABS = ['Solve', 'Train', 'Library', 'Drills', 'Settings'];
const SEVERITY = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const ENFORCED = new Set(['critical', 'serious']);

const findings = new Map(); // `rule|target` -> { impact, help, screens:Set }

async function audit(page, screen) {
  await page.addScriptTag({ path: AXE });
  const result = await page.evaluate(
    (tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }),
    TAGS,
  );
  for (const v of result.violations) {
    for (const n of v.nodes) {
      const target = n.target.join(' ');
      const key = `${v.id}|${target}`;
      const seen = findings.get(key) ?? { impact: v.impact ?? 'minor', help: v.help, summary: n.failureSummary?.split('\n').slice(-1)[0] ?? '', screens: new Set() };
      seen.screens.add(screen);
      findings.set(key, seen);
    }
  }

  // axe has no rule for this one: an element that says aria-live but is display:none, visibility:hidden or under
  // aria-hidden tells the accessibility tree nothing. The timer's announcements live in exactly such a .sr region,
  // so the check is one CSS line away from silencing the whole clock.
  const dead = await page.evaluate(() =>
    [...document.querySelectorAll('[aria-live]')]
      .filter((el) => {
        const cs = getComputedStyle(el);
        return cs.display === 'none' || cs.visibility === 'hidden' || !!el.closest('[aria-hidden="true"]');
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.className || '-'} [aria-live=${el.getAttribute('aria-live')}]`),
  );
  for (const where of dead) {
    const key = `live-region-hidden|${where}`;
    const seen = findings.get(key) ?? { impact: 'serious', help: 'A live region the accessibility tree cannot see announces nothing', summary: 'display:none, visibility:hidden or inside aria-hidden', screens: new Set() };
    seen.screens.add(screen);
    findings.set(key, seen);
  }

  return result.violations.length + dead.length;
}

const browser = await launch();
try {
  const page = await browser.newPage();

  for (const [w, h, isMobile, size] of [[1280, 950, false, 'desktop'], [360, 800, true, 'phone']]) {
    await page.setViewport({ width: w, height: h, isMobile, deviceScaleFactor: 1 });
    await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 60000 });
    await sleep(800);
    // the first-run intro is a screen of its own; get past it before auditing the app
    const onIntro = () => page.evaluate(() => [...document.querySelectorAll('button, label')].some((b) => /^(Next|Get started|Skip)/.test(b.textContent.trim())));
    for (let i = 0; i < 12 && (await onIntro()); i++) {
      for (const label of ['Next', 'Get started', 'Skip']) {
        await clickText(page, label).catch(() => {});
      }
      await sleep(250);
    }

    for (const tab of TABS) {
      await page.evaluate(
        (name) => [...document.querySelectorAll('nav[aria-label="Main"] button')].find((b) => b.textContent.trim().startsWith(name))?.click(),
        tab,
      );
      await sleep(700);
      await audit(page, `${size} ${tab}`);
    }

    // a Library case sheet: the densest state in the app, and the one a screen reader has to escape from
    await page.evaluate(() => {
      [...document.querySelectorAll('nav[aria-label="Main"] button')].find((b) => b.textContent.trim().startsWith('Library'))?.click();
    });
    await sleep(500);
    await page.evaluate(() => document.querySelector('.grid .cell')?.click());
    await sleep(500);
    await audit(page, `${size} Library case`);

    // a running session: the timer is the screen the whole app exists for
    await page.evaluate(() => {
      [...document.querySelectorAll('nav[aria-label="Main"] button')].find((b) => b.textContent.trim().startsWith('Train'))?.click();
    });
    await sleep(500);
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => document.querySelector('main .big-cta')?.click());
      await sleep(600);
      if (await page.evaluate(() => document.body.textContent.includes('End session'))) break;
    }
    await audit(page, `${size} Train session`);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'End session')?.click());
    await sleep(400);
  }
} finally {
  await browser.close();
}

const rows = [...findings.entries()]
  .map(([key, v]) => ({ rule: key.split('|')[0], target: key.slice(key.indexOf('|') + 1), ...v, screens: [...v.screens].sort() }))
  .sort((a, b) => SEVERITY[a.impact] - SEVERITY[b.impact] || a.rule.localeCompare(b.rule));

if (!rows.length) {
  console.log('a11y: no axe violations on any screen, desktop or phone.');
  process.exit(0);
}

console.log(`${rows.length} violation(s) across ${new Set(rows.map((r) => r.rule)).size} rule(s)\n`);
for (const r of rows) {
  console.log(`${r.impact.toUpperCase().padEnd(8)} ${r.rule}`);
  console.log(`         ${r.help}`);
  console.log(`         ${r.target}`);
  if (r.summary) console.log(`         ${r.summary}`);
  console.log(`         on: ${r.screens.join(', ')}`);
}

const blocking = rows.filter((r) => ENFORCED.has(r.impact));
const counts = Object.entries(SEVERITY)
  .map(([impact]) => `${impact} ${rows.filter((r) => r.impact === impact).length}`)
  .join(' · ');
console.log(`\n${counts}`);
if (blocking.length) {
  console.log(`\nFAILED: ${blocking.length} serious/critical violation(s).`);
  process.exit(1);
}
console.log('\npassed: nothing serious or critical (moderate and minor are listed above).');
