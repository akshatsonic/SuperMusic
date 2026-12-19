import type { UpdateInfo } from '../../shared/types';

export const GITHUB_RELEASES_LATEST_API =
  'https://api.github.com/repos/madireis/SuperMusic/releases/latest';
export const GITHUB_RELEASES_PAGE_URL =
  'https://github.com/madireis/SuperMusic/releases/latest';
export const UPDATE_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;

/**
 * Parses a semver-like version string (e.g. "v2.3.1", "2.3.0-beta.1")
 * into numeric major/minor/patch components.
 */
export function parseVersionParts(raw: string): number[] {
  const cleaned = raw
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0]
    ?.trim();
  if (!cleaned) return [0];
  return cleaned.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
}

/**
 * Returns true if `remoteVersion` is strictly newer than `currentVersion`.
 */
export function isNewerVersion(
  remoteVersion: string,
  currentVersion: string
): boolean {
  const remote = parseVersionParts(remoteVersion);
  const current = parseVersionParts(currentVersion);
  const len = Math.max(remote.length, current.length);
  for (let i = 0; i < len; i++) {
    const r = remote[i] ?? 0;
    const c = current[i] ?? 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

/**
 * Sanitizes a release URL so only official SuperMusic GitHub release URLs are accepted.
 */
export function sanitizeReleaseUrl(raw?: string | null): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (
      trimmed.startsWith('https://github.com/madireis/SuperMusic/releases')
    ) {
      return trimmed;
    }
  }
  return GITHUB_RELEASES_PAGE_URL;
}

export function hasPendingUpdate(info: UpdateInfo | null | undefined): boolean {
  if (!info?.latestVersion || !info?.currentVersion) return false;
  return isNewerVersion(info.latestVersion, info.currentVersion);
}
