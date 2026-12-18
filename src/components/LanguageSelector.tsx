import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n } from '../shared/i18n';
import type { LanguageSetting } from '../shared/types';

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
    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
          <Globe size={13} className="text-violet-300" />
          <span>{t('languageLabel')}</span>
        </div>
        {!compact && (
          <p className="mt-0.5 text-[10.5px] text-white/55">
            {t('languageSub')}
          </p>
        )}
      </div>

      <select
        aria-label={t('languageLabel')}
        value={langSetting}
        onChange={(e) => setLanguage(e.target.value as LanguageSetting)}
        className="max-w-[165px] cursor-pointer rounded-lg border border-white/15 bg-[#12121d] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-violet-400 focus:outline-none"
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
