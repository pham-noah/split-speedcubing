// Shared helper for the browser scripts. Point CHROME_PATH at Chrome/Chromium (CHROME_ARGS adds launch flags).
import puppeteer from 'puppeteer-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Some of these machines have no installed Chrome at all and only Playwright's browser cache, so
// CHROME_PATH on every run is friction that hides the real failure. Take the newest chromium-* the
// cache holds instead; a system Chrome, when there is one, is still tried first.
function cachedChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter(Boolean);
  for (const root of roots) {
    let entries;
    try {
      entries = readdirSync(root);
    } catch {
      continue;
    }
    const builds = entries.filter((e) => /^chromium-\d+$/.test(e)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const build of builds) {
      for (const rel of ['chrome-win64/chrome.exe', 'chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
        const path = join(root, build, rel);
        if (existsSync(path)) return path;
      }
    }
  }
  return null;
}

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  cachedChromium(),
].filter(Boolean);

export async function launch() {
  const executablePath = CANDIDATES.find(p => existsSync(p));
  if (!executablePath) throw new Error('Set CHROME_PATH to a Chrome or Chromium executable.');
  const args = ['--no-sandbox', ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : [])];
  return puppeteer.launch({ executablePath, args, headless: 'shell' });
}
export const BASE = process.env.BASE_URL ?? 'http://localhost:4173/';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
// Clicking a thing the app has not drawn yet is a race, not a finding: a route is a lazy chunk, and a
// fixed sleep in the caller is a guess at how long the machine takes. Wait for the element instead,
// and only then report it missing.
export const clickText = async (page, text, sel = 'button, label', ms = 5000) => {
  const until = Date.now() + ms;
  for (;;) {
    const ok = await page.evaluate((t, s) => {
      const el = [...document.querySelectorAll(s)].find(b => b.textContent.trim().startsWith(t));
      if (!el) return false;
      el.click();
      return true;
    }, text, sel);
    if (ok) return;
    if (Date.now() > until) throw new Error('no element: ' + text);
    await sleep(100);
  }
};
export async function seedData(page, json) {
  // schema v3: settings in kv['app'], each solve its own record in 'solves', each card its own in 'cards'.
  // Opening at 2 was a downgrade error the moment the app started writing v3 — `npm run seed` and the
  // store screenshots have been broken since; the version here has to track index.ts's DB_VERSION.
  await page.evaluate(async j => new Promise((res, rej) => {
    const r = indexedDB.open('cube-trainer', 3);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('solves')) db.createObjectStore('solves', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('cards')) db.createObjectStore('cards', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      const db = r.result;
      const { solves, cards, ...meta } = JSON.parse(j);
      const tx = db.transaction(['kv', 'solves', 'cards'], 'readwrite');
      tx.objectStore('kv').put(meta, 'app');
      const store = tx.objectStore('solves');
      for (const s of solves ?? []) store.put(s);
      const cs = tx.objectStore('cards');
      for (const [id, card] of Object.entries(cards ?? {})) cs.put({ ...card, id });
      tx.oncomplete = () => { db.close(); res(); };
      tx.onerror = () => rej(tx.error);
    };
    r.onerror = () => rej(r.error);
  }), json);
}
