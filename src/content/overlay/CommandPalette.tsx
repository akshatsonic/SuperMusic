import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Search } from 'lucide-react';
import { VIBE_PRESETS } from '../../shared/defaults';
import { formatKeyCombo, getShortcutHint } from '../../shared/keybinds';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type {
  EqPresetId,
  ThemeId,
  VibeModeId,
  VisualizerId,
} from '../../shared/types';
import { executePlayerCommand } from '../dom/ytmSelectors';

interface CommandAction {
  id: string;
  label: string;
  category: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette() {
  const open = useSuperMusicStore((s) => s.commandPaletteOpen);
  const setOpen = useSuperMusicStore((s) => s.setCommandPaletteOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);
  const setStatsPageOpen = useSuperMusicStore((s) => s.setStatsPageOpen);
  const setSettingsPageOpen = useSuperMusicStore((s) => s.setSettingsPageOpen);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const setTourOpen = useSuperMusicStore((s) => s.setTourOpen);
  const openShareCard = useSuperMusicStore((s) => s.openShareCard);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const setSleepTimer = useSuperMusicStore((s) => s.setSleepTimer);
  const keybinds = useSuperMusicStore((s) => s.settings.utilities.keybinds);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const lyrics = useSuperMusicStore((s) => s.lyrics);

  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const list: CommandAction[] = [
      {
        id: 'help-tour',
        label: `Show Quick Welcome Tour${getShortcutHint(keybinds, 'toggleHelp')}`,
        category: 'Help',
        keywords: 'tutorial guide onboarding help tour kids simple',
        run: () => setTourOpen(true, 0),
      },
      {
        id: 'help-welcome',
        label: 'Open Full Welcome Guide Page',
        category: 'Help',
        keywords: 'welcome page guide shortcuts keybinds manual',
        run: () => void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' }),
      },
      {
        id: 'settings-page-toggle',
        label: 'Open SuperMusic Settings Page',
        category: 'Settings',
        keywords: 'supermusic menu settings look sound features tools eq theme',
        run: () => {
          const state = useSuperMusicStore.getState();
          if (state.settings.polish.cinemaMode) {
            updatePolish({ cinemaMode: false });
          }
          setSettingsPageOpen(!state.settingsPageOpen);
        },
      },
      {
        id: 'stats-page-toggle',
        label: 'Open Listening Stats & History Page',
        category: 'Stats',
        keywords: 'stats recap history top songs artists listening time',
        run: () => {
          const state = useSuperMusicStore.getState();
          if (state.settings.polish.cinemaMode) {
            updatePolish({ cinemaMode: false });
          }
          setStatsPageOpen(!state.statsPageOpen);
        },
      },
      {
        id: 'stage-toggle',
        label: `Toggle Big Lyrics Stage${getShortcutHint(keybinds, 'toggleStage')}`,
        category: 'Stage',
        keywords: 'fullscreen spotify lyrics stage maximize',
        run: () =>
          setStageOpen(!useSuperMusicStore.getState().stageOpen),
      },
      {
        id: 'hyper-island-toggle',
        label: 'Toggle Top Mini-Bar (All Browser Tabs)',
        category: 'Mini-Bar',
        keywords: 'hyperos island top center borderless pill bar floating tabs',
        run: () =>
          updatePolish({
            hyperIsland:
              !useSuperMusicStore.getState().settings.polish.hyperIsland,
          }),
      },
      {
        id: 'pip-toggle',
        label: `Toggle Mini Floating Window${getShortcutHint(keybinds, 'togglePip')}`,
        category: 'Mini-Bar',
        keywords: 'hyperos pip picture in picture floating island pill desktop',
        run: () => setPipOpen(!useSuperMusicStore.getState().pipOpen),
      },
      {
        id: 'adblock-toggle',
        label: 'Toggle Ad & Promo Blocker',
        category: 'Polish',
        keywords: 'ad blocker adblock skip mute promo clean',
        run: () =>
          updatePolish({
            adBlocker: !useSuperMusicStore.getState().settings.polish.adBlocker,
          }),
      },
      {
        id: 'true-shuffle-toggle',
        label: 'Toggle True Fisher-Yates Queue Shuffle',
        category: 'Playlists',
        keywords: 'true shuffle random playlist queue fisher yates',
        run: () =>
          updatePolish({
            trueShuffle:
              !useSuperMusicStore.getState().settings.polish.trueShuffle,
          }),
      },
      {
        id: 'smart-normalizer-toggle',
        label: 'Toggle Smart Loudness Normalizer',
        category: 'Audio',
        keywords: 'volume normalize loudness quiet loud balance steady',
        run: () =>
          updateAudio({
            normalize: !useSuperMusicStore.getState().settings.audio.normalize,
          }),
      },
      {
        id: 'skin-bloom',
        label: 'Spicetify Skin: Bloom Glass',
        category: 'Spicetify',
        keywords: 'spicetify bloom glass cards tabs playlists',
        run: () => updateTheme({ spicetifySkin: 'bloom' }),
      },
      {
        id: 'skin-comfy',
        label: 'Spicetify Skin: Comfy Rounded',
        category: 'Spicetify',
        keywords: 'spicetify comfy cozy rounded boxes',
        run: () => updateTheme({ spicetifySkin: 'comfy' }),
      },
      {
        id: 'skin-sleek',
        label: 'Spicetify Skin: Sleek Studio',
        category: 'Spicetify',
        keywords: 'spicetify sleek minimal compact studio',
        run: () => updateTheme({ spicetifySkin: 'sleek' }),
      },
      {
        id: 'skin-catppuccin',
        label: 'Spicetify Skin: Catppuccin Velvet',
        category: 'Spicetify',
        keywords: 'spicetify catppuccin mocha pastel velvet',
        run: () => updateTheme({ spicetifySkin: 'catppuccin' }),
      },
      {
        id: 'share-card',
        label: 'Create Lyric Share Card',
        category: 'Share',
        keywords: 'quote png image card share',
        run: () =>
          openShareCard(
            lyrics?.lines.slice(0, 3).map((l) => l.text) ?? [nowPlaying.title]
          ),
      },
      {
        id: 'playpause',
        label: nowPlaying.isPlaying ? 'Pause Playback' : 'Play Playback',
        category: 'Playback',
        keywords: 'play pause toggle music',
        run: () => executePlayerCommand('playpause'),
      },
      {
        id: 'next',
        label: 'Next Track',
        category: 'Playback',
        keywords: 'skip forward next song',
        run: () => executePlayerCommand('next'),
      },
      {
        id: 'prev',
        label: 'Previous Track',
        category: 'Playback',
        keywords: 'back previous song',
        run: () => executePlayerCommand('previous'),
      },
      {
        id: 'like',
        label: 'Toggle Like Current Track',
        category: 'Playback',
        keywords: 'heart favorite love like',
        run: () => executePlayerCommand('like'),
      },
      {
        id: 'mashup-toggle',
        label: 'Toggle DJ Mashup Crossfade Overlap',
        category: 'Audio',
        keywords: 'mashup crossfade dj blend mix overlap transition',
        run: () =>
          updateAudio({
            fadeEnabled: true,
            mashupCrossfade:
              !useSuperMusicStore.getState().settings.audio.mashupCrossfade,
          }),
      },
      {
        id: 'fade-toggle',
        label: 'Toggle Smooth Track Fade-In / Fade-Out',
        category: 'Audio',
        keywords: 'fade crossfade transition smooth song end start',
        run: () =>
          updateAudio({
            fadeEnabled:
              !useSuperMusicStore.getState().settings.audio.fadeEnabled,
          }),
      },
      {
        id: 'viz-toggle',
        label: `Toggle Music Visuals${getShortcutHint(keybinds, 'toggleVisualizer')}`,
        category: 'Sound',
        keywords: 'visualizer canvas spectrum bars',
        run: () =>
          updateVisualizer({
            enabled: !useSuperMusicStore.getState().settings.visualizer.enabled,
          }),
      },
      {
        id: 'cinema-toggle',
        label: `Toggle Cinema Mode${getShortcutHint(keybinds, 'toggleCinema')}`,
        category: 'Polish',
        keywords: 'cinema hide nav sidebar',
        run: () =>
          updatePolish({
            cinemaMode: !useSuperMusicStore.getState().settings.polish.cinemaMode,
          }),
      },
      {
        id: 'cinema-artist-toggle',
        label: 'Toggle Cinema Artist Page',
        category: 'Polish',
        keywords: 'cinema artist fold collapse hide show video',
        run: () =>
          updatePolish({
            cinemaArtistCollapsed:
              !useSuperMusicStore.getState().settings.polish
                .cinemaArtistCollapsed,
          }),
      },
      {
        id: 'search-lyrics',
        label: 'Search Lyrics on Google',
        category: 'Tools',
        keywords: 'lyrics google search',
        run: () => {
          const q = `${nowPlaying.title} ${nowPlaying.artist}`.trim();
          if (q) void sendRuntimeMessage({ type: 'SEARCH_LYRICS', query: q });
        },
      },
      {
        id: 'sleep-30',
        label: 'Set Sleep Timer: 30 Minutes',
        category: 'Tools',
        keywords: 'sleep timer fade pause',
        run: () =>
          setSleepTimer({
            active: true,
            mode: 'minutes',
            endsAt: Date.now() + 30 * 60_000,
          }),
      },
      {
        id: 'sleep-eot',
        label: 'Set Sleep Timer: End of Track',
        category: 'Tools',
        keywords: 'sleep timer end of track',
        run: () =>
          setSleepTimer({
            active: true,
            mode: 'end-of-track',
            endsAt: null,
          }),
      },
    ];

    (
      [
        ['ambient', 'Theme: Ambient Mesh'],
        ['oled', 'Theme: OLED Noir'],
        ['dynamic', 'Theme: Dynamic Tint'],
        ['frosted', 'Theme: Frosted Glass'],
        ['off', 'Theme: Default YTM'],
      ] as Array<[ThemeId, string]>
    ).forEach(([id, label]) => {
      list.push({
        id: `theme-${id}`,
        label,
        category: 'Theme',
        keywords: `theme color ${id}`,
        run: () => updateTheme({ active: id }),
      });
    });

    (Object.keys(VIBE_PRESETS) as VibeModeId[]).forEach((mode) => {
      list.push({
        id: `vibe-${mode}`,
        label: `Audio Vibe: ${VIBE_PRESETS[mode].label}`,
        category: 'Audio Studio',
        keywords: `vibe audio fx slowed reverb nightcore studio ${mode}`,
        run: () => applyVibeMode(mode),
      });
    });

    (
      [
        'flat',
        'bass-boost',
        'vocal',
        'late-night',
        'electronic',
        'acoustic',
      ] as Exclude<EqPresetId, 'custom'>[]
    ).forEach((preset) => {
      list.push({
        id: `eq-${preset}`,
        label: `EQ Preset: ${preset}`,
        category: 'Equalizer',
        keywords: `eq equalizer preset ${preset}`,
        run: () => applyEqPreset(preset),
      });
    });

    (
      [
        ['ambient-pulse', 'Visualizer: Ambient Pulse'],
        ['spectrum-bars', 'Visualizer: Spectrum Bars'],
        ['silk-wave', 'Visualizer: Silk Wave'],
        ['orbital-rings', 'Visualizer: Orbital Rings'],
      ] as Array<[VisualizerId, string]>
    ).forEach(([id, label]) => {
      list.push({
        id: `viz-${id}`,
        label,
        category: 'Visualizer',
        keywords: `visualizer ${id}`,
        run: () => updateVisualizer({ active: id, enabled: true }),
      });
    });

    return list;
  }, [
    nowPlaying.isPlaying,
    nowPlaying.title,
    nowPlaying.artist,
    keybinds,
    lyrics,
    setStageOpen,
    setPipOpen,
    setTourOpen,
    openShareCard,
    updateTheme,
    updateVisualizer,
    updateAudio,
    applyEqPreset,
    applyVibeMode,
    updatePolish,
    setSleepTimer,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  if (!open) return null;

  const runItem = (item: CommandAction | undefined) => {
    if (!item) return;
    item.run();
    setOpen(false);
  };

  return (
    <div className="sm-modal-backdrop" onClick={() => setOpen(false)}>
      <div className="sm-cmd-box" onClick={(e) => e.stopPropagation()}>
        <div className="sm-cmd-input-wrap">
          <Search size={16} style={{ color: 'rgb(255 255 255 / 0.5)' }} />
          <input
            ref={inputRef}
            type="text"
            className="sm-cmd-input"
            placeholder="Type a command… (e.g. stage, slowed, oled, bass, pip)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(filtered.length - 1, c + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(filtered[cursor]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '10.5px',
              color: 'rgb(255 255 255 / 0.45)',
              padding: '2px 6px',
              borderRadius: '6px',
              border: '1px solid rgb(255 255 255 / 0.12)',
              whiteSpace: 'nowrap',
            }}
          >
            <Command size={10} />
            {keybinds.enabled
              ? formatKeyCombo(keybinds.shortcuts.toggleCommandPalette)
              : 'Esc'}
          </span>
        </div>

        <div className="sm-cmd-list">
          {filtered.length === 0 ? (
            <div
              style={{
                padding: '22px',
                textAlign: 'center',
                fontSize: '12.5px',
                color: 'rgb(255 255 255 / 0.45)',
              }}
            >
              No matching commands
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`sm-cmd-item ${
                  idx === cursor ? 'sm-cmd-item--active' : ''
                }`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => runItem(item)}
              >
                <span>{item.label}</span>
                <span className="sm-cmd-cat">{item.category}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
