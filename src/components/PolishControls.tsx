import { useSuperMusicStore } from '../shared/store';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';

export function PolishControls() {
  const polish = useSuperMusicStore((s) => s.settings.polish);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);

  return (
    <div className="space-y-2.5">
      <SettingRow
        title="HyperOS Top Island"
        subtitle="Borderless pill snapped to top-center on all browser tabs"
        right={
          <ToggleSwitch
            label="HyperOS Top Island"
            checked={polish.hyperIsland}
            onChange={(hyperIsland) => updatePolish({ hyperIsland })}
          />
        }
      />

      <SettingRow
        title="Ad & Promo Blocker"
        subtitle="Block ad networks, hide overlays & auto-skip/mute ads"
        right={
          <ToggleSwitch
            label="Ad & Promo Blocker"
            checked={polish.adBlocker}
            onChange={(adBlocker) => updatePolish({ adBlocker })}
          />
        }
      />

      <SettingRow
        title="Spicetify Glass Boxes"
        subtitle="Frosted glass cards for shelves, playlists & queue"
        right={
          <ToggleSwitch
            label="Spicetify Glass Boxes"
            checked={polish.glassPlaylistBoxes}
            onChange={(glassPlaylistBoxes) =>
              updatePolish({ glassPlaylistBoxes })
            }
          />
        }
      />

      <SettingRow
        title="Tactile Card Hover Lift"
        subtitle="Elevate cards with cover-matched accent glow"
        right={
          <ToggleSwitch
            label="Tactile Card Hover Lift"
            checked={polish.hoverCardLift}
            onChange={(hoverCardLift) => updatePolish({ hoverCardLift })}
          />
        }
      />

      <SettingRow
        title="Compact Playlist Rows"
        subtitle="Spicetify Sleek high-density tracklist rows"
        right={
          <ToggleSwitch
            label="Compact Playlist Rows"
            checked={polish.compactTrackRows}
            onChange={(compactTrackRows) => updatePolish({ compactTrackRows })}
          />
        }
      />

      <SettingRow
        title="Modern Geometric Font"
        subtitle="Plus Jakarta Sans across YouTube Music & UI"
        right={
          <ToggleSwitch
            label="Modern Geometric Font"
            checked={polish.modernFont}
            onChange={(modernFont) => updatePolish({ modernFont })}
          />
        }
      />

      <SettingRow
        title="Floating Player Bar"
        subtitle="Detached glass pill dock at bottom"
        right={
          <ToggleSwitch
            label="Floating Player Bar"
            checked={polish.floatingPlayerBar}
            onChange={(floatingPlayerBar) => updatePolish({ floatingPlayerBar })}
          />
        }
      />

      <SettingRow
        title="Hi-Res Album Art"
        subtitle="Auto-upgrade thumbnails to 1200x1200"
        right={
          <ToggleSwitch
            label="Hi-Res Album Art"
            checked={polish.hiResArtwork}
            onChange={(hiResArtwork) => updatePolish({ hiResArtwork })}
          />
        }
      />

      <SettingRow
        title="Enhanced Lyrics"
        subtitle="Larger editorial font & crisp spacing"
        right={
          <ToggleSwitch
            label="Enhanced Lyrics"
            checked={polish.enhancedLyrics}
            onChange={(enhancedLyrics) => updatePolish({ enhancedLyrics })}
          />
        }
      />

      {polish.enhancedLyrics && (
        <SliderField
          label="Lyrics Font Size"
          valueLabel={`${polish.lyricsFontSize}px`}
          min={16}
          max={30}
          step={1}
          value={polish.lyricsFontSize}
          onChange={(lyricsFontSize) => updatePolish({ lyricsFontSize })}
        />
      )}

      <SettingRow
        title="Cinema Mode"
        subtitle="3/4 split: Video/Cover top-left + Artist Profile & Albums below"
        right={
          <ToggleSwitch
            label="Cinema Mode"
            checked={polish.cinemaMode}
            onChange={(cinemaMode) => updatePolish({ cinemaMode })}
          />
        }
      />

      {polish.cinemaMode && (
        <SettingRow
          title="Cinema Top Card View"
          subtitle="Switch between maximized Music Video and Hi-Res Song Cover"
          right={
            <div className="inline-flex rounded-full border border-white/10 bg-white/[0.06] p-0.5">
              {(['video', 'cover'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePolish({ cinemaMediaView: mode })}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize transition ${
                    polish.cinemaMediaView === mode
                      ? 'bg-violet-500 text-white'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          }
        />
      )}

      <SettingRow
        title="Hide Upgrade Prompts"
        subtitle="Remove YouTube Music Premium banners"
        right={
          <ToggleSwitch
            label="Hide Upgrade Prompts"
            checked={polish.hideUpgradePrompts}
            onChange={(hideUpgradePrompts) =>
              updatePolish({ hideUpgradePrompts })
            }
          />
        }
      />

      <SettingRow
        title="Hide Cast Button"
        subtitle="Keep the top navigation bar clean"
        right={
          <ToggleSwitch
            label="Hide Cast Button"
            checked={polish.hideCast}
            onChange={(hideCast) => updatePolish({ hideCast })}
          />
        }
      />

      <SettingRow
        title="Hide Dislike Button"
        subtitle="Minimalist player bar actions"
        right={
          <ToggleSwitch
            label="Hide Dislike Button"
            checked={polish.hideDislike}
            onChange={(hideDislike) => updatePolish({ hideDislike })}
          />
        }
      />
    </div>
  );
}
