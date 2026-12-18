import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Heart,
  Maximize2,
  Palette,
  PanelRightOpen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Wand2,
  Wrench,
} from 'lucide-react';
import { AudioControls } from '../../components/AudioControls';
import { PolishControls } from '../../components/PolishControls';
import { StatsControls } from '../../components/StatsControls';
import { ThemeControls } from '../../components/ThemeControls';
import { ToolsControls } from '../../components/ToolsControls';
import { oklchToCss } from '../../lib/color/oklch';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { PlayerCommand } from '../../shared/types';

type PopupTab = 'themes' | 'audio' | 'polish' | 'stats' | 'tools';

export function App() {
  const [tab, setTab] = useState<PopupTab>('themes');
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);

  const bgGradient = useMemo(() => {
    const c1 = oklchToCss(0.28, palette.glow1.c * 0.7, palette.glow1.h, 0.55);
    const c2 = oklchToCss(0.22, palette.glow2.c * 0.6, palette.glow2.h, 0.45);
    return `radial-gradient(circle at 15% 0%, ${c1}, transparent 55%), radial-gradient(circle at 90% 15%, ${c2}, transparent 50%), #09090d`;
  }, [palette]);

  const sendCmd = (command: PlayerCommand) => {
    void sendRuntimeMessage({ type: 'PLAYER_COMMAND', command });
  };

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;

  return (
    <div
      className="flex h-[560px] w-[380px] flex-col text-white"
      style={{ background: bgGradient }}
    >
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 shadow-lg shadow-violet-500/25">
            <Sparkles size={15} />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-none tracking-tight">
              SuperMusic
            </h1>
            <p className="mt-0.5 text-[10px] font-medium text-white/50">
              v2 Studio Edition
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/12"
            title="Open Maximized Lyrics Stage"
          >
            <Maximize2 size={11} />
            Stage
          </button>

          <button
            type="button"
            onClick={() => {
              chrome.windows.getCurrent((win) => {
                if (win?.id !== undefined && chrome.sidePanel?.open) {
                  void chrome.sidePanel.open({ windowId: win.id }).catch(() => {
                    void sendRuntimeMessage({ type: 'OPEN_SIDE_PANEL' });
                  });
                } else {
                  void sendRuntimeMessage({ type: 'OPEN_SIDE_PANEL' });
                }
              });
            }}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/12"
            title="Open Side Panel Mini-Player"
          >
            <PanelRightOpen size={11} />
            Side
          </button>
        </div>
      </header>

      {/* Now Playing Hero Card */}
      <div className="mx-3.5 mt-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          {cover ? (
            <img
              src={cover}
              alt={nowPlaying.title}
              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-md"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/50">
              <Sparkles size={18} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-white">
              {nowPlaying.title}
            </div>
            <div className="truncate text-[11px] text-white/60">
              {nowPlaying.artist}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => sendCmd('previous')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white"
              title="Previous"
            >
              <SkipBack size={14} />
            </button>
            <button
              type="button"
              onClick={() => sendCmd('playpause')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow transition hover:scale-105"
              title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
            >
              {nowPlaying.isPlaying ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" className="ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => sendCmd('next')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white"
              title="Next"
            >
              <SkipForward size={14} />
            </button>
            <button
              type="button"
              onClick={() => sendCmd('like')}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/10 ${
                nowPlaying.isLiked ? 'text-pink-400' : 'text-white/60'
              }`}
              title="Like"
            >
              <Heart
                size={13}
                fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="mx-3.5 mt-3 grid grid-cols-5 gap-1 rounded-xl border border-white/8 bg-black/30 p-1">
        {(
          [
            ['themes', 'Themes', Palette],
            ['audio', 'Audio', Activity],
            ['polish', 'Polish', Wand2],
            ['stats', 'Stats', BarChart3],
            ['tools', 'Tools', Wrench],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
              tab === id
                ? 'bg-white/14 text-white shadow-sm'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <Icon size={11} />
            {label}
          </button>
        ))}
      </nav>

      {/* Scrollable Body */}
      <main className="flex-1 overflow-y-auto px-3.5 py-3">
        {tab === 'themes' && <ThemeControls />}
        {tab === 'audio' && <AudioControls />}
        {tab === 'polish' && <PolishControls />}
        {tab === 'stats' && <StatsControls />}
        {tab === 'tools' && <ToolsControls />}
      </main>
    </div>
  );
}
