import type { ExtractedPalette, ListeningStats } from '../../shared/types';
import {
  formatListeningDuration,
  getTodayKey,
  getTopArtists,
  getTopTracks,
} from '../stats/statsUtils';

export async function renderRecapCardPng(
  stats: ListeningStats,
  palette: ExtractedPalette
): Promise<string> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas 2D context');
  }

  // Deep gradient background matched to active SuperMusic palette
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.deep.hex || '#131124');
  bg.addColorStop(0.55, '#0b0b12');
  bg.addColorStop(1, '#07070b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow1 = ctx.createRadialGradient(240, 220, 20, 240, 220, 560);
  glow1.addColorStop(0, `${palette.vibrant.hex}66`);
  glow1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(840, 1080, 20, 840, 1080, 540);
  glow2.addColorStop(0, `${palette.accent.hex}55`);
  glow2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Header badge
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SUPERMUSIC LIVE RECAP', 84, 120);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), 84, 162);

  // Hero stats cards
  const todaySec = stats.dailySeconds[getTodayKey()] ?? 0;
  const kpis = [
    { label: 'TOTAL LISTENING', value: formatListeningDuration(stats.totalSeconds) },
    { label: 'TOTAL PLAYS', value: String(stats.totalPlays) },
    { label: 'TODAY', value: formatListeningDuration(todaySec) },
  ];

  const cardW = 286;
  kpis.forEach((kpi, i) => {
    const x = 84 + i * (cardW + 27);
    const y = 216;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 146, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 28, y + 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(kpi.value, x + 28, y + 114);
  });

  // Top Artist Highlight
  const topArtists = getTopArtists(stats, 3);
  const topTracks = getTopTracks(stats, 5);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('#1 TOP ARTIST', 84, 444);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(topArtists[0]?.artist || 'No Data Yet', 84, 514, 912);

  if (topArtists[0]) {
    ctx.fillStyle = palette.vibrant.hex || '#e4e4e7';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${formatListeningDuration(topArtists[0].seconds)} • ${topArtists[0].plays} plays`,
      84,
      562
    );
  }

  // Top 5 Tracks List
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TOP TRACKS', 84, 650);

  topTracks.forEach((track, idx) => {
    const rowY = 684 + idx * 108;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(84, rowY, 912, 88, 22);
    ctx.fill();

    ctx.fillStyle = palette.vibrant.hex || '#e4e4e7';
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`#${idx + 1}`, 114, rowY + 55);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(track.title, 188, rowY + 42, 560);

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(track.artist, 188, rowY + 72, 560);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${track.plays} plays`, 964, rowY + 44);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(formatListeningDuration(track.seconds), 964, rowY + 70);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Generated locally by SuperMusic for YouTube Music', 84, 1278);

  return canvas.toDataURL('image/png');
}
