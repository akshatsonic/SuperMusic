import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Monitor,
  Search,
  Timer,
} from 'lucide-react';
import { KeybindControls } from '../../components/KeybindControls';
import { LanguageSelector } from '../../components/LanguageSelector';
import { ReviewPromptBanner } from '../../components/ReviewPromptBanner';
import { SupportLinksCard } from '../../components/SupportLinksCard';
import { formatSemitones } from '../../lib/audio/pitchShifter';
import { useUpdateInfo } from '../../lib/update/useUpdateInfo';
import {
  EQ_BAND_LABELS,
  PERFORMANCE_PROFILES,
  VIBE_PRESETS,
  detectPerformanceProfile,
} from '../../shared/defaults';
import { useI18n } from '../../shared/i18n';
import { detectHostOs } from '../../shared/platform';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type {
  EqPresetId,
  PerformanceProfileId,
  SpicetifySkinId,
  ThemeId,
  VibeModeId,
} from '../../shared/types';
import { useAudioEngine } from '../overlay/AudioEngineContext';
import { SPICETIFY_SKIN_META } from '../theme/spicetifyCss';

type SettingsSection = 'look' | 'sound' | 'features' | 'tools';

const PROFILE_ORDER: PerformanceProfileId[] = ['low', 'medium', 'high'];
const FPS_OPTIONS = [15, 24, 30, 60] as const;

const SPICETIFY_SKIN_LIST: SpicetifySkinId[] = [
  'bloom',
  'comfy',
  'sleek',
  'catppuccin',
  'native',
];

const THEME_OPTIONS: Array<{ id: ThemeId; name: string; desc: string }> = [
  { id: 'ambient', name: 'Ambient', desc: 'Fluid adaptive mesh' },
  { id: 'oled', name: 'OLED Noir', desc: 'True black contrast' },
  { id: 'dynamic', name: 'Dynamic', desc: 'Full cover tinting' },
  { id: 'frosted', name: 'Frosted', desc: 'Adaptive daylight' },
  { id: 'off', name: 'Off', desc: 'Default YTM look' },
];

const EQ_PRESET_OPTIONS: Array<{
  id: Exclude<EqPresetId, 'custom'>;
  label: string;
}> = [
  { id: 'flat', label: 'Flat' },
  { id: 'bass-boost', label: 'Bass+' },
  { id: 'vocal', label: 'Vocal' },
  { id: 'late-night', label: 'Night' },
  { id: 'electronic', label: 'Electro' },
  { id: 'acoustic', label: 'Acoustic' },
];

function NativeToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`sm-ytm-switch ${checked ? 'sm-ytm-switch--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="sm-ytm-switch-knob" />
    </button>
  );
}

function SettingRow({
  title,
  sub,
  control,
}: {
  title: string;
  sub?: string;
  control: React.ReactNode;
}) {
  return (
    <div className="sm-ytm-srow">
      <div className="sm-ytm-srow-text">
        <div className="sm-ytm-srow-title">{title}</div>
        {sub && <div className="sm-ytm-srow-sub">{sub}</div>}
      </div>
      <div className="sm-ytm-srow-ctrl">{control}</div>
    </div>
  );
}

export function NativeSettingsPage() {
  const { t, dir } = useI18n();
  const hostOs = detectHostOs();
  const hasDesktopPill = hostOs === 'windows' || hostOs === 'linux';
  const audioEngine = useAudioEngine();
  const updateInfo = useUpdateInfo();

  const [section, setSection] = useState<SettingsSection>('look');
  const [nowMs, setNowMs] = useState(Date.now());
  const [discordAppId, setDiscordAppId] = useState('');
  const [discordLinked, setDiscordLinked] = useState(false);

  const settings = useSuperMusicStore((s) => s.settings);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const normalizerGainDb = useSuperMusicStore((s) => s.normalizerGainDb);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const applyPerformanceProfile = useSuperMusicStore(
    (s) => s.applyPerformanceProfile
  );
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const setEqBand = useSuperMusicStore((s) => s.setEqBand);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const updateStage = useSuperMusicStore((s) => s.updateStage);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);
  const setSleepTimer = useSuperMusicStore((s) => s.setSleepTimer);
  const setSettingsPageOpen = useSuperMusicStore((s) => s.setSettingsPageOpen);
  const setTourOpen = useSuperMusicStore((s) => s.setTourOpen);
  const activeProfile = detectPerformanceProfile(settings);

  useEffect(() => {
    if (!settings.utilities.sleepTimer.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [settings.utilities.sleepTimer.active]);

  const timerLabel = (() => {
    const timer = settings.utilities.sleepTimer;
    if (!timer.active) return null;
    if (timer.mode === 'end-of-track') return 'Pausing at end of track';
    if (!timer.endsAt) return null;
    const sec = Math.max(0, Math.ceil((timer.endsAt - nowMs) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')} remaining`;
  })();

  const startTimerMinutes = (minutes: number) => {
    setSleepTimer({
      active: true,
      mode: 'minutes',
      endsAt: Date.now() + minutes * 60_000,
    });
  };

  return (
    <div className="sm-ytm-settings" dir={dir}>
      <nav className="sm-ytm-chips" aria-label="SuperMusic settings sections">
        {(
          [
            ['look', t('tabLook')],
            ['sound', t('tabSound')],
            ['features', t('tabFeatures')],
            ['tools', t('tabTools')],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`sm-ytm-chip ${section === id ? 'sm-ytm-chip--active' : ''}`}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <header className="sm-ytm-header">
        <div>
          <h1 className="sm-ytm-title">SuperMusic</h1>
          <p className="sm-ytm-subtitle">
            {nowPlaying.title
              ? `Playing ${nowPlaying.title}${nowPlaying.artist ? ` • ${nowPlaying.artist}` : ''}`
              : 'Customize your YouTube Music experience'}
          </p>
        </div>
        <div className="sm-ytm-header-actions">
          <button
            type="button"
            className="sm-ytm-btn sm-ytm-btn--text"
            onClick={() => setSettingsPageOpen(false)}
          >
            Done
          </button>
        </div>
      </header>

      {updateInfo && (
        <a
          href={updateInfo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="sm-ytm-update"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <ArrowUpCircle size={15} />
            Update v{updateInfo.latestVersion} is ready
          </span>
          <span style={{ fontWeight: 700 }}>Download →</span>
        </a>
      )}

      {section === 'look' && (
        <div className="sm-ytm-sections">
          <section className="sm-ytm-section">
            <div className="sm-ytm-section-head">
              <h2 className="sm-ytm-section-title">Performance profile</h2>
              {activeProfile === 'custom' && (
                <span className="sm-ytm-custom-badge">Custom</span>
              )}
            </div>
            <div className="sm-ytm-profile-grid">
              {PROFILE_ORDER.map((id) => {
                const profile = PERFORMANCE_PROFILES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`sm-ytm-card ${
                      activeProfile === id ? 'sm-ytm-card--active' : ''
                    }`}
                    onClick={() => applyPerformanceProfile(id)}
                  >
                    <span className="sm-ytm-card-title">
                      {profile.label} · {profile.desc}
                    </span>
                    <span className="sm-ytm-card-desc">{profile.summary}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Visual theme</h2>
            <div className="sm-ytm-card-grid">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`sm-ytm-card ${
                    settings.theme.active === opt.id ? 'sm-ytm-card--active' : ''
                  }`}
                  onClick={() => updateTheme({ active: opt.id })}
                >
                  <span className="sm-ytm-card-title">{opt.name}</span>
                  <span className="sm-ytm-card-desc">{opt.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">UI skin</h2>
            <div className="sm-ytm-card-grid">
              {SPICETIFY_SKIN_LIST.map((skinId) => {
                const meta = SPICETIFY_SKIN_META[skinId];
                return (
                  <button
                    key={skinId}
                    type="button"
                    className={`sm-ytm-card ${
                      settings.theme.spicetifySkin === skinId
                        ? 'sm-ytm-card--active'
                        : ''
                    }`}
                    onClick={() => updateTheme({ spicetifySkin: skinId })}
                  >
                    <span className="sm-ytm-card-title">{meta.name}</span>
                    <span className="sm-ytm-card-desc">
                      {meta.badge} • {meta.desc.split(',')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Tuning</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Color vibrancy"
                sub={`${Math.round(settings.theme.vibrancy * 100)}%`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={0.3}
                    max={1.5}
                    step={0.05}
                    value={settings.theme.vibrancy}
                    onChange={(e) =>
                      updateTheme({ vibrancy: Number(e.target.value) })
                    }
                  />
                }
              />
              <SettingRow
                title="Glass blur"
                sub={`${settings.theme.glassBlur}px`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={settings.theme.glassBlur}
                    onChange={(e) =>
                      updateTheme({ glassBlur: Number(e.target.value) })
                    }
                  />
                }
              />
              <SettingRow
                title="Animation FPS"
                sub={`${settings.theme.targetFps} fps cap for backdrop, stage, visuals & beat`}
                control={
                  <div className="sm-ytm-chip-row">
                    {FPS_OPTIONS.map((fps) => (
                      <button
                        key={fps}
                        type="button"
                        className={`sm-ytm-chip ${
                          settings.theme.targetFps === fps
                            ? 'sm-ytm-chip--active'
                            : ''
                        }`}
                        onClick={() => updateTheme({ targetFps: fps })}
                      >
                        {fps}
                      </button>
                    ))}
                  </div>
                }
              />
              <SettingRow
                title="Ambient motion"
                sub="Gently drift background colors"
                control={
                  <NativeToggle
                    label="Ambient motion"
                    checked={settings.theme.ambientMotion}
                    onChange={(ambientMotion) => updateTheme({ ambientMotion })}
                  />
                }
              />
              <SettingRow
                title="Live video colors"
                sub="Match theme colors to the current video scene"
                control={
                  <NativeToggle
                    label="Live video colors"
                    checked={settings.theme.liveVideoColors}
                    onChange={(liveVideoColors) =>
                      updateTheme({ liveVideoColors })
                    }
                  />
                }
              />
              <SettingRow
                title="Beat-reactive artwork"
                sub="Pulse album art on player & lyrics stage without lowering blur or HD quality"
                control={
                  <NativeToggle
                    label="Beat-reactive artwork"
                    checked={
                      settings.theme.beatReactive ||
                      settings.stage.artworkBeatBounce
                    }
                    onChange={(enabled) => {
                      audioEngine?.wake();
                      updateTheme({ beatReactive: enabled });
                      updateStage({ artworkBeatBounce: enabled });
                    }}
                  />
                }
              />
            </div>
          </section>
        </div>
      )}

      {section === 'sound' && (
        <div className="sm-ytm-sections">
          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Studio vibes</h2>
            <div className="sm-ytm-chip-row">
              {(Object.keys(VIBE_PRESETS) as VibeModeId[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`sm-ytm-chip ${
                    settings.audio.vibeMode === mode ? 'sm-ytm-chip--active' : ''
                  }`}
                  onClick={() => applyVibeMode(mode)}
                >
                  {VIBE_PRESETS[mode].label}
                </button>
              ))}
            </div>
            <div className="sm-ytm-list" style={{ marginTop: '14px' }}>
              <SettingRow
                title="Playback speed"
                sub={`${settings.audio.playbackRate.toFixed(2)}x`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={0.65}
                    max={1.5}
                    step={0.01}
                    value={settings.audio.playbackRate}
                    onChange={(e) =>
                      updateAudio({ playbackRate: Number(e.target.value) })
                    }
                  />
                }
              />
              <SettingRow
                title="Pitch shift"
                sub={`${formatSemitones(settings.audio.pitchSemitones)} (independent of speed)`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={settings.audio.pitchSemitones}
                    onChange={(e) => {
                      audioEngine?.wake();
                      updateAudio({ pitchSemitones: Number(e.target.value) });
                    }}
                  />
                }
              />
              <SettingRow
                title="Spatial reverb"
                sub={`${Math.round(settings.audio.reverbMix * 100)}%`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.02}
                    value={settings.audio.reverbMix}
                    onChange={(e) =>
                      updateAudio({ reverbMix: Number(e.target.value) })
                    }
                  />
                }
              />
              <SettingRow
                title="Stereo width"
                sub={`${Math.round(settings.audio.stereoWidth * 100)}%`}
                control={
                  <input
                    className="sm-ytm-range"
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={settings.audio.stereoWidth}
                    onChange={(e) =>
                      updateAudio({ stereoWidth: Number(e.target.value) })
                    }
                  />
                }
              />
            </div>
          </section>

          <section className="sm-ytm-section">
            <div className="sm-ytm-section-head">
              <h2 className="sm-ytm-section-title">10-band equalizer</h2>
              <NativeToggle
                label="10-band equalizer"
                checked={settings.audio.eqEnabled}
                onChange={(eqEnabled) => updateAudio({ eqEnabled })}
              />
            </div>
            <div className="sm-ytm-chip-row">
              {EQ_PRESET_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`sm-ytm-chip ${
                    settings.audio.preset === p.id ? 'sm-ytm-chip--active' : ''
                  }`}
                  onClick={() => applyEqPreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="sm-ytm-eq">
              {EQ_BAND_LABELS.map((freq, idx) => {
                const val = settings.audio.bands[idx] ?? 0;
                return (
                  <div key={freq} className="sm-ytm-eq-col">
                    <span className="sm-ytm-eq-val">
                      {val > 0 ? `+${val}` : val}
                    </span>
                    <input
                      type="range"
                      className="sm-ytm-eq-slider"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={val}
                      onChange={(e) => setEqBand(idx, Number(e.target.value))}
                    />
                    <span className="sm-ytm-eq-freq">{freq}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Transitions &amp; loudness</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Track fade-in / fade-out"
                sub="Smooth audio fades between songs"
                control={
                  <NativeToggle
                    label="Track fade-in / fade-out"
                    checked={settings.audio.fadeEnabled}
                    onChange={(fadeEnabled) => {
                      audioEngine?.wake();
                      updateAudio({ fadeEnabled });
                    }}
                  />
                }
              />
              {settings.audio.fadeEnabled && (
                <>
                  <SettingRow
                    title="DJ mashup crossfade"
                    sub="Overlap outro into the next song intro"
                    control={
                      <NativeToggle
                        label="DJ mashup crossfade"
                        checked={settings.audio.mashupCrossfade}
                        onChange={(mashupCrossfade) => {
                          audioEngine?.wake();
                          updateAudio({ mashupCrossfade });
                        }}
                      />
                    }
                  />
                  <SettingRow
                    title="Crossfade duration"
                    sub={`${settings.audio.fadeDurationSec.toFixed(1)}s`}
                    control={
                      <input
                        className="sm-ytm-range"
                        type="range"
                        min={1.5}
                        max={8}
                        step={0.5}
                        value={settings.audio.fadeDurationSec}
                        onChange={(e) =>
                          updateAudio({
                            fadeDurationSec: Number(e.target.value),
                          })
                        }
                      />
                    }
                  />
                </>
              )}
              <SettingRow
                title={
                  settings.audio.normalize
                    ? `Smart volume normalizer (${normalizerGainDb >= 0 ? '+' : ''}${normalizerGainDb.toFixed(1)} dB)`
                    : 'Smart volume normalizer'
                }
                sub="Balances quiet and loud songs evenly"
                control={
                  <NativeToggle
                    label="Smart volume normalizer"
                    checked={settings.audio.normalize}
                    onChange={(normalize) => updateAudio({ normalize })}
                  />
                }
              />
            </div>
          </section>
        </div>
      )}

      {section === 'features' && (
        <div className="sm-ytm-sections">
          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Playlists &amp; playback</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Playlist search, sort &amp; duplicates"
                sub="Filter inside playlists and spot duplicate songs"
                control={
                  <NativeToggle
                    label="Playlist tools"
                    checked={settings.polish.playlistTools}
                    onChange={(playlistTools) =>
                      updatePolish({ playlistTools })
                    }
                  />
                }
              />
              <SettingRow
                title="Sidebar playlist folders"
                sub="Organize library playlists into collapsible folders"
                control={
                  <NativeToggle
                    label="Playlist folders"
                    checked={settings.polish.playlistFolders}
                    onChange={(playlistFolders) =>
                      updatePolish({ playlistFolders })
                    }
                  />
                }
              />
              <SettingRow
                title="True Fisher-Yates shuffle"
                sub="Unbiased shuffle across every loaded queue track"
                control={
                  <NativeToggle
                    label="True shuffle"
                    checked={settings.polish.trueShuffle}
                    onChange={(trueShuffle) => updatePolish({ trueShuffle })}
                  />
                }
              />
              <SettingRow
                title="Ad &amp; promo blocker"
                sub="Block ad domains, hide overlays, and auto-skip"
                control={
                  <NativeToggle
                    label="Ad blocker"
                    checked={settings.polish.adBlocker}
                    onChange={(adBlocker) => updatePolish({ adBlocker })}
                  />
                }
              />
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Interface &amp; artwork</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Top mini-bar island"
                sub="Floating pill at top-center across browser tabs"
                control={
                  <NativeToggle
                    label="Top mini-bar island"
                    checked={settings.polish.hyperIsland}
                    onChange={(hyperIsland) => updatePolish({ hyperIsland })}
                  />
                }
              />
              <SettingRow
                title="Glass playlist boxes"
                sub="Subtle frosted cards for shelves, playlists, and queue"
                control={
                  <NativeToggle
                    label="Glass playlist boxes"
                    checked={settings.polish.glassPlaylistBoxes}
                    onChange={(glassPlaylistBoxes) =>
                      updatePolish({ glassPlaylistBoxes })
                    }
                  />
                }
              />
              <SettingRow
                title="Card hover lift"
                sub="Gentle elevation and accent highlight on hover"
                control={
                  <NativeToggle
                    label="Card hover lift"
                    checked={settings.polish.hoverCardLift}
                    onChange={(hoverCardLift) =>
                      updatePolish({ hoverCardLift })
                    }
                  />
                }
              />
              <SettingRow
                title="Compact playlist rows"
                sub="Higher-density tracklists"
                control={
                  <NativeToggle
                    label="Compact playlist rows"
                    checked={settings.polish.compactTrackRows}
                    onChange={(compactTrackRows) =>
                      updatePolish({ compactTrackRows })
                    }
                  />
                }
              />
              <SettingRow
                title="Modern geometric font"
                sub="Plus Jakarta Sans across YouTube Music"
                control={
                  <NativeToggle
                    label="Modern geometric font"
                    checked={settings.polish.modernFont}
                    onChange={(modernFont) => updatePolish({ modernFont })}
                  />
                }
              />
              <SettingRow
                title="Floating player bar"
                sub="Detached rounded glass dock at the bottom"
                control={
                  <NativeToggle
                    label="Floating player bar"
                    checked={settings.polish.floatingPlayerBar}
                    onChange={(floatingPlayerBar) =>
                      updatePolish({ floatingPlayerBar })
                    }
                  />
                }
              />
              <SettingRow
                title="Hi-res album art"
                sub="Upgrade covers up to 1200px"
                control={
                  <NativeToggle
                    label="Hi-res album art"
                    checked={settings.polish.hiResArtwork}
                    onChange={(hiResArtwork) => updatePolish({ hiResArtwork })}
                  />
                }
              />
              <SettingRow
                title="Enhanced lyrics"
                sub="Crisper synced lyric typography"
                control={
                  <NativeToggle
                    label="Enhanced lyrics"
                    checked={settings.polish.enhancedLyrics}
                    onChange={(enhancedLyrics) =>
                      updatePolish({ enhancedLyrics })
                    }
                  />
                }
              />
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Declutter</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Hide upgrade prompts"
                sub="Remove YouTube Music Premium banners"
                control={
                  <NativeToggle
                    label="Hide upgrade prompts"
                    checked={settings.polish.hideUpgradePrompts}
                    onChange={(hideUpgradePrompts) =>
                      updatePolish({ hideUpgradePrompts })
                    }
                  />
                }
              />
              <SettingRow
                title="Hide Cast button"
                sub="Remove Cast from the top bar"
                control={
                  <NativeToggle
                    label="Hide Cast button"
                    checked={settings.polish.hideCast}
                    onChange={(hideCast) => updatePolish({ hideCast })}
                  />
                }
              />
              <SettingRow
                title="Hide Dislike button"
                sub="Cleaner player bar controls"
                control={
                  <NativeToggle
                    label="Hide Dislike button"
                    checked={settings.polish.hideDislike}
                    onChange={(hideDislike) => updatePolish({ hideDislike })}
                  />
                }
              />
              <SettingRow
                title="Hide Like button"
                sub="Cleaner player bar controls"
                control={
                  <NativeToggle
                    label="Hide Like button"
                    checked={settings.polish.hideLike}
                    onChange={(hideLike) => updatePolish({ hideLike })}
                  />
                }
              />
            </div>
          </section>
        </div>
      )}

      {section === 'tools' && (
        <div className="sm-ytm-sections">
          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Sleep timer</h2>
            <div className="sm-ytm-chip-row">
              {[15, 30, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="sm-ytm-chip"
                  onClick={() => startTimerMinutes(m)}
                >
                  {m}m
                </button>
              ))}
              <button
                type="button"
                className={`sm-ytm-chip ${
                  settings.utilities.sleepTimer.active &&
                  settings.utilities.sleepTimer.mode === 'end-of-track'
                    ? 'sm-ytm-chip--active'
                    : ''
                }`}
                onClick={() =>
                  setSleepTimer({
                    active: true,
                    mode: 'end-of-track',
                    endsAt: null,
                  })
                }
              >
                End of track
              </button>
              {settings.utilities.sleepTimer.active && (
                <button
                  type="button"
                  className="sm-ytm-chip"
                  onClick={() =>
                    setSleepTimer({ active: false, endsAt: null })
                  }
                >
                  Cancel
                </button>
              )}
            </div>
            {timerLabel && (
              <div className="sm-ytm-timer-label">
                <Timer size={14} />
                <span>{timerLabel}</span>
              </div>
            )}
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">General &amp; shortcuts</h2>
            <div className="sm-ytm-list">
              <SettingRow
                title="Track notifications"
                sub="Show a desktop alert on song change"
                control={
                  <NativeToggle
                    label="Track notifications"
                    checked={settings.utilities.desktopNotifications}
                    onChange={(desktopNotifications) =>
                      updateUtilities({ desktopNotifications })
                    }
                  />
                }
              />
            </div>
            <div className="sm-ytm-tool-box">
              <LanguageSelector overlayStyle />
              <KeybindControls compact overlayStyle />
            </div>
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Quick actions</h2>
            <div className="sm-ytm-action-grid">
              <button
                type="button"
                className="sm-ytm-action-btn"
                onClick={() => {
                  setSettingsPageOpen(false);
                  setTourOpen(true, 0);
                }}
              >
                <HelpCircle size={15} />
                <span>{t('replayTour')}</span>
              </button>
              <button
                type="button"
                className="sm-ytm-action-btn"
                onClick={() =>
                  void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })
                }
              >
                <BookOpen size={15} />
                <span>{t('fullGuide')}</span>
              </button>
              <button
                type="button"
                className="sm-ytm-action-btn"
                onClick={() => {
                  const q = `${nowPlaying.title} ${nowPlaying.artist}`.trim();
                  if (q) {
                    void sendRuntimeMessage({ type: 'SEARCH_LYRICS', query: q });
                  }
                }}
              >
                <Search size={15} />
                <span>Search lyrics on Google</span>
              </button>
              {nowPlaying.videoId && (
                <button
                  type="button"
                  className="sm-ytm-action-btn"
                  onClick={() =>
                    void sendRuntimeMessage({
                      type: 'OPEN_IN_YOUTUBE',
                      videoId: nowPlaying.videoId!,
                    })
                  }
                >
                  <ExternalLink size={15} />
                  <span>Open video in YouTube</span>
                </button>
              )}
              {hasDesktopPill && (
                <button
                  type="button"
                  className="sm-ytm-action-btn"
                  onClick={() => {
                    window.location.href = 'supermusic-island://show';
                    void sendRuntimeMessage({
                      type: 'SYNC_ISLAND_META',
                      nowPlaying,
                    });
                  }}
                >
                  <Monitor size={15} />
                  <span>Open Desktop Pill</span>
                </button>
              )}
            </div>

            {hasDesktopPill && (
              <div className="sm-ytm-discord-box">
                <div>
                  <div className="sm-ytm-srow-title">
                    Discord Rich Presence (Desktop Pill)
                  </div>
                  <div className="sm-ytm-srow-sub">
                    Only syncs verified YouTube Music playback
                  </div>
                </div>
                <div className="sm-ytm-discord-row">
                  <input
                    type="text"
                    value={discordAppId}
                    onChange={(e) => {
                      setDiscordAppId(e.target.value.replace(/\D+/g, ''));
                      setDiscordLinked(false);
                    }}
                    placeholder="Discord App Client ID"
                    className="sm-ytm-input"
                  />
                  <button
                    type="button"
                    disabled={!discordAppId}
                    className="sm-ytm-btn sm-ytm-btn--tonal"
                    onClick={() => {
                      window.location.href = `supermusic-island://discord/${discordAppId}`;
                      setDiscordLinked(true);
                    }}
                  >
                    {discordLinked ? 'Linked' : 'Link RPC'}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="sm-ytm-section">
            <h2 className="sm-ytm-section-title">Support &amp; feedback</h2>
            <div className="sm-ytm-tool-box">
              <ReviewPromptBanner overlayStyle />
              <SupportLinksCard overlayStyle />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
