import type { ListeningStats, SuperMusicSettings } from './types';

export const DEVELOPER_EMAIL = 'championabood10@gmail.com';

// Fill in the 32-char Chrome Web Store ID after publishing the initial bundle.
export const CWS_EXTENSION_ID = '';
export const GITHUB_REPO_URL = 'https://github.com/madireis/SuperMusic';

/**
 * Returns the Chrome Web Store review URL once published, or Chrome Web Store search.
 */
export function getChromeWebStoreReviewUrl(): string {
  if (CWS_EXTENSION_ID) {
    return `https://chromewebstore.google.com/detail/${CWS_EXTENSION_ID}/reviews`;
  }
  return 'https://chromewebstore.google.com/search/SuperMusic%20YouTube%20Music';
}

/**
 * Builds a pre-filled mailto link for collaborations or bug reports.
 */
export function getMailtoUrl(kind: 'collab' | 'issue', version = '2.2.0'): string {
  const subject =
    kind === 'collab'
      ? `SuperMusic v${version} — Collaboration / Partnership`
      : `SuperMusic v${version} — Bug Report / Issue`;
  const body =
    kind === 'collab'
      ? 'Hi Abood,\n\nI would like to collaborate with you on SuperMusic:\n\n'
      : 'Hi Abood,\n\nI found an issue in SuperMusic:\n- Browser:\n- What happened:\n\n';
  return `mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Shows the one-time soft review prompt strictly after real music playback
 * (at least 3 completed tracks or 3 minutes listened) and onboarding completion.
 */
export function shouldShowReviewPrompt(
  settings: SuperMusicSettings,
  stats: ListeningStats,
  nowMs = Date.now()
): boolean {
  const rp = settings.utilities.reviewPrompt;
  if (rp.dismissedOrRated) return false;
  if (!settings.utilities.onboardingCompleted) return false;
  if (rp.snoozeUntil && nowMs < rp.snoozeUntil) return false;
  return stats.totalPlays >= 3 || stats.totalSeconds >= 180;
}
