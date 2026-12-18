import { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
} from 'lucide-react';
import { oklchToCss } from '../../lib/color/oklch';
import { VIBE_PRESETS } from '../../shared/defaults';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type {
  EqPresetId,
  PlayerCommand,
  ThemeId,
  VibeModeId,
} from '../../shared/types';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function App() {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);
  const settings = useSuperMusicStore((s) => s.settings);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);

  const bgGradient = useMemo(() => {
    const c1 = oklchToCss(0.32, palette.glow1.c * 0.85, palette.glow1.h, 0.72);
    const c2 = oklchToCss(0.24, palette.glow2.c * 0.75, palette.glow2.h, 0.55);
    return `radial-gradient(circle at 20% 10%, ${c1}, transparent 62%), radial-gradient(circle at 85% 45%, ${c2}, transparent 58%), #08080c`;
  }, [palette]);

  const coverGlow = useMemo(
    () => oklchToCss(0.55, palette.vibrant.c, palette.vibrant.h, 0.42),
    [palette.vibrant]
  );

  const sendCmd = (command: PlayerCommand) => {
    void sendRuntimeMessage({ type: 'PLAYER_COMMAND', command });
  };

  const jumpToYtm = async () => {
    const tabs = await chrome.tabs.query({ url: 'https://music.youtube.com/*' });
    const target = tabs.find((t) => t.audible) ?? tabs[0];
    if (target?.id !== undefined) {
      await chrome.windows.update(target.windowId, { focused: true });
      await chrome.tabs.update(target.id, { active: true });
    } else {
      await chrome.tabs.create({ url: 'https://music.youtube.com' });
    }
  };

  const copySwatch = (hex: string) => {
    void navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(null), 1200);
  };

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;
  const progressPct =
    nowPlaying.duration > 0
      ? Math.min(100, (nowPlaying.currentTime / nowPlaying.duration) * 100)
      : 0;

  return (
    <div
      className="flex min-h-screen flex-col justify-between px-5 py-5 text-white transition-all duration-700"
      style={{ background: bgGradient }}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void jumpToYtm()}
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/90 transition hover:bg-white/14"
        >
          <Sparkles size={13} className="text-violet-300" />
          YouTube Music
        </button>

        <div className="flex items-center gap-1.5">
          {settings.utilities.sleepTimer.active && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/25 px-2.5 py-1 text-[11px] font-semibold text-violet-200">
              <Timer size={12} />
              Timer
            </span>
          )}
          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold text-white/90 transition hover:bg-white/14"
            title="Maximize Lyrics Stage"
          >
            <Maximize2 size={12} />
            Stage
          </button>
        </div>
      </header>

      {/* Center Stage: Artwork + Metadata + Palette + Transport */}
      <main className="my-auto flex flex-col items-center py-4">
        <button
          type="button"
          onClick={() => sendCmd('playpause')}
          className="group relative aspect-square w-full max-w-[270px] overflow-hidden rounded-2xl border border-white/12 bg-white/5 transition-transform duration-300 hover:scale-[1.015]"
          style={{
            boxShadow: `0 22px 60px ${coverGlow}, 0 10px 30px rgb(0 0 0 / 0.55)`,
          }}
        >
          {cover ? (
            <img
              src={cover}
              alt={nowPlaying.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white/35">
              <Sparkles size={44} />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-black shadow-xl">
              {nowPlaying.isPlaying ? (
                <Pause size={24} fill="currentColor" />
              ) : (
                <Play size={24} fill="currentColor" className="ml-0.5" />
              )}
            </div>
          </div>
        </button>

        {/* Extracted OKLCH Swatches */}
        <div className="mt-4 flex items-center gap-1.5">
          {palette.swatches.map((sw, idx) => (
            <button
              key={`${sw.hex}-${idx}`}
              type="button"
              title={`Copy ${sw.hex}`}
              onClick={() => copySwatch(sw.hex)}
              className="flex h-4 w-6 items-center justify-center rounded-full border border-white/15 transition hover:scale-110"
              style={{ backgroundColor: sw.hex }}
            >
              {copiedHex === sw.hex && (
                <Check size={10} className="text-white drop-shadow" />
              )}
            </button>
          ))}
        </div>

        {/* Title / Artist / Album */}
        <div className="mt-4 w-full max-w-[300px] text-center">
          <h2 className="truncate text-lg font-bold tracking-tight text-white">
            {nowPlaying.title}
          </h2>
          <p className="mt-0.5 truncate text-sm font-medium text-white/65">
            {nowPlaying.artist}
          </p>
          {nowPlaying.album && (
            <p className="mt-0.5 truncate text-xs text-white/40">
              {nowPlaying.album}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-5 w-full max-w-[300px]">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-white/50">
            <span>{formatTime(nowPlaying.currentTime)}</span>
            <span>{formatTime(nowPlaying.duration)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => sendCmd('rewind')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
            title="Rewind 10s"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={() => sendCmd('previous')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
            title="Previous"
          >
            <SkipBack size={20} />
          </button>
          <button
            type="button"
            onClick={() => sendCmd('playpause')}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105"
            title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
          >
            {nowPlaying.isPlaying ? (
              <Pause size={22} fill="currentColor" />
            ) : (
              <Play size={22} fill="currentColor" className="ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => sendCmd('next')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
            title="Next"
          >
            <SkipForward size={20} />
          </button>
          <button
            type="button"
            onClick={() => sendCmd('forward')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
            title="Forward 10s"
          >
            <RotateCw size={16} />
          </button>
        </div>

        {/* Quick Action Row */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => sendCmd('like')}
            className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold transition ${
              nowPlaying.isLiked
                ? 'bg-pink-500/20 text-pink-300'
                : 'bg-white/[0.05] text-white/75 hover:bg-white/12'
            }`}
          >
            <Heart
              size={13}
              fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
            />
            {nowPlaying.isLiked ? 'Liked' : 'Like'}
          </button>

          <button
            type="button"
            onClick={() => {
              const q = `${nowPlaying.title} ${nowPlaying.artist}`.trim();
              if (q) void sendRuntimeMessage({ type: 'SEARCH_LYRICS', query: q });
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/12"
          >
            <Search size={13} />
            Lyrics
          </button>

          {nowPlaying.videoId && (
            <button
              type="button"
              onClick={() =>
                void sendRuntimeMessage({
                  type: 'OPEN_IN_YOUTUBE',
                  videoId: nowPlaying.videoId!,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/12"
            >
              <ExternalLink size={13} />
              YouTube
            </button>
          )}
        </div>
      </main>

      {/* Collapsible Quick Controls Drawer */}
      <footer className="rounded-2xl border border-white/10 bg-black/35 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-white/85"
        >
          <span className="inline-flex items-center gap-1.5">
            <Activity size={13} className="text-violet-300" />
            Quick Studio Controls
          </span>
          {controlsOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>

        {controlsOpen && (
          <div className="space-y-3 border-t border-white/8 px-3.5 py-3">
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
                Audio Vibe
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(VIBE_PRESETS) as VibeModeId[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => applyVibeMode(mode)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      settings.audio.vibeMode === mode
                        ? 'bg-violet-500 text-white'
                        : 'bg-white/[0.06] text-white/70 hover:bg-white/12'
                    }`}
                  >
                    {VIBE_PRESETS[mode].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
                Theme
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['ambient', 'oled', 'dynamic', 'frosted', 'off'] as ThemeId[]).map(
                  (id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateTheme({ active: id })}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                        settings.theme.active === id
                          ? 'bg-violet-500 text-white'
                          : 'bg-white/[0.06] text-white/70 hover:bg-white/12'
                      }`}
                    >
                      {id}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/85">
                Visualizer
              </span>
              <button
                type="button"
                onClick={() =>
                  updateVisualizer({ enabled: !settings.visualizer.enabled })
                }
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  settings.visualizer.enabled
                    ? 'bg-violet-500 text-white'
                    : 'bg-white/10 text-white/65'
                }`}
              >
                {settings.visualizer.enabled ? 'On' : 'Off'}
              </button>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
                EQ Preset
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'flat',
                    'bass-boost',
                    'vocal',
                    'late-night',
                    'electronic',
                    'acoustic',
                  ] as Exclude<EqPresetId, 'custom'>[]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyEqPreset(preset)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                      settings.audio.preset === preset
                        ? 'bg-violet-500 text-white'
                        : 'bg-white/[0.06] text-white/70 hover:bg-white/12'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}
