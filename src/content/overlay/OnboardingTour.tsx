import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ExternalLink,
  Keyboard,
  Maximize2,
  Palette,
  PictureInPicture2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { PERFORMANCE_PROFILES, detectPerformanceProfile } from '../../shared/defaults';
import { useI18n } from '../../shared/i18n';
import { formatKeyCombo } from '../../shared/keybinds';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { PerformanceProfileId, ThemeId, VibeModeId } from '../../shared/types';

export function OnboardingTour() {
  const { t, dir } = useI18n();
  const tourOpen = useSuperMusicStore((s) => s.tourOpen);
  const step = useSuperMusicStore((s) => s.tourStep);
  const setTourOpen = useSuperMusicStore((s) => s.setTourOpen);
  const setTourStep = useSuperMusicStore((s) => s.setTourStep);

  const settings = useSuperMusicStore((s) => s.settings);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const applyPerformanceProfile = useSuperMusicStore(
    (s) => s.applyPerformanceProfile
  );
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);
  const updateKeybinds = useSuperMusicStore((s) => s.updateKeybinds);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);

  if (!tourOpen) return null;

  const finishTour = () => {
    updateUtilities({ onboardingCompleted: true });
    setTourOpen(false);
  };

  const TOUR_STEPS = [
    {
      title: t('tourStep1Title'),
      subtitle: t('tourStep1Sub'),
      icon: Palette,
    },
    {
      title: t('tourStep2Title'),
      subtitle: t('tourStep2Sub'),
      icon: Clapperboard,
    },
    {
      title: t('tourStep3Title'),
      subtitle: t('tourStep3Sub'),
      icon: Volume2,
    },
    {
      title: t('tourStep4Title'),
      subtitle: t('tourStep4Sub'),
      icon: Keyboard,
    },
  ] as const;

  const current = TOUR_STEPS[step] ?? TOUR_STEPS[0];
  const HeaderIcon = current.icon;
  const activeProfile = detectPerformanceProfile(settings);
  const keybinds = settings.utilities.keybinds;

  const chooseTheme = (active: ThemeId) => {
    updateTheme({ active });
  };

  const chooseSound = (mode: VibeModeId, bass?: boolean) => {
    applyVibeMode(mode);
    applyEqPreset(bass ? 'bass-boost' : 'flat');
  };

  return (
    <div
      className="sm-tour-card"
      dir={dir}
      role="dialog"
      aria-label="SuperMusic Quick Welcome Tour"
    >
      <div className="sm-tour-head">
        <div className="sm-tour-badge">
          <HeaderIcon size={15} />
          <span>
            Step {step + 1} of {TOUR_STEPS.length}
          </span>
        </div>
        <button
          type="button"
          className="sm-icon-btn"
          title="Close Tour"
          aria-label="Close Tour"
          onClick={finishTour}
        >
          <X size={14} />
        </button>
      </div>

      <h3 className="sm-tour-title">{current.title}</h3>
      <p className="sm-tour-sub">{current.subtitle}</p>

      <div className="sm-tour-body">
        {step === 0 && (
          <div>
            <div className="sm-card-grid">
              {(
                [
                  ['ambient', 'Colorful Glow', 'Moves with cover colors'],
                  ['oled', 'Pure Black', 'Clean dark contrast'],
                  ['frosted', 'Bright Glass', 'Light sunny frosted look'],
                  ['off', 'Original Look', 'Standard YouTube Music'],
                ] as const
              ).map(([id, name, desc]) => (
                <button
                  key={id}
                  type="button"
                  className={`sm-choice-card ${
                    settings.theme.active === id ? 'sm-choice-card--active' : ''
                  }`}
                  onClick={() => chooseTheme(id)}
                >
                  <span className="sm-choice-title">{name}</span>
                  <span className="sm-choice-desc">{desc}</span>
                </button>
              ))}
            </div>
            <div className="sm-pill-chips" style={{ marginTop: 10 }}>
              {(['low', 'medium', 'high'] as PerformanceProfileId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`sm-chip ${activeProfile === id ? 'sm-chip--active' : ''}`}
                  onClick={() => applyPerformanceProfile(id)}
                >
                  {PERFORMANCE_PROFILES[id].label} PC
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="sm-tour-modes">
            <button
              type="button"
              className={`sm-tour-mode-btn ${
                settings.polish.cinemaMode ? 'sm-choice-card--active' : ''
              }`}
              onClick={() => {
                const next = !settings.polish.cinemaMode;
                updatePolish({ cinemaMode: next });
                if (
                  next &&
                  useSuperMusicStore.getState().playerUiState === 'PLAYER_BAR_ONLY'
                ) {
                  document
                    .querySelector<HTMLElement>(
                      'ytmusic-player-bar .toggle-player-page-button'
                    )
                    ?.click();
                }
              }}
            >
              <Clapperboard size={16} />
              <div className="sm-row-text">
                <span className="sm-row-title">Cinema Mode</span>
                <span className="sm-row-sub">
                  Big video/cover + Artist Story below
                </span>
              </div>
              <span className="sm-tour-try">
                {settings.polish.cinemaMode ? 'On' : 'Try'}
              </span>
            </button>

            <button
              type="button"
              className="sm-tour-mode-btn"
              onClick={() => {
                finishTour();
                setStageOpen(true);
              }}
            >
              <Maximize2 size={16} />
              <div className="sm-row-text">
                <span className="sm-row-title">Big Lyrics Stage</span>
                <span className="sm-row-sub">
                  Fullscreen lyrics to sing along
                </span>
              </div>
              <span className="sm-tour-try">Open</span>
            </button>

            <button
              type="button"
              className="sm-tour-mode-btn"
              onClick={() => setPipOpen(!useSuperMusicStore.getState().pipOpen)}
            >
              <PictureInPicture2 size={16} />
              <div className="sm-row-text">
                <span className="sm-row-title">Mini Floating Window</span>
                <span className="sm-row-sub">
                  Keep controls floating over games or work
                </span>
              </div>
              <span className="sm-tour-try">Pop Out</span>
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="sm-tour-sounds">
            <div className="sm-pill-chips">
              <button
                type="button"
                className={`sm-chip ${
                  settings.audio.vibeMode === 'normal' &&
                  settings.audio.preset === 'flat'
                    ? 'sm-chip--active'
                    : ''
                }`}
                onClick={() => chooseSound('normal', false)}
              >
                Normal
              </button>
              <button
                type="button"
                className={`sm-chip ${
                  settings.audio.preset === 'bass-boost' ? 'sm-chip--active' : ''
                }`}
                onClick={() => chooseSound('normal', true)}
              >
                Bass Boost
              </button>
              <button
                type="button"
                className={`sm-chip ${
                  settings.audio.vibeMode === 'slowed-reverb'
                    ? 'sm-chip--active'
                    : ''
                }`}
                onClick={() => chooseSound('slowed-reverb')}
              >
                Slowed + Echo
              </button>
              <button
                type="button"
                className={`sm-chip ${
                  settings.audio.vibeMode === 'nightcore'
                    ? 'sm-chip--active'
                    : ''
                }`}
                onClick={() => chooseSound('nightcore')}
              >
                Speed Up
              </button>
              <button
                type="button"
                className={`sm-chip ${
                  settings.audio.vibeMode === 'concert-hall'
                    ? 'sm-chip--active'
                    : ''
                }`}
                onClick={() => chooseSound('concert-hall')}
              >
                Live Concert
              </button>
            </div>
            <p className="sm-tour-tip">
              <Activity size={13} />
              New: open SuperMusic &amp; Stats in the left sidebar, or use the
              Mixer (Pitch Shifter + EQ) right inside Stage &amp; Cinema mode.
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="sm-tour-keys">
            <div className="sm-row">
              <div className="sm-row-text">
                <span className="sm-row-title">Keyboard Shortcuts</span>
                <span className="sm-row-sub">
                  Turn off if you only like clicking
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={keybinds.enabled}
                aria-label="Enable Keyboard Shortcuts"
                className={`sm-toggle ${
                  keybinds.enabled ? 'sm-toggle--on' : ''
                }`}
                onClick={() => updateKeybinds({ enabled: !keybinds.enabled })}
              >
                <span className="sm-toggle-knob" />
              </button>
            </div>

            {keybinds.enabled && (
              <div className="sm-tour-kbd-grid">
                {[
                  ['Open Menu', formatKeyCombo(keybinds.shortcuts.toggleDrawer)],
                  ['Big Lyrics', formatKeyCombo(keybinds.shortcuts.toggleStage)],
                  ['Cinema Mode', formatKeyCombo(keybinds.shortcuts.toggleCinema)],
                  ['Mini Window', formatKeyCombo(keybinds.shortcuts.togglePip)],
                  [
                    'Visual Bars',
                    formatKeyCombo(keybinds.shortcuts.toggleVisualizer),
                  ],
                  [
                    'Quick Search',
                    formatKeyCombo(keybinds.shortcuts.toggleCommandPalette),
                  ],
                ].map(([label, key]) => (
                  <div key={label} className="sm-tour-kbd-item">
                    <span>{label}</span>
                    <kbd>{key}</kbd>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="sm-action-btn"
              onClick={() => void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })}
            >
              <ExternalLink size={13} />
              Open Full Guide &amp; Custom Key Changer
            </button>
          </div>
        )}
      </div>

      <div className="sm-tour-footer">
        <div className="sm-tour-dots">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              className={`sm-tour-dot ${
                idx === step ? 'sm-tour-dot--active' : ''
              }`}
              onClick={() => setTourStep(idx)}
            />
          ))}
        </div>

        <div className="sm-tour-nav">
          {step > 0 ? (
            <button
              type="button"
              className="sm-tour-btn"
              onClick={() => setTourStep(step - 1)}
            >
              <ChevronLeft size={14} />
              {t('tourBack')}
            </button>
          ) : (
            <button
              type="button"
              className="sm-tour-btn"
              onClick={finishTour}
            >
              {t('tourSkip')}
            </button>
          )}

          {step < TOUR_STEPS.length - 1 ? (
            <button
              type="button"
              className="sm-tour-btn sm-tour-btn--primary"
              onClick={() => setTourStep(step + 1)}
            >
              {t('tourNext')}
              <ChevronRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="sm-tour-btn sm-tour-btn--primary"
              onClick={finishTour}
            >
              <Sparkles size={13} />
              {t('tourDone')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
