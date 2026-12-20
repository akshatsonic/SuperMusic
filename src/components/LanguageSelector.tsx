import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n } from '../shared/i18n';
import type { LanguageSetting } from '../shared/types';
import { Card } from './ui';

interface LanguageSelectorProps {
  compact?: boolean;
  overlayStyle?: boolean;
}

export function LanguageSelector({
  compact = false,
  overlayStyle = false,
}: LanguageSelectorProps) {
  const { langSetting, setLanguage, t } = useI18n();

  if (overlayStyle) {
    return (
      <div className="sm-row">
        <div className="sm-row-text">
          <span className="sm-row-title">{t('languageLabel')}</span>
          {!compact && <span className="sm-row-sub">{t('languageSub')}</span>}
        </div>
        <select
          aria-label={t('languageLabel')}
          className="sm-select"
          value={langSetting}
          onChange={(e) => setLanguage(e.target.value as LanguageSetting)}
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <Card className="flex items-center justify-between gap-2 px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
          <Globe size={13} className="shrink-0 text-[var(--muted-foreground)]" />
          <span>{t('languageLabel')}</span>
        </div>
        {!compact && (
          <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
            {t('languageSub')}
          </p>
        )}
      </div>

      <select
        aria-label={t('languageLabel')}
        value={langSetting}
        onChange={(e) => setLanguage(e.target.value as LanguageSetting)}
        className="h-8 max-w-[160px] cursor-pointer rounded-[var(--radius-sm)] border border-[var(--input)] bg-[var(--secondary)] px-2.5 text-xs font-medium text-[var(--foreground)] transition-colors focus-visible:border-[var(--ring)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ring)]"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
    </Card>
  );
}
