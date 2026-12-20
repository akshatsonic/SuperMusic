import { useMemo, useState } from 'react';
import {
  Disc3,
  Download,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { renderRecapCardPng } from '../../lib/share/renderRecapCard';
import {
  formatListeningDuration,
  getArtistArtworkMap,
  getLastNDaysSeries,
  getTodayKey,
  getTopArtists,
  getTopTracks,
  getTrackStatForTrack,
  getTrackVideoIdFallback,
  searchHistoryEntries,
} from '../../lib/stats/statsUtils';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { HistoryEntry } from '../../shared/types';

type StatsFilter = 'overview' | 'songs' | 'artists' | 'history';
type RangeDays = 7 | 14 | 30;

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(ts));
}

function getHistoryBucket(ts: number, now = Date.now()): string {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const yesterday = today.getTime() - 86_400_000;
  const weekAgo = today.getTime() - 6 * 86_400_000;
  if (ts >= today.getTime()) return 'Today';
  if (ts >= yesterday) return 'Yesterday';
  if (ts >= weekAgo) return 'Earlier this week';
  return 'Older';
}

function groupHistoryEntries(
  entries: HistoryEntry[]
): Array<{ label: string; items: HistoryEntry[] }> {
  const groups = new Map<string, HistoryEntry[]>();
  const now = Date.now();
  for (const entry of entries) {
    const label = getHistoryBucket(entry.playedAt, now);
    const list = groups.get(label);
    if (list) list.push(entry);
    else groups.set(label, [entry]);
  }
  return Array.from(groups.entries()).map(([label, items]) => ({
    label,
    items,
  }));
}

function getArtistInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  const second = parts[1];
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

export function NativeStatsPage() {
  const [filter, setFilter] = useState<StatsFilter>('overview');
  const [rangeDays, setRangeDays] = useState<RangeDays>(7);
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [hoveredDay, setHoveredDay] = useState<{
    label: string;
    seconds: number;
  } | null>(null);

  const stats = useSuperMusicStore((s) => s.stats);
  const palette = useSuperMusicStore((s) => s.palette);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const resetStats = useSuperMusicStore((s) => s.resetStats);

  const todaySec = stats.dailySeconds[getTodayKey()] ?? 0;
  const uniqueArtistsCount = Object.keys(stats.artists).length;
  const uniqueTracksCount = Object.keys(stats.tracks).length;

  const series = useMemo(
    () => getLastNDaysSeries(stats, rangeDays),
    [stats, rangeDays]
  );
  const maxDaySec = Math.max(1, ...series.map((d) => d.seconds));
  const rangeTotalSec = useMemo(
    () => series.reduce((sum, d) => sum + d.seconds, 0),
    [series]
  );

  const topTracks = useMemo(
    () => getTopTracks(stats, filter === 'songs' ? 100 : 10, query),
    [stats, filter, query]
  );
  const topArtists = useMemo(() => {
    const all = getTopArtists(stats, filter === 'artists' ? 60 : 8);
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((a) => a.artist.toLowerCase().includes(q));
  }, [stats, filter, query]);
  const artistArtMap = useMemo(() => getArtistArtworkMap(stats), [stats]);
  const historyList = useMemo(
    () => searchHistoryEntries(stats, query, filter === 'history' ? 150 : 12),
    [stats, query, filter]
  );
  const groupedHistory = useMemo(
    () => groupHistoryEntries(historyList),
    [historyList]
  );
  const currentTrackStat = useMemo(
    () => getTrackStatForTrack(stats, nowPlaying.title, nowPlaying.artist),
    [stats, nowPlaying.title, nowPlaying.artist]
  );

  const handlePlayVideo = (videoId: string | null | undefined) => {
    if (!videoId) return;
    void sendRuntimeMessage({
      type: 'PLAY_YTM_ENDPOINT',
      videoId,
    });
  };

  const handleShareRecap = async () => {
    setExporting(true);
    try {
      const pngUrl = await renderRecapCardPng(stats, palette);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `supermusic-recap-${getTodayKey()}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    resetStats();
  };

  const hasAnyData = stats.totalPlays > 0 || stats.totalSeconds > 0;

  return (
    <div className="sm-ytm-stats">
      {/* YTM-style filter chip bar */}
      <nav className="sm-ytm-chips" aria-label="Stats sections">
        {(
          [
            ['overview', 'Overview'],
            ['songs', 'Top songs'],
            ['artists', 'Top artists'],
            ['history', 'History'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`sm-ytm-chip ${filter === id ? 'sm-ytm-chip--active' : ''}`}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* YTM-style page header */}
      <header className="sm-ytm-header">
        <div className="sm-ytm-header-left">
          <h1 className="sm-ytm-title">Your listening stats</h1>
          <p className="sm-ytm-subtitle">
            {hasAnyData
              ? `${formatListeningDuration(stats.totalSeconds)} listened • ${stats.totalPlays} ${stats.totalPlays === 1 ? 'play' : 'plays'} • ${uniqueTracksCount} songs • ${uniqueArtistsCount} artists`
              : 'Play music on YouTube Music to start building your local listening history.'}
          </p>
        </div>
        <div className="sm-ytm-header-actions">
          {(filter === 'songs' || filter === 'artists' || filter === 'history') && (
            <label className="sm-ytm-search">
              <Search size={15} className="sm-ytm-search-icon" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  filter === 'artists'
                    ? 'Filter artists'
                    : filter === 'history'
                      ? 'Filter history'
                      : 'Filter songs'
                }
              />
            </label>
          )}
          <button
            type="button"
            className="sm-ytm-btn sm-ytm-btn--tonal"
            disabled={exporting || !hasAnyData}
            onClick={() => void handleShareRecap()}
          >
            <Download size={15} />
            <span>{exporting ? 'Exporting…' : 'Share recap'}</span>
          </button>
          {hasAnyData && (
            <button
              type="button"
              className={`sm-ytm-btn sm-ytm-btn--text ${
                confirmClear ? 'sm-ytm-btn--danger' : ''
              }`}
              onClick={handleClearClick}
              title="Clear local listening stats"
            >
              <Trash2 size={15} />
              <span>{confirmClear ? 'Confirm clear' : 'Clear'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Summary metric row (flat hairline style) */}
      {filter === 'overview' && (
        <section className="sm-ytm-metrics" aria-label="Listening summary">
          <div className="sm-ytm-metric">
            <span className="sm-ytm-metric-label">Total time</span>
            <span className="sm-ytm-metric-value">
              {formatListeningDuration(stats.totalSeconds)}
            </span>
          </div>
          <div className="sm-ytm-metric">
            <span className="sm-ytm-metric-label">Today</span>
            <span className="sm-ytm-metric-value">
              {formatListeningDuration(todaySec)}
            </span>
          </div>
          <div className="sm-ytm-metric">
            <span className="sm-ytm-metric-label">Plays</span>
            <span className="sm-ytm-metric-value">
              {stats.totalPlays.toLocaleString()}
            </span>
          </div>
          <div className="sm-ytm-metric">
            <span className="sm-ytm-metric-label">
              {currentTrackStat ? 'Current song' : 'Artists'}
            </span>
            <span className="sm-ytm-metric-value">
              {currentTrackStat
                ? `${currentTrackStat.plays} ${currentTrackStat.plays === 1 ? 'play' : 'plays'}`
                : uniqueArtistsCount.toLocaleString()}
            </span>
            {currentTrackStat && (
              <span className="sm-ytm-metric-sub" title={currentTrackStat.title}>
                {currentTrackStat.title}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Activity bar chart */}
      {filter === 'overview' && (
        <section className="sm-ytm-section">
          <div className="sm-ytm-section-head">
            <div>
              <h2 className="sm-ytm-section-title">Listening activity</h2>
              <p className="sm-ytm-section-sub">
                {hoveredDay
                  ? `${hoveredDay.label}: ${formatListeningDuration(hoveredDay.seconds)}`
                  : `${formatListeningDuration(rangeTotalSec)} in the last ${rangeDays} days`}
              </p>
            </div>
            <div className="sm-ytm-range-chips">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  className={`sm-ytm-chip sm-ytm-chip--sm ${
                    rangeDays === days ? 'sm-ytm-chip--active' : ''
                  }`}
                  onClick={() => setRangeDays(days)}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <div
            className="sm-ytm-chart"
            style={{
              gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
            }}
            onMouseLeave={() => setHoveredDay(null)}
          >
            {series.map((d, idx) => {
              const pct =
                d.seconds > 0
                  ? Math.max(6, Math.round((d.seconds / maxDaySec) * 100))
                  : 2;
              const showLabel =
                rangeDays === 7 ||
                idx === 0 ||
                idx === series.length - 1 ||
                (rangeDays === 14 ? idx % 2 === 0 : idx % 5 === 0);
              return (
                <div
                  key={d.key}
                  className="sm-ytm-bar-col"
                  title={`${d.label}: ${formatListeningDuration(d.seconds)}`}
                  onMouseEnter={() =>
                    setHoveredDay({ label: d.label, seconds: d.seconds })
                  }
                >
                  <div className="sm-ytm-bar-track">
                    <div
                      className={`sm-ytm-bar-fill ${
                        d.seconds === 0 ? 'sm-ytm-bar-fill--empty' : ''
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="sm-ytm-bar-label">
                    {showLabel ? d.label : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Top artists shelf (circular YTM artist cards) */}
      {(filter === 'overview' || filter === 'artists') && (
        <section className="sm-ytm-section">
          <div className="sm-ytm-section-head">
            <h2 className="sm-ytm-section-title">Top artists</h2>
            {filter === 'overview' && uniqueArtistsCount > 8 && (
              <button
                type="button"
                className="sm-ytm-more-btn"
                onClick={() => setFilter('artists')}
              >
                Show all
              </button>
            )}
          </div>
          {topArtists.length === 0 ? (
            <div className="sm-ytm-empty">No artists tracked yet.</div>
          ) : (
            <div
              className={`sm-ytm-artist-grid ${
                filter === 'overview' ? 'sm-ytm-artist-grid--shelf' : ''
              }`}
            >
              {topArtists.map((artist) => {
                const artUrl = artistArtMap.get(artist.artist.trim().toLowerCase());
                return (
                  <div key={artist.artist} className="sm-ytm-artist-card">
                    <div className="sm-ytm-artist-avatar">
                      {artUrl ? (
                        <img src={artUrl} alt={artist.artist} loading="lazy" />
                      ) : (
                        <span>{getArtistInitials(artist.artist)}</span>
                      )}
                    </div>
                    <div className="sm-ytm-artist-name" title={artist.artist}>
                      {artist.artist}
                    </div>
                    <div className="sm-ytm-artist-meta">
                      {formatListeningDuration(artist.seconds)} • {artist.plays}{' '}
                      {artist.plays === 1 ? 'play' : 'plays'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Top songs list (YTM responsive list item rows) */}
      {(filter === 'overview' || filter === 'songs') && (
        <section className="sm-ytm-section">
          <div className="sm-ytm-section-head">
            <h2 className="sm-ytm-section-title">Top songs</h2>
            {filter === 'overview' && uniqueTracksCount > 10 && (
              <button
                type="button"
                className="sm-ytm-more-btn"
                onClick={() => setFilter('songs')}
              >
                Show all
              </button>
            )}
          </div>
          {topTracks.length === 0 ? (
            <div className="sm-ytm-empty">
              {query.trim()
                ? 'No songs match your filter.'
                : 'No songs tracked yet.'}
            </div>
          ) : (
            <div className="sm-ytm-list">
              {topTracks.map((track, idx) => {
                const vid =
                  track.videoId ||
                  getTrackVideoIdFallback(stats, track.title, track.artist);
                return (
                  <div
                    key={`${track.title}-${track.artist}-${idx}`}
                    className={`sm-ytm-row ${vid ? 'sm-ytm-row--playable' : ''}`}
                    onClick={() => handlePlayVideo(vid)}
                    role={vid ? 'button' : undefined}
                    tabIndex={vid ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (vid && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        handlePlayVideo(vid);
                      }
                    }}
                  >
                    <span className="sm-ytm-rank">{idx + 1}</span>
                    <div className="sm-ytm-thumb">
                      {track.artworkUrl ? (
                        <img src={track.artworkUrl} alt="" loading="lazy" />
                      ) : (
                        <div className="sm-ytm-thumb-fallback">
                          <Disc3 size={18} />
                        </div>
                      )}
                      {vid && (
                        <span className="sm-ytm-thumb-play" aria-hidden="true">
                          <Play size={16} fill="currentColor" />
                        </span>
                      )}
                    </div>
                    <div className="sm-ytm-row-main">
                      <div className="sm-ytm-row-title">{track.title}</div>
                      <div className="sm-ytm-row-sub">{track.artist}</div>
                    </div>
                    <div className="sm-ytm-row-stat">
                      {track.plays} {track.plays === 1 ? 'play' : 'plays'}
                    </div>
                    <div className="sm-ytm-row-dur">
                      {formatListeningDuration(track.seconds)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* History list (grouped like YTM /history) */}
      {filter === 'history' && (
        <section className="sm-ytm-section">
          {groupedHistory.length === 0 ? (
            <div className="sm-ytm-empty">
              {query.trim()
                ? 'No history entries match your filter.'
                : 'No play history recorded yet.'}
            </div>
          ) : (
            groupedHistory.map((group) => (
              <div key={group.label} className="sm-ytm-history-group">
                <h2 className="sm-ytm-section-title sm-ytm-history-heading">
                  {group.label}
                </h2>
                <div className="sm-ytm-list">
                  {group.items.map((entry, idx) => (
                    <div
                      key={`${entry.playedAt}-${idx}`}
                      className={`sm-ytm-row ${
                        entry.videoId ? 'sm-ytm-row--playable' : ''
                      }`}
                      onClick={() => handlePlayVideo(entry.videoId)}
                      role={entry.videoId ? 'button' : undefined}
                      tabIndex={entry.videoId ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (
                          entry.videoId &&
                          (e.key === 'Enter' || e.key === ' ')
                        ) {
                          e.preventDefault();
                          handlePlayVideo(entry.videoId);
                        }
                      }}
                    >
                      <div className="sm-ytm-thumb">
                        {entry.artworkUrl ? (
                          <img src={entry.artworkUrl} alt="" loading="lazy" />
                        ) : (
                          <div className="sm-ytm-thumb-fallback">
                            <Disc3 size={18} />
                          </div>
                        )}
                        {entry.videoId && (
                          <span className="sm-ytm-thumb-play" aria-hidden="true">
                            <Play size={16} fill="currentColor" />
                          </span>
                        )}
                      </div>
                      <div className="sm-ytm-row-main">
                        <div className="sm-ytm-row-title">{entry.title}</div>
                        <div className="sm-ytm-row-sub">
                          {entry.artist} • {formatRelativeTime(entry.playedAt)}
                        </div>
                      </div>
                      <div className="sm-ytm-row-dur">
                        {formatListeningDuration(entry.seconds)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
