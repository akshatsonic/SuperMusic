import { syncNativeAvMode } from '../content/dom/ytmSelectors';
import { useSuperMusicStore } from '../shared/store';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';
import { SectionLabel } from './ui';

export function PolishControls() {
  const polish = useSuperMusicStore((s) => s.settings.polish);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Views &amp; Mini-Bars</SectionLabel>
        <div className="space-y-2">
          <SettingRow
            title="Top Mini-Bar on All Tabs"
            subtitle="Tiny pill at top-center while browsing other sites"
            right={
              <ToggleSwitch
                label="Top Mini-Bar on All Tabs"
                checked={polish.hyperIsland}
                onChange={(hyperIsland) => updatePolish({ hyperIsland })}
              />
            }
          />

          <SettingRow
            title="Cinema Mode"
            subtitle="Big video/cover at top + Artist Bio & Albums below"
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
              title="Cinema Shows Video or Cover"
              subtitle="Pick what appears inside the main box"
              right={
                <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--muted)] p-0.5">
                  {(['video', 'cover'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        updatePolish({ cinemaMediaView: mode });
                        syncNativeAvMode(mode);
                      }}
                      className={`cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-medium capitalize transition ${
                        polish.cinemaMediaView === mode
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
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
            title="Floating Bottom Player Bar"
            subtitle="Rounded glass play bar at the bottom of the screen"
            right={
              <ToggleSwitch
                label="Floating Bottom Player Bar"
                checked={polish.floatingPlayerBar}
                onChange={(floatingPlayerBar) =>
                  updatePolish({ floatingPlayerBar })
                }
              />
            }
          />
        </div>
      </div>

      <div>
        <SectionLabel>Playlists &amp; True Shuffle</SectionLabel>
        <div className="space-y-2">
          <SettingRow
            title="Playlist Search, Sort &amp; Duplicates"
            subtitle="Filter tracks, sort A-Z/duration &amp; highlight duplicates"
            right={
              <ToggleSwitch
                label="Playlist Search, Sort & Duplicates"
                checked={polish.playlistTools}
                onChange={(playlistTools) => updatePolish({ playlistTools })}
              />
            }
          />

          <SettingRow
            title="Sidebar Playlist Folders"
            subtitle="Group your library playlists into collapsible folders"
            right={
              <ToggleSwitch
                label="Sidebar Playlist Folders"
                checked={polish.playlistFolders}
                onChange={(playlistFolders) =>
                  updatePolish({ playlistFolders })
                }
              />
            }
          />

          <SettingRow
            title="True Fisher-Yates Shuffle"
            subtitle="Unbiased random order across every loaded queue song"
            right={
              <ToggleSwitch
                label="True Fisher-Yates Shuffle"
                checked={polish.trueShuffle}
                onChange={(trueShuffle) => updatePolish({ trueShuffle })}
              />
            }
          />
        </div>
      </div>

      <div>
        <SectionLabel>Block Ads &amp; Clutter</SectionLabel>
        <div className="space-y-2">
          <SettingRow
            title="Block Ads &amp; Popups"
            subtitle="Automatically skips/mutes ads and hides promos"
            right={
              <ToggleSwitch
                label="Block Ads & Popups"
                checked={polish.adBlocker}
                onChange={(adBlocker) => updatePolish({ adBlocker })}
              />
            }
          />

          <SettingRow
            title="Hide Premium Upsells"
            subtitle="Remove annoying 'Get Music Premium' banners"
            right={
              <ToggleSwitch
                label="Hide Premium Upsells"
                checked={polish.hideUpgradePrompts}
                onChange={(hideUpgradePrompts) =>
                  updatePolish({ hideUpgradePrompts })
                }
              />
            }
          />

          <SettingRow
            title="Hide Cast Button"
            subtitle="Declutter the top bar if you never cast to TV"
            right={
              <ToggleSwitch
                label="Hide Cast Button"
                checked={polish.hideCast}
                onChange={(hideCast) => updatePolish({ hideCast })}
              />
            }
          />

          <SettingRow
            title="Hide Thumbs-Down Button"
            subtitle="Cleaner bottom player bar"
            right={
              <ToggleSwitch
                label="Hide Thumbs-Down Button"
                checked={polish.hideDislike}
                onChange={(hideDislike) => updatePolish({ hideDislike })}
              />
            }
          />

          <SettingRow
            title="Hide Thumbs-Up Button"
            subtitle="Cleaner bottom player bar"
            right={
              <ToggleSwitch
                label="Hide Thumbs-Up Button"
                checked={polish.hideLike}
                onChange={(hideLike) => updatePolish({ hideLike })}
              />
            }
          />
        </div>
      </div>

      <div>
        <SectionLabel>Cards, Lyrics &amp; Text</SectionLabel>
        <div className="space-y-2">
          <SettingRow
            title="Frosted Song Cards"
            subtitle="Soft glass boxes around playlists &amp; side queue"
            right={
              <ToggleSwitch
                label="Frosted Song Cards"
                checked={polish.glassPlaylistBoxes}
                onChange={(glassPlaylistBoxes) =>
                  updatePolish({ glassPlaylistBoxes })
                }
              />
            }
          />

          <SettingRow
            title="Lift Cards on Mouse Hover"
            subtitle="Cards gently pop forward when you point at them"
            right={
              <ToggleSwitch
                label="Lift Cards on Mouse Hover"
                checked={polish.hoverCardLift}
                onChange={(hoverCardLift) => updatePolish({ hoverCardLift })}
              />
            }
          />

          <SettingRow
            title="Compact Song Rows"
            subtitle="Fit more songs on screen at once"
            right={
              <ToggleSwitch
                label="Compact Song Rows"
                checked={polish.compactTrackRows}
                onChange={(compactTrackRows) =>
                  updatePolish({ compactTrackRows })
                }
              />
            }
          />

          <SettingRow
            title="Clean Rounded Font"
            subtitle="Plus Jakarta Sans font across menus &amp; pages"
            right={
              <ToggleSwitch
                label="Clean Rounded Font"
                checked={polish.modernFont}
                onChange={(modernFont) => updatePolish({ modernFont })}
              />
            }
          />

          <SettingRow
            title="HD Album Covers"
            subtitle="Load sharp high-resolution cover pictures"
            right={
              <ToggleSwitch
                label="HD Album Covers"
                checked={polish.hiResArtwork}
                onChange={(hiResArtwork) => updatePolish({ hiResArtwork })}
              />
            }
          />

          <SettingRow
            title="Big Clear Lyrics"
            subtitle="Easier-to-read lyric font inside the side queue"
            right={
              <ToggleSwitch
                label="Big Clear Lyrics"
                checked={polish.enhancedLyrics}
                onChange={(enhancedLyrics) => updatePolish({ enhancedLyrics })}
              />
            }
          />

          {polish.enhancedLyrics && (
            <SliderField
              label="Lyrics Text Size"
              valueLabel={`${polish.lyricsFontSize}px`}
              min={16}
              max={30}
              step={1}
              value={polish.lyricsFontSize}
              onChange={(lyricsFontSize) => updatePolish({ lyricsFontSize })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
