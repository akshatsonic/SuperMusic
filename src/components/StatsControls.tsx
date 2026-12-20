import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Disc3,
  Download,
  Flame,
  History,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { renderRecapCardPng } from '../lib/share/renderRecapCard';
import {
  formatListeningDuration,
  getLastNDaysSeries,
  getTodayKey,
  getTopArtists,
  getTopTracks,
  getTrackStatForTrack,
  searchHistoryEntries,
} from '../lib/stats/statsUtils';
import { sendRuntimeMessage, useSuperMusicStore } from '../shared/store';
import { Button, Card, Input, SectionLabel } from './ui';

type StatsSubTab = 'overview' | 'history';

function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function StatsControls() {
  const [subTab, setSubTab] = useState<StatsSubTab>('overview');
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const stats = useSuperMusicStore((s) => s.stats);
  const palette = useSuperMusicStore((s) => s.palette);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const resetStats = useSuperMusicStore((s) => s.resetStats);

  const todaySec = stats.dailySeconds[getTodayKey()] ?? 0;
  const topTracks = useMemo(
    () => getTopTracks(stats, 8, query),
    [stats, query]
  );
  const topArtists = useMemo(() => getTopArtists(stats, 6), [stats]);
  const historyList = useMemo(
    () => searchHistoryEntries(stats, query, 40),
    [stats, query]
  );
  const last7Days = useMemo(() => getLastNDaysSeries(stats, 7), [stats]);
  const maxDaySec = Math.max(1, ...last7Days.map((d) => d.seconds));
  const currentTrackStat = useMemo(
    () => getTrackStatForTrack(stats, nowPlaying.title, nowPlaying.artist),
    [stats, nowPlaying.title, nowPlaying.artist]
  );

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

  const handlePlayTrack = (videoId: string | null) => {
    if (!videoId) return;
    void sendRuntimeMessage({ type: 'PLAY_YTM_ENDPOINT', videoId });
  };

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="grid grid-cols-2 gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-1">
        {(
          [
            ['overview', 'Overview', BarChart3],
            ['history', 'History', History],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] py-1.5 text-[11px] font-medium transition ${
              subTab === id
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[var(--muted-foreground)]">
            <Clock size={11} />
            Total
          </div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--foreground)]">
            {formatListeningDuration(stats.totalSeconds)}
          </div>
        </Card>

        <Card className="p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[var(--muted-foreground)]">
            <Flame size={11} />
            Today
          </div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--foreground)]">
            {formatListeningDuration(todaySec)}
          </div>
        </Card>

        <Card className="p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[var(--muted-foreground)]">
            <BarChart3 size={11} />
            Plays
          </div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--foreground)]">
            {stats.totalPlays}
          </div>
        </Card>
      </div>

      {currentTrackStat && (
        <Card className="flex items-center justify-between gap-2 border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-[11px]">
          <span className="truncate font-medium text-[var(--foreground)]">
            Now: {currentTrackStat.title}
          </span>
          <span className="shrink-0 tabular-nums font-medium text-[var(--foreground)] opacity-85">
            {currentTrackStat.plays} {currentTrackStat.plays === 1 ? 'play' : 'plays'} •{' '}
            {formatListeningDuration(currentTrackStat.seconds)}
          </span>
        </Card>
      )}

      {subTab === 'overview' && (
        <>
          <Card className="p-3">
            <div className="mb-2 flex items-center justify-between">
              <SectionLabel className="mb-0">Last 7 Days</SectionLabel>
              <Button
                variant="secondary"
                size="xs"
                disabled={exporting || stats.totalPlays === 0}
                onClick={() => void handleShareRecap()}
              >
                <Download size={11} />
                {exporting ? 'Rendering...' : 'Recap PNG'}
              </Button>
            </div>
            <div className="flex h-16 items-end gap-1.5">
              {last7Days.map((d) => {
                const pct = Math.max(8, Math.round((d.seconds / maxDaySec) * 100));
                return (
                  <div
                    key={d.key}
                    className="flex flex-1 flex-col items-center gap-1"
                    title={`${d.label}: ${formatListeningDuration(d.seconds)}`}
                  >
                    <div className="flex h-11 w-full items-end">
                      <div
                        className="w-full rounded-t-sm transition-all"
                        style={{
                          height: `${pct}%`,
                          background:
                            d.seconds > 0
                              ? 'var(--sm-accent, #e4e4e7)'
                              : 'var(--border)',
                          opacity: d.seconds > 0 ? 0.88 : 0.6,
                        }}
                      />
                    </div>
                    <span className="text-[9px] font-medium text-[var(--muted-foreground)]">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted-foreground)]"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search top tracks..."
              className="pl-8"
            />
          </div>

          <div>
            <SectionLabel>Top Tracks</SectionLabel>
            {topTracks.length === 0 ? (
              <Card
                subtle
                className="p-4 text-center text-xs text-[var(--muted-foreground)]"
              >
                Play tracks on YouTube Music to build your local stats.
              </Card>
            ) : (
              <div className="space-y-1.5">
                {topTracks.map((t, idx) => (
                  <Card
                    key={`${t.title}-${t.artist}-${idx}`}
                    subtle
                    className="flex items-center gap-2.5 px-2.5 py-2"
                  >
                    {t.artworkUrl ? (
                      <img
                        src={t.artworkUrl}
                        alt=""
                        className="h-8 w-8 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--muted)] text-[var(--muted-foreground)]">
                        <Disc3 size={14} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-[var(--foreground)]">
                        {t.title}
                      </div>
                      <div className="truncate text-[10.5px] text-[var(--muted-foreground)]">
                        {t.artist}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-medium tabular-nums text-[var(--foreground)]">
                        {formatListeningDuration(t.seconds)}
                      </div>
                      <div className="text-[10px] text-[var(--muted-foreground)]">
                        {t.plays} {t.plays === 1 ? 'play' : 'plays'}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {topArtists.length > 0 && (
            <div>
              <SectionLabel>Top Artists</SectionLabel>
              <div className="flex flex-wrap gap-1.5">
                {topArtists.map((a) => (
                  <span
                    key={a.artist}
                    className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--foreground)]"
                  >
                    {a.artist} • {formatListeningDuration(a.seconds)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={() => {
              if (confirmClear) {
                resetStats();
                setConfirmClear(false);
              } else {
                setConfirmClear(true);
                window.setTimeout(() => setConfirmClear(false), 3000);
              }
            }}
          >
            <Trash2 size={13} />
            {confirmClear ? 'Click again to confirm clear' : 'Clear Local Stats'}
          </Button>
        </>
      )}

      {subTab === 'history' && (
        <>
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted-foreground)]"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search play history..."
              className="pl-8"
            />
          </div>

          {historyList.length === 0 ? (
            <Card
              subtle
              className="p-4 text-center text-xs text-[var(--muted-foreground)]"
            >
              No play history recorded yet.
            </Card>
          ) : (
            <div className="space-y-1.5">
              {historyList.map((entry, idx) => (
                <Card
                  key={`${entry.playedAt}-${idx}`}
                  subtle
                  className="flex items-center gap-2.5 px-2.5 py-2"
                >
                  {entry.artworkUrl ? (
                    <img
                      src={entry.artworkUrl}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--muted)] text-[var(--muted-foreground)]">
                      <Disc3 size={14} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-[var(--foreground)]">
                      {entry.title}
                    </div>
                    <div className="truncate text-[10.5px] text-[var(--muted-foreground)]">
                      {entry.artist} • {formatRelativeTime(entry.playedAt)}
                    </div>
                  </div>
                  {entry.videoId && (
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => handlePlayTrack(entry.videoId)}
                      title="Play this track"
                    >
                      <Play size={11} fill="currentColor" />
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
