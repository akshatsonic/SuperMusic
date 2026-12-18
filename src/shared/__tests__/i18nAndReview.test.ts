import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, DEFAULT_STATS } from '../defaults';
import {
  EN_STRINGS,
  SUPPORTED_LANGUAGES,
  isRtlLocale,
  resolveLocale,
  translate,
  type TranslationKey,
} from '../i18n';
import {
  DEVELOPER_EMAIL,
  getMailtoUrl,
  shouldShowReviewPrompt,
} from '../links';

describe('i18n and localization', () => {
  it('resolves browser locales, Chinese script variants, RTL scripts, and safe fallbacks', () => {
    expect(resolveLocale('auto', 'tr-TR')).toBe('tr');
    expect(resolveLocale('auto', 'ar-SA')).toBe('ar');
    expect(resolveLocale('auto', 'zh-TW')).toBe('zh_TW');
    expect(resolveLocale('auto', 'zh-CN')).toBe('zh_CN');
    expect(resolveLocale('auto', 'pt-PT')).toBe('pt_BR');
    expect(resolveLocale('auto', 'xx-YY')).toBe('en');
    expect(resolveLocale('ja', 'en-US')).toBe('ja');

    expect(isRtlLocale('ar')).toBe(true);
    expect(isRtlLocale('fa')).toBe(true);
    expect(isRtlLocale('he')).toBe(true);
    expect(isRtlLocale('en')).toBe(false);
    expect(isRtlLocale('tr')).toBe(false);
  });

  it('provides non-empty translations for all supported locales across every key', () => {
    const keys = Object.keys(EN_STRINGS) as TranslationKey[];
    const explicitLocales = SUPPORTED_LANGUAGES.filter(
      (l) => l.code !== 'auto'
    );
    expect(explicitLocales.length).toBeGreaterThanOrEqual(22);

    for (const lang of explicitLocales) {
      if (lang.code === 'auto') continue;
      for (const key of keys) {
        const val = translate(lang.code, key);
        expect(typeof val).toBe('string');
        expect(val.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe('review prompt & developer links', () => {
  it('exposes valid mailto links for championabood10@gmail.com', () => {
    expect(DEVELOPER_EMAIL).toBe('championabood10@gmail.com');
    const collab = getMailtoUrl('collab');
    const issue = getMailtoUrl('issue');
    expect(collab).toContain('mailto:championabood10@gmail.com');
    expect(collab).toContain('Collaboration');
    expect(issue).toContain('mailto:championabood10@gmail.com');
    expect(issue).toContain('Bug');
  });

  it('shows the one-time review prompt only after onboarding + real listening usage', () => {
    const baseSettings = structuredClone(DEFAULT_SETTINGS);
    const baseStats = structuredClone(DEFAULT_STATS);

    // Not shown before onboarding completes
    expect(shouldShowReviewPrompt(baseSettings, { ...baseStats, totalPlays: 5 })).toBe(false);

    // Not shown right after onboarding with only 1 short track
    baseSettings.utilities.onboardingCompleted = true;
    expect(
      shouldShowReviewPrompt(baseSettings, {
        ...baseStats,
        totalPlays: 1,
        totalSeconds: 45,
      })
    ).toBe(false);

    // Shown cleanly once user plays >= 3 tracks or listens >= 3 minutes
    expect(
      shouldShowReviewPrompt(baseSettings, {
        ...baseStats,
        totalPlays: 3,
        totalSeconds: 90,
      })
    ).toBe(true);
    expect(
      shouldShowReviewPrompt(baseSettings, {
        ...baseStats,
        totalPlays: 1,
        totalSeconds: 185,
      })
    ).toBe(true);

    // Hidden while snoozed
    const now = 1_700_000_000_000;
    baseSettings.utilities.reviewPrompt.snoozeUntil = now + 60_000;
    expect(
      shouldShowReviewPrompt(
        baseSettings,
        { ...baseStats, totalPlays: 5 },
        now
      )
    ).toBe(false);

    // Permanently hidden once dismissed/rated
    baseSettings.utilities.reviewPrompt.snoozeUntil = null;
    baseSettings.utilities.reviewPrompt.dismissedOrRated = true;
    expect(
      shouldShowReviewPrompt(
        baseSettings,
        { ...baseStats, totalPlays: 10 },
        now
      )
    ).toBe(false);
  });
});
