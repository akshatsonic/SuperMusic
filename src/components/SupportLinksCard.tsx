import { useState } from 'react';
import { Bug, Check, Copy, Handshake, Mail, Star } from 'lucide-react';
import { useI18n } from '../shared/i18n';
import {
  DEVELOPER_EMAIL,
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
} from '../shared/links';
import { useSuperMusicStore } from '../shared/store';
import { Card } from './ui';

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
    <Card className="space-y-2.5 p-3">
      <div>
        <div className="text-xs font-semibold text-[var(--foreground)]">
          {t('supportTitle')}
        </div>
        <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted-foreground)]">
          {t('supportDesc')}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleRate}
          className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-2 text-[11px] font-medium text-[var(--foreground)] transition hover:opacity-90"
        >
          <Star size={14} className="text-[var(--foreground)]" />
          <span className="truncate">{t('rateUsBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => openExternal(getMailtoUrl('issue'))}
          className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--secondary)] px-2 py-2 text-[11px] font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
        >
          <Bug size={14} className="text-[var(--muted-foreground)]" />
          <span className="truncate">{t('reportIssueBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => openExternal(getMailtoUrl('collab'))}
          className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--secondary)] px-2 py-2 text-[11px] font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
        >
          <Handshake size={14} className="text-[var(--muted-foreground)]" />
          <span className="truncate">{t('collabBtn')}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={copyEmail}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--muted-foreground)] transition hover:border-[var(--input)] hover:text-[var(--foreground)]"
      >
        <span className="flex items-center gap-1.5 truncate font-medium">
          <Mail size={12} className="shrink-0" />
          <span className="truncate">{DEVELOPER_EMAIL}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--foreground)]">
          {copied ? <Check size={10} /> : <Copy size={10} />}
          {copied ? t('emailCopied') : t('copyEmailBtn')}
        </span>
      </button>
    </Card>
  );
}
