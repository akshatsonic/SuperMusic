import { MessageSquareHeart, Star, X } from 'lucide-react';
import { useI18n } from '../shared/i18n';
import {
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
  shouldShowReviewPrompt,
} from '../shared/links';
import { useSuperMusicStore } from '../shared/store';
import { Button, Card } from './ui';

interface ReviewPromptBannerProps {
  overlayStyle?: boolean;
}

export function ReviewPromptBanner({
  overlayStyle = false,
}: ReviewPromptBannerProps) {
  const { t } = useI18n();
  const settings = useSuperMusicStore((s) => s.settings);
  const stats = useSuperMusicStore((s) => s.stats);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);

  if (!shouldShowReviewPrompt(settings, stats)) {
    return null;
  }

  const current = settings.utilities.reviewPrompt;

  const markRatedOrDismissed = () => {
    updateUtilities({
      reviewPrompt: {
        ...current,
        dismissedOrRated: true,
        snoozeUntil: null,
      },
    });
  };

  const snoozeOrDismiss = () => {
    if (current.snoozeUntil) {
      markRatedOrDismissed();
    } else {
      updateUtilities({
        reviewPrompt: {
          ...current,
          snoozeUntil: Date.now() + 72 * 3600_000,
        },
      });
    }
  };

  const onRateClick = () => {
    markRatedOrDismissed();
    window.open(getChromeWebStoreReviewUrl(), '_blank', 'noopener,noreferrer');
  };

  const onFeedbackClick = () => {
    markRatedOrDismissed();
    window.open(getMailtoUrl('issue'), '_blank', 'noopener,noreferrer');
  };

  if (overlayStyle) {
    return (
      <div
        className="sm-review-banner"
        role="region"
        aria-label={t('reviewTitle')}
      >
        <div className="sm-review-head">
          <span className="sm-review-title">
            <Star size={13} />
            {t('reviewTitle')}
          </span>
          <button
            type="button"
            className="sm-kbd-clear"
            aria-label={t('reviewDismiss')}
            title={t('reviewDismiss')}
            onClick={markRatedOrDismissed}
          >
            <X size={12} />
          </button>
        </div>
        <p className="sm-review-desc">{t('reviewDesc')}</p>
        <div className="sm-review-actions">
          <button
            type="button"
            className="sm-tour-btn sm-tour-btn--primary"
            onClick={onRateClick}
          >
            <Star size={12} />
            {t('reviewRateNow')}
          </button>
          <button
            type="button"
            className="sm-tour-btn"
            onClick={onFeedbackClick}
          >
            <MessageSquareHeart size={12} />
            {t('reviewFeedback')}
          </button>
          <button
            type="button"
            className="sm-tour-btn"
            onClick={snoozeOrDismiss}
          >
            {current.snoozeUntil ? t('reviewDismiss') : t('reviewLater')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <Card
      className="mx-3.5 mt-2.5 border-[var(--accent-border)] bg-[var(--accent-soft)] p-3"
      role="region"
      aria-label={t('reviewTitle')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--foreground)]">
          <Star size={13} className="fill-current text-[var(--foreground)]" />
          <span>{t('reviewTitle')}</span>
        </div>
        <button
          type="button"
          onClick={markRatedOrDismissed}
          aria-label={t('reviewDismiss')}
          title={t('reviewDismiss')}
          className="cursor-pointer rounded-md p-0.5 text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <X size={13} />
        </button>
      </div>

      <p className="mt-1 text-[11px] leading-snug text-[var(--muted-foreground)]">
        {t('reviewDesc')}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Button variant="default" size="xs" onClick={onRateClick}>
          <Star size={11} className="fill-current" />
          {t('reviewRateNow')}
        </Button>
        <Button variant="secondary" size="xs" onClick={onFeedbackClick}>
          {t('reviewFeedback')}
        </Button>
        <Button variant="ghost" size="xs" onClick={snoozeOrDismiss}>
          {current.snoozeUntil ? t('reviewDismiss') : t('reviewLater')}
        </Button>
      </div>
    </Card>
  );
}
