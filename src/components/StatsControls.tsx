import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Disc3,
  Download,
  Flame,
  History,
  Play,
  Radio,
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
import type { LastFmResponse } from '../shared/types';
import { SettingRow, ToggleSwitch } from './UiPrimitives';

type StatsSubTab = 'overview' | 'history' | 'lastfm';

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

  // Last.fm auth form states (password is only used once to get a sessionKey, never stored)
  const [lfmPassword, setLfmPassword] = useState('');
  const [lfmStatus, setLfmStatus] = useState<string | null>(null);
  const [lfmBusy, setLfmBusy] = useState(false);

  const stats = useSuperMusicStore((s) => s.stats);
  const palette = useSuperMusicStore((s) => s.palette);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const lastfm = useSuperMusicStore((s) => s.settings.utilities.lastfm);
  const resetStats = useSuperMusicStore((s) => s.resetStats);
  const updateLastFm = useSuperMusicStore((s) => s.updateLastFm);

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
  const maxDaySec = Math.max(
    1,
    ...last7Days.map((d) => d.seconds)
  );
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

  const handleConnectLastFm = async () => {
    if (!lastfm.apiKey || !lastfm.apiSecret || !lastfm.username || !lfmPassword) {
      setLfmStatus('Fill in API Key, Secret, Username, and Password first.');
      return;
    }
    setLfmBusy(true);
    setLfmStatus('Signing into Last.fm...');
    try {
      const res = await sendRuntimeMessage<LastFmResponse>({
        type: 'LASTFM_REQUEST',
        params: {
          method: 'auth.getMobileSession',
          api_key: lastfm.apiKey.trim(),
          username: lastfm.username.trim(),
          password: lfmPassword,
        },
        apiSecret: lastfm.apiSecret.trim(),
      });
      const session = res?.ok
        ? (res.data.session as { key?: string; name?: string } | undefined)
        : undefined;
      if (res?.ok && session?.key) {
        updateLastFm({
          enabled: true,
          sessionKey: session.key,
          username: session.name || lastfm.username.trim(),
        });
        setLfmPassword('');
        setLfmStatus(`Connected as ${session.name || lastfm.username}!`);
      } else {
        setLfmStatus(
          res && !res.ok ? res.error : 'Could not sign into Last.fm.'
        );
      }
    } finally {
      setLfmBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
        {(
          [
            ['overview', 'Live Recap', BarChart3],
            ['history', 'History', History],
            ['lastfm', 'Last.fm', Radio],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              subTab === id
                ? 'bg-violet-500 text-white shadow'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-white/50">
            <Clock size={11} />
            Total
          </div>
          <div className="mt-1 text-sm font-bold text-white">
            {formatListeningDuration(stats.totalSeconds)}
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-white/50">
            <Flame size={11} />
            Today
          </div>
          <div className="mt-1 text-sm font-bold text-white">
            {formatListeningDuration(todaySec)}
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-white/50">
            <BarChart3 size={11} />
            Plays
          </div>
          <div className="mt-1 text-sm font-bold text-white">
            {stats.totalPlays}
          </div>
        </div>
      </div>

      {/* Current Track Live Counter */}
      {currentTrackStat && (
        <div className="flex items-center justify-between rounded-xl border border-violet-400/25 bg-violet-500/12 px-3 py-2 text-[11px]">
          <span className="truncate font-semibold text-white">
            Now: {currentTrackStat.title}
          </span>
          <span className="shrink-0 font-bold text-violet-200">
            {currentTrackStat.plays} {currentTrackStat.plays === 1 ? 'play' : 'plays'} •{' '}
            {formatListeningDuration(currentTrackStat.seconds)}
          </span>
        </div>
      )}

      {subTab === 'overview' && (
        <>
          {/* 7-Day Activity Bar Chart */}
          <div className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-white/45 uppercase">
                Last 7 Days
              </span>
              <button
                type="button"
                disabled={exporting || stats.totalPlays === 0}
                onClick={() => void handleShareRecap()}
                className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-500/20 px-2.5 py-1 text-[10.5px] font-bold text-violet-100 transition hover:bg-violet-500/35 disabled:opacity-45"
              >
                <Download size={11} />
                {exporting ? 'Rendering...' : 'Download Recap PNG'}
              </button>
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
                        className="w-full rounded-t-md bg-gradient-to-t from-violet-500/70 to-fuchsia-400/90 transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-semibold text-white/50">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Search Tracks */}
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-white/45"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your top tracks..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-white/40 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
              Top Tracks (On-Device)
            </div>
            {topTracks.length === 0 ? (
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-center text-xs text-white/45">
                Play tracks on YouTube Music to build your local stats.
              </div>
            ) : (
              <div className="space-y-1.5">
                {topTracks.map((t, idx) => (
                  <div
                    key={`${t.title}-${t.artist}-${idx}`}
                    className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-2"
                  >
                    {t.artworkUrl ? (
                      <img
                        src={t.artworkUrl}
                        alt=""
                        className="h-8 w-8 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/40">
                        <Disc3 size={14} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-white">
                        {t.title}
                      </div>
                      <div className="truncate text-[10.5px] text-white/50">
                        {t.artist}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold text-white/85">
                        {formatListeningDuration(t.seconds)}
                      </div>
                      <div className="text-[10px] text-white/45">
                        {t.plays} {t.plays === 1 ? 'play' : 'plays'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {topArtists.length > 0 && (
            <div>
              <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
                Top Artists
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topArtists.map((a) => (
                  <span
                    key={a.artist}
                    className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-white/80"
                  >
                    {a.artist} • {formatListeningDuration(a.seconds)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => resetStats()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <Trash2 size={13} />
            Clear Local Stats
          </button>
        </>
      )}

      {subTab === 'history' && (
        <>
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-white/45"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search play history..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-white/40 focus:border-violet-400 focus:outline-none"
            />
          </div>

          {historyList.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-center text-xs text-white/45">
              No play history recorded yet.
            </div>
          ) : (
            <div className="space-y-1.5">
              {historyList.map((entry, idx) => (
                <div
                  key={`${entry.playedAt}-${idx}`}
                  className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-2"
                >
                  {entry.artworkUrl ? (
                    <img
                      src={entry.artworkUrl}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/40">
                      <Disc3 size={14} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-white">
                      {entry.title}
                    </div>
                    <div className="truncate text-[10.5px] text-white/50">
                      {entry.artist} • {formatRelativeTime(entry.playedAt)}
                    </div>
                  </div>
                  {entry.videoId && (
                    <button
                      type="button"
                      onClick={() => handlePlayTrack(entry.videoId)}
                      title="Play this track"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-violet-500"
                    >
                      <Play size={11} fill="currentColor" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === 'lastfm' && (
        <div className="space-y-2.5">
          <SettingRow
            title="Last.fm Scrobbling"
            subtitle={
              lastfm.sessionKey
                ? `Connected as ${lastfm.username}`
                : 'Send live Now Playing & scrobble plays to Last.fm'
            }
            right={
              <ToggleSwitch
                label="Last.fm Scrobbling"
                checked={lastfm.enabled}
                onChange={(enabled) => updateLastFm({ enabled })}
              />
            }
          />

          <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs">
            <div className="text-[11px] font-bold text-white/80">
              {lastfm.sessionKey
                ? `Authenticated (${lastfm.username})`
                : 'Connect Your Last.fm Account'}
            </div>
            <input
              type="text"
              value={lastfm.apiKey}
              onChange={(e) => updateLastFm({ apiKey: e.target.value })}
              placeholder="Last.fm API Key"
              className="w-full rounded-lg border border-white/12 bg-black/30 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:border-violet-400 focus:outline-none"
            />
            <input
              type="password"
              value={lastfm.apiSecret}
              onChange={(e) => updateLastFm({ apiSecret: e.target.value })}
              placeholder="Last.fm Shared Secret"
              className="w-full rounded-lg border border-white/12 bg-black/30 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:border-violet-400 focus:outline-none"
            />
            <input
              type="text"
              value={lastfm.username}
              onChange={(e) => updateLastFm({ username: e.target.value })}
              placeholder="Last.fm Username"
              className="w-full rounded-lg border border-white/12 bg-black/30 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:border-violet-400 focus:outline-none"
            />
            <input
              type="password"
              value={lfmPassword}
              onChange={(e) => setLfmPassword(e.target.value)}
              placeholder="Last.fm Password (used once for session token)"
              className="w-full rounded-lg border border-white/12 bg-black/30 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:border-violet-400 focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={lfmBusy}
                onClick={() => void handleConnectLastFm()}
                className="flex-1 rounded-xl bg-violet-500 py-1.5 text-[11px] font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {lfmBusy ? 'Connecting...' : 'Sign In & Save Token'}
              </button>
              {lastfm.sessionKey && (
                <button
                  type="button"
                  onClick={() =>
                    updateLastFm({ enabled: false, sessionKey: '' })
                  }
                  className="rounded-xl border border-rose-500/25 bg-rose-500/15 px-3 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  Disconnect
                </button>
              )}
            </div>
            {lfmStatus && (
              <div className="rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[10.5px] text-violet-200">
                {lfmStatus}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
