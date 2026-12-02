export const REPO = 'pham-noah/split-speedcubing';

export interface Release {
  version: string;
  url: string;
  size: number;
  notes: string;
  page: string;
  name: string;
}

export type Check =
  | { kind: 'found'; release: Release }
  | { kind: 'current' }
  | { kind: 'unavailable' }
  | { kind: 'failed' };

interface Asset {
  name: string;
  url: string;
  size: number;
}

const semver = (text: string): number[] | null => {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};

export function isNewer(candidate: string, current: string): boolean {
  const a = semver(candidate);
  const b = semver(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

export function pickAsset(assets: Asset[], kind: 'web' | 'android' | 'desktop'): Asset | null {
  const withExt = (ext: string) => assets.filter(a => a.name.toLowerCase().endsWith(ext) && a.url);
  if (kind === 'android') {
    const apks = withExt('.apk');
    // The GitHub build is the one that can check for itself, so a phone already on it should be pointed
    // at that APK rather than at the store build, which would quietly lose the check.
    return apks.find(a => /arm64/i.test(a.name)) ?? apks.find(a => !/store/i.test(a.name)) ?? apks[0] ?? null;
  }
  if (kind === 'desktop') {
    const exe = withExt('.exe').find(a => /setup/i.test(a.name)) ?? withExt('.exe')[0];
    return exe ?? withExt('.msi')[0] ?? null;
  }
  return null;
}

export function releaseFrom(json: unknown, currentVersion: string, kind: 'web' | 'android' | 'desktop'): Check {
  if (!json || typeof json !== 'object') return { kind: 'failed' };
  const o = json as Record<string, unknown>;
  const version = String(o.tag_name ?? '').replace(/^v/, '').trim();
  if (!version) return { kind: 'failed' };
  if (!isNewer(version, currentVersion)) return { kind: 'current' };
  const assets = Array.isArray(o.assets)
    ? o.assets
        .map(a => a as Record<string, unknown>)
        .map(a => ({ name: String(a.name ?? ''), url: String(a.browser_download_url ?? ''), size: Number(a.size ?? 0) }))
    : [];
  const asset = pickAsset(assets, kind);
  if (!asset) return { kind: 'current' };
  return {
    kind: 'found',
    release: {
      version,
      url: asset.url,
      size: asset.size,
      name: asset.name,
      notes: String(o.body ?? ''),
      page: String(o.html_url ?? ''),
    },
  };
}

export async function look(currentVersion: string, kind: 'web' | 'android' | 'desktop', timeoutMs = 8000): Promise<Check> {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      // a deadline, not a controller plus a timer to clean up: the signal owns its own clock
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
    // 404/403: a private repo looks like this from an anonymous request, which is not a network fault
    if (r.status === 404 || r.status === 403) return { kind: 'unavailable' };
    if (!r.ok) return { kind: 'failed' };
    return releaseFrom(await r.json(), currentVersion, kind);
  } catch {
    // offline, or the deadline fired (a TimeoutError, not an AbortError): both are "no answer"
    return { kind: 'failed' };
  }
}

export function issueUrl(version: string, kind: string, screen?: string): string {
  const body = [
    '**What happened**',
    '',
    '',
    '**What you expected**',
    '',
    '',
    '---',
    `Split ${version} · ${kind}${screen ? ` · ${screen}` : ''}`,
  ].join('\n');
  const title = `[${version}/${kind}] `;
  return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export const issuesUrl = `https://github.com/${REPO}/issues`;
