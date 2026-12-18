import { BarChart3, Clock, Disc3, Flame, Trash2 } from 'lucide-react';
import {
  formatListeningDuration,
  getTodayKey,
  getTopArtists,
  getTopTracks,
} from '../lib/stats/statsUtils';
import { useSuperMusicStore } from '../shared/store';

export function StatsControls() {
  const stats = useSuperMusicStore((s) => s.stats);
  const resetStats = useSuperMusicStore((s) => s.resetStats);

  const todaySec = stats.dailySeconds[getTodayKey()] ?? 0;
  const topTracks = getTopTracks(stats, 6);
  const topArtists = getTopArtists(stats, 5);

  return (
    <div className="space-y-3">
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
    </div>
  );
}
