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
import { renderRecapCardPng } from '../../lib/share/renderRecapCard';
import {
  formatListeningDuration,
  getLastNDaysSeries,
  getTodayKey,
  getTopArtists,
  getTopTracks,
  getTrackStatForTrack,
  searchHistoryEntries,
} from '../../lib/stats/statsUtils';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { LastFmResponse } from '../../shared/types';

type SubTab = 'overview' | 'history' | 'lastfm';

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function InPageStatsTab() {
  const [subTab, setSubTab] = useState<SubTab>('overview');
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState(false);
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
  const topTracks = useMemo(() => getTopTracks(stats, 8, query), [stats, query]);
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

  const handleConnectLastFm = async () => {
    if (!lastfm.apiKey || !lastfm.apiSecret || !lastfm.username || !lfmPassword) {
      setLfmStatus('Fill in API Key, Secret, Username, and Password.');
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
        setLfmStatus(res && !res.ok ? res.error : 'Sign-in failed.');
      }
    } finally {
      setLfmBusy(false);
    }
  };

  return (
    <div className="sm-stats-wrap">
      <div className="sm-stats-subtabs">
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
            className={`sm-stats-subtab ${subTab === id ? 'sm-stats-subtab--active' : ''}`}
            onClick={() => setSubTab(id)}
          >
            <Icon size={12} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="sm-stats-kpis">
        <div className="sm-stats-kpi">
          <div className="sm-stats-kpi-label">
            <Clock size={11} /> Total
          </div>
          <div className="sm-stats-kpi-val">
            {formatListeningDuration(stats.totalSeconds)}
          </div>
        </div>
        <div className="sm-stats-kpi">
          <div className="sm-stats-kpi-label">
            <Flame size={11} /> Today
          </div>
          <div className="sm-stats-kpi-val">
            {formatListeningDuration(todaySec)}
          </div>
        </div>
        <div className="sm-stats-kpi">
          <div className="sm-stats-kpi-label">
            <BarChart3 size={11} /> Plays
          </div>
          <div className="sm-stats-kpi-val">{stats.totalPlays}</div>
        </div>
      </div>

      {currentTrackStat && (
        <div className="sm-stats-now">
          <span className="sm-stats-now-title">{currentTrackStat.title}</span>
          <span className="sm-stats-now-meta">
            {currentTrackStat.plays}{' '}
            {currentTrackStat.plays === 1 ? 'play' : 'plays'} •{' '}
            {formatListeningDuration(currentTrackStat.seconds)}
          </span>
        </div>
      )}

      {subTab === 'overview' && (
        <>
          <div className="sm-stats-card">
            <div className="sm-stats-card-head">
              <span className="sm-section-label">Last 7 Days</span>
              <button
                type="button"
                className="sm-stats-dl-btn"
                disabled={exporting || stats.totalPlays === 0}
                onClick={() => void handleShareRecap()}
              >
                <Download size={11} />
                {exporting ? 'Rendering...' : 'Recap PNG'}
              </button>
            </div>
            <div className="sm-stats-bars">
              {last7Days.map((d) => {
                const pct = Math.max(8, Math.round((d.seconds / maxDaySec) * 100));
                return (
                  <div
                    key={d.key}
                    className="sm-stats-bar-col"
                    title={`${d.label}: ${formatListeningDuration(d.seconds)}`}
                  >
                    <div className="sm-stats-bar-track">
                      <div
                        className="sm-stats-bar-fill"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="sm-stats-bar-lbl">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sm-stats-search-wrap">
            <Search size={12} className="sm-stats-search-icon" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search top tracks..."
              className="sm-stats-input"
            />
          </div>

          <div>
            <div className="sm-section-label">Top Tracks</div>
            {topTracks.length === 0 ? (
              <div className="sm-stats-empty">
                Play music on YouTube Music to build live stats.
              </div>
            ) : (
              <div className="sm-stats-list">
                {topTracks.map((t, idx) => (
                  <div key={`${t.title}-${t.artist}-${idx}`} className="sm-stats-row">
                    {t.artworkUrl ? (
                      <img src={t.artworkUrl} alt="" className="sm-stats-art" />
                    ) : (
                      <div className="sm-stats-art sm-stats-art--empty">
                        <Disc3 size={14} />
                      </div>
                    )}
                    <div className="sm-stats-meta">
                      <div className="sm-stats-title">{t.title}</div>
                      <div className="sm-stats-sub">{t.artist}</div>
                    </div>
                    <div className="sm-stats-right">
                      <div className="sm-stats-title">
                        {formatListeningDuration(t.seconds)}
                      </div>
                      <div className="sm-stats-sub">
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
              <div className="sm-section-label">Top Artists</div>
              <div className="sm-chip-row">
                {topArtists.map((a) => (
                  <span key={a.artist} className="sm-chip">
                    {a.artist} • {formatListeningDuration(a.seconds)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            className="sm-danger-btn"
            onClick={() => resetStats()}
          >
            <Trash2 size={13} />
            Clear Local Stats
          </button>
        </>
      )}

      {subTab === 'history' && (
        <>
          <div className="sm-stats-search-wrap">
            <Search size={12} className="sm-stats-search-icon" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search play history..."
              className="sm-stats-input"
            />
          </div>

          {historyList.length === 0 ? (
            <div className="sm-stats-empty">No play history recorded yet.</div>
          ) : (
            <div className="sm-stats-list">
              {historyList.map((entry, idx) => (
                <div key={`${entry.playedAt}-${idx}`} className="sm-stats-row">
                  {entry.artworkUrl ? (
                    <img src={entry.artworkUrl} alt="" className="sm-stats-art" />
                  ) : (
                    <div className="sm-stats-art sm-stats-art--empty">
                      <Disc3 size={14} />
                    </div>
                  )}
                  <div className="sm-stats-meta">
                    <div className="sm-stats-title">{entry.title}</div>
                    <div className="sm-stats-sub">
                      {entry.artist} • {formatRelativeTime(entry.playedAt)}
                    </div>
                  </div>
                  {entry.videoId && (
                    <button
                      type="button"
                      className="sm-stats-play-btn"
                      title="Play track"
                      onClick={() =>
                        void sendRuntimeMessage({
                          type: 'PLAY_YTM_ENDPOINT',
                          videoId: entry.videoId,
                        })
                      }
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
        <div className="sm-stats-card" style={{ gap: '8px', display: 'flex', flexDirection: 'column' }}>
          <div className="sm-row" style={{ border: 'none', padding: 0, background: 'transparent' }}>
            <div className="sm-row-text">
              <span className="sm-row-title">Last.fm Scrobbling</span>
              <span className="sm-row-sub">
                {lastfm.sessionKey
                  ? `Connected as ${lastfm.username}`
                  : 'Auto-scrobble tracks as you listen'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={lastfm.enabled}
              aria-label="Last.fm Scrobbling"
              className={`sm-toggle ${lastfm.enabled ? 'sm-toggle--on' : ''}`}
              onClick={() => updateLastFm({ enabled: !lastfm.enabled })}
            >
              <span className="sm-toggle-knob" />
            </button>
          </div>
          <input
            type="text"
            value={lastfm.apiKey}
            onChange={(e) => updateLastFm({ apiKey: e.target.value })}
            placeholder="Last.fm API Key"
            className="sm-stats-input"
            style={{ paddingLeft: '10px' }}
          />
          <input
            type="password"
            value={lastfm.apiSecret}
            onChange={(e) => updateLastFm({ apiSecret: e.target.value })}
            placeholder="Last.fm Shared Secret"
            className="sm-stats-input"
            style={{ paddingLeft: '10px' }}
          />
          <input
            type="text"
            value={lastfm.username}
            onChange={(e) => updateLastFm({ username: e.target.value })}
            placeholder="Last.fm Username"
            className="sm-stats-input"
            style={{ paddingLeft: '10px' }}
          />
          <input
            type="password"
            value={lfmPassword}
            onChange={(e) => setLfmPassword(e.target.value)}
            placeholder="Last.fm Password (session token only)"
            className="sm-stats-input"
            style={{ paddingLeft: '10px' }}
          />
          <button
            type="button"
            disabled={lfmBusy}
            className="sm-action-btn"
            onClick={() => void handleConnectLastFm()}
          >
            {lfmBusy ? 'Connecting...' : 'Sign In & Save Session'}
          </button>
          {lfmStatus && (
            <div style={{ fontSize: '11px', color: '#ddd6fe' }}>{lfmStatus}</div>
          )}
        </div>
      )}
    </div>
  );
}
