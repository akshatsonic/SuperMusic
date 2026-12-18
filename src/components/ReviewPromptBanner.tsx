import { MessageSquareHeart, Star, X } from 'lucide-react';
import { useI18n } from '../shared/i18n';
import {
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
  shouldShowReviewPrompt,
} from '../shared/links';
import { useSuperMusicStore } from '../shared/store';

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
      <div className="sm-review-banner" role="region" aria-label={t('reviewTitle')}>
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
    <div
      className="mx-3.5 mt-2.5 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 via-violet-500/10 to-transparent p-3"
      role="region"
      aria-label={t('reviewTitle')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-100">
          <Star size={13} className="fill-amber-300 text-amber-300" />
          <span>{t('reviewTitle')}</span>
        </div>
        <button
          type="button"
          onClick={markRatedOrDismissed}
          aria-label={t('reviewDismiss')}
          title={t('reviewDismiss')}
          className="rounded-md p-0.5 text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          <X size={13} />
        </button>
      </div>

      <p className="mt-1 text-[11px] leading-snug text-white/75">
        {t('reviewDesc')}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onRateClick}
          className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-black shadow transition hover:brightness-110"
        >
          <Star size={11} className="fill-black" />
          {t('reviewRateNow')}
        </button>
        <button
          type="button"
          onClick={onFeedbackClick}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/15"
        >
          {t('reviewFeedback')}
        </button>
        <button
          type="button"
          onClick={snoozeOrDismiss}
          className="rounded-full px-2 py-1 text-[11px] font-medium text-white/60 transition hover:text-white"
        >
          {current.snoozeUntil ? t('reviewDismiss') : t('reviewLater')}
        </button>
      </div>
    </div>
  );
}
