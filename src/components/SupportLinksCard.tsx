import { useState } from 'react';
import { Bug, Check, Copy, Handshake, Mail, Star } from 'lucide-react';
import { useI18n } from '../shared/i18n';
import {
  DEVELOPER_EMAIL,
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
} from '../shared/links';
import { useSuperMusicStore } from '../shared/store';

interface SupportLinksCardProps {
  overlayStyle?: boolean;
}

export function SupportLinksCard({
  overlayStyle = false,
}: SupportLinksCardProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);
  const reviewPrompt = useSuperMusicStore(
    (s) => s.settings.utilities.reviewPrompt
  );

  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleRate = () => {
    updateUtilities({
      reviewPrompt: { ...reviewPrompt, dismissedOrRated: true },
    });
    openExternal(getChromeWebStoreReviewUrl());
  };

  const copyEmail = () => {
    void navigator.clipboard?.writeText(DEVELOPER_EMAIL);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (overlayStyle) {
    return (
      <div className="sm-support-card">
        <div className="sm-section-label">{t('supportTitle')}</div>
        <p className="sm-support-sub">{t('supportDesc')}</p>

        <div className="sm-support-grid">
          <button
            type="button"
            className="sm-support-btn sm-support-btn--star"
            onClick={handleRate}
          >
            <Star size={13} />
            <span>{t('rateUsBtn')}</span>
          </button>

          <button
            type="button"
            className="sm-support-btn"
            onClick={() => openExternal(getMailtoUrl('issue'))}
          >
            <Bug size={13} />
            <span>{t('reportIssueBtn')}</span>
          </button>

          <button
            type="button"
            className="sm-support-btn"
            onClick={() => openExternal(getMailtoUrl('collab'))}
          >
            <Handshake size={13} />
            <span>{t('collabBtn')}</span>
          </button>
        </div>

        <button
          type="button"
          className="sm-email-pill"
          onClick={copyEmail}
          title={t('copyEmailBtn')}
        >
          <Mail size={12} />
          <span>{DEVELOPER_EMAIL}</span>
          <span className="sm-email-copy">
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? t('emailCopied') : t('copyEmailBtn')}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <div>
        <div className="text-xs font-bold text-white">{t('supportTitle')}</div>
        <p className="mt-0.5 text-[11px] leading-snug text-white/60">
          {t('supportDesc')}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleRate}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2 py-2 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/25"
        >
          <Star size={14} className="text-amber-300" />
          <span className="truncate">{t('rateUsBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => openExternal(getMailtoUrl('issue'))}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-2 py-2 text-[11px] font-semibold text-white/90 transition hover:bg-white/12"
        >
          <Bug size={14} className="text-rose-300" />
          <span className="truncate">{t('reportIssueBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => openExternal(getMailtoUrl('collab'))}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-2 py-2 text-[11px] font-semibold text-white/90 transition hover:bg-white/12"
        >
          <Handshake size={14} className="text-violet-300" />
          <span className="truncate">{t('collabBtn')}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={copyEmail}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] text-white/80 transition hover:border-violet-400/40 hover:text-white"
      >
        <span className="flex items-center gap-1.5 truncate font-medium">
          <Mail size={12} className="shrink-0 text-violet-300" />
          <span className="truncate">{DEVELOPER_EMAIL}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">
          {copied ? <Check size={10} /> : <Copy size={10} />}
          {copied ? t('emailCopied') : t('copyEmailBtn')}
        </span>
      </button>
    </div>
  );
}
