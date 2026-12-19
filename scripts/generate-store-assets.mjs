import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'store-assets');
const FONT_PATH = join(ROOT, 'public', 'fonts', 'plus-jakarta-sans.woff2');
const CROWN_PATH = join(OUT_DIR, 'supermusic-crown-badge.png');

const EDGE_PATHS = [
  join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
];
const EDGE_EXE = EDGE_PATHS.find((p) => existsSync(p));
if (!EDGE_EXE) {
  throw new Error('Microsoft Edge executable not found for headless rendering.');
}

const FONT_B64 = readFileSync(FONT_PATH).toString('base64');
const CROWN_URI = `data:image/png;base64,${readFileSync(CROWN_PATH).toString('base64')}`;

const BASE_CSS = `
  @font-face {
    font-family: 'Plus Jakarta Sans';
    src: url('data:font/woff2;base64,${FONT_B64}') format('woff2');
    font-weight: 200 800;
    font-style: normal;
  }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    color: #f3f4f6;
    background: #0d0f14;
  }
`;

const ART_MIDNIGHT = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1e293b"/>
        <stop offset="55%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#090d16"/>
      </linearGradient>
      <radialGradient id="orb" cx="50%" cy="46%" r="44%">
        <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.35"/>
        <stop offset="60%" stop-color="#3b82f6" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="320" height="320" fill="url(#bg)"/>
    <circle cx="160" cy="148" r="130" fill="url(#orb)"/>
    <circle cx="160" cy="156" r="78" fill="none" stroke="#e2e8f0" stroke-opacity="0.22" stroke-width="1.5"/>
    <circle cx="160" cy="156" r="52" fill="none" stroke="#e2e8f0" stroke-opacity="0.38" stroke-width="2"/>
    <circle cx="160" cy="156" r="18" fill="#f8fafc" fill-opacity="0.9"/>
    <circle cx="160" cy="156" r="5" fill="#0f172a"/>
  </svg>
`)}`;

const ART_WARM_MONO = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#312e81"/>
        <stop offset="100%" stop-color="#18181b"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" fill="url(#g)"/>
    <rect x="64" y="64" width="192" height="192" rx="96" fill="none" stroke="#c7d2fe" stroke-opacity="0.28" stroke-width="2"/>
    <path d="M90 198 Q160 112 230 172" fill="none" stroke="#e0e7ff" stroke-opacity="0.7" stroke-width="4" stroke-linecap="round"/>
    <path d="M90 220 Q160 140 230 195" fill="none" stroke="#a5b4fc" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>
  </svg>
`)}`;

const ART_STAGE_PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480">
    <defs>
      <linearGradient id="s" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="45%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <radialGradient id="h" cx="62%" cy="32%" r="55%">
        <stop offset="0%" stop-color="#e2e8f0" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="480" height="480" fill="url(#s)"/>
    <rect width="480" height="480" fill="url(#h)"/>
    <circle cx="240" cy="240" r="136" fill="#090d16" stroke="#94a3b8" stroke-opacity="0.25" stroke-width="2"/>
    <circle cx="240" cy="240" r="92" fill="none" stroke="#cbd5e1" stroke-opacity="0.14" stroke-width="1.5"/>
    <circle cx="240" cy="240" r="56" fill="#1e293b" stroke="#cbd5e1" stroke-opacity="0.3" stroke-width="1.5"/>
    <circle cx="240" cy="240" r="10" fill="#f8fafc"/>
  </svg>
`)}`;

const THUMB_A = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#1f2937"/><circle cx="40" cy="40" r="18" fill="#60a5fa" fill-opacity="0.45"/></svg>')}`;
const THUMB_B = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#27272a"/><rect x="18" y="18" width="44" height="44" rx="22" fill="#e4e4e7" fill-opacity="0.35"/></svg>')}`;
const THUMB_C = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#1e1b4b"/><circle cx="40" cy="40" r="20" fill="#a5b4fc" fill-opacity="0.5"/></svg>')}`;
const THUMB_D = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#14532d"/><rect x="20" y="20" width="40" height="40" rx="8" fill="#86efac" fill-opacity="0.4"/></svg>')}`;

const PAGES = [
  {
    name: 'promo-marquee-1400x560.png',
    width: 1400,
    height: 560,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #0c0e13;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 48px 0 48px 72px;
          gap: 56px;
        }
        .left {
          width: 470px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .brand img {
          width: 48px;
          height: 48px;
        }
        .brand-name {
          font-size: 38px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #ffffff;
        }
        .lead {
          font-size: 18px;
          line-height: 1.55;
          color: #9ca3af;
          font-weight: 500;
        }
        .points {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 4px;
        }
        .pt {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 600;
          color: #d1d5db;
        }
        .dot {
          width: 6px;
          height: 6px;
          border-radius: 99px;
          background: #93c5fd;
          flex-shrink: 0;
        }
        .preview {
          flex: 1;
          height: 464px;
          background: #12151d;
          border: 1px solid rgba(255,255,255,0.09);
          border-right: none;
          border-radius: 20px 0 0 20px;
          padding: 28px 36px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 24px 60px rgba(0,0,0,0.45);
        }
        .pv-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 13px;
          font-weight: 600;
          color: #9ca3af;
        }
        .pv-tabs {
          display: inline-flex;
          gap: 6px;
          padding: 4px;
          border-radius: 999px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
        }
        .pv-tab {
          padding: 5px 14px;
          border-radius: 999px;
          font-size: 12px;
          color: #9ca3af;
        }
        .pv-tab.on {
          background: #f3f4f6;
          color: #0d0f14;
          font-weight: 700;
        }
        .pv-mid {
          display: flex;
          align-items: center;
          gap: 42px;
        }
        .pv-art {
          width: 240px;
          height: 240px;
          border-radius: 18px;
          object-fit: cover;
          border: 1px solid rgba(255,255,255,0.1);
          flex-shrink: 0;
        }
        .pv-lyrics {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .l-dim {
          font-size: 20px;
          font-weight: 600;
          color: #6b7280;
        }
        .l-act {
          font-size: 24px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.02em;
        }
        .pv-bar {
          display: flex;
          align-items: center;
          gap: 16px;
          padding-top: 12px;
          border-top: 1px solid rgba(255,255,255,0.07);
        }
        .pv-meta {
          min-width: 170px;
        }
        .pv-t { font-size: 14px; font-weight: 700; color: #ffffff; }
        .pv-a { font-size: 12px; color: #9ca3af; margin-top: 2px; }
        .pv-line {
          flex: 1;
          height: 4px;
          border-radius: 999px;
          background: rgba(255,255,255,0.12);
          overflow: hidden;
        }
        .pv-fill {
          width: 42%;
          height: 100%;
          background: #ffffff;
          border-radius: 999px;
        }
      </style>
      <div class="left">
        <div class="brand">
          <img src="${CROWN_URI}" alt="" />
          <div class="brand-name">SuperMusic</div>
        </div>
        <div class="lead">Cleaner themes, synced lyrics, Cinema mode, and audio tools for YouTube Music.</div>
        <div class="points">
          <div class="pt"><span class="dot"></span><span>Cover-matched dark &amp; light themes</span></div>
          <div class="pt"><span class="dot"></span><span>Fullscreen synced lyrics &amp; Cinema view</span></div>
          <div class="pt"><span class="dot"></span><span>10-band EQ, playlist search &amp; True Shuffle</span></div>
        </div>
      </div>
      <div class="preview">
        <div class="pv-top">
          <span>Synced Lyrics Stage</span>
          <div class="pv-tabs">
            <span class="pv-tab on">Lyrics</span>
            <span class="pv-tab">Up Next</span>
          </div>
          <span>LRCLIB</span>
        </div>
        <div class="pv-mid">
          <img class="pv-art" src="${ART_STAGE_PHOTO}" alt="" />
          <div class="pv-lyrics">
            <div class="l-dim">Holding out for the morning light</div>
            <div class="l-act">Echoes fade through the quiet room</div>
            <div class="l-dim">Every frequency locked in time</div>
            <div class="l-dim">Nothing left in the static glow</div>
          </div>
        </div>
        <div class="pv-bar">
          <div class="pv-meta">
            <div class="pv-t">Midnight Echoes</div>
            <div class="pv-a">Lumen Atlas</div>
          </div>
          <div class="pv-line"><div class="pv-fill"></div></div>
          <span style="font-size:12px;color:#9ca3af;font-weight:600">1:42 / 3:56</span>
        </div>
      </div>
    `,
  },
  {
    name: 'promo-small-440x280.png',
    width: 440,
    height: 280,
    html: `
      <style>
        ${BASE_CSS}
        body {
          width: 440px;
          background: #0c0e13;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 28px 32px;
          gap: 16px;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .brand img { width: 44px; height: 44px; }
        .name { font-size: 28px; font-weight: 800; letter-spacing: -0.03em; color: #fff; }
        .sub { font-size: 14px; line-height: 1.5; color: #9ca3af; font-weight: 500; max-width: 376px; }
        .bar {
          margin-top: 2px;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .pill {
          padding: 5px 12px;
          border-radius: 999px;
          background: #161922;
          border: 1px solid rgba(255,255,255,0.1);
          font-size: 12px;
          font-weight: 600;
          color: #d1d5db;
        }
      </style>
      <div class="brand">
        <img src="${CROWN_URI}" alt="" />
        <div class="name">SuperMusic</div>
      </div>
      <div class="sub">Cleaner themes, synced lyrics &amp; 10-band EQ for YouTube Music.</div>
      <div class="bar">
        <span class="pill">Themes</span>
        <span class="pill">Lyrics Stage</span>
        <span class="pill">10-Band EQ</span>
      </div>
    `,
  },
  {
    name: '01-cinema-studio.png',
    width: 1280,
    height: 800,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #0b0d12;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .main {
          flex: 1;
          min-height: 0;
          display: flex;
          gap: 18px;
        }
        .left-col {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .stage-card {
          flex: 1;
          min-height: 0;
          border-radius: 20px;
          background: #12151d;
          border: 1px solid rgba(255,255,255,0.08);
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .stage-art {
          width: 248px;
          height: 248px;
          border-radius: 18px;
          object-fit: cover;
          border: 1px solid rgba(255,255,255,0.12);
          box-shadow: 0 18px 40px rgba(0,0,0,0.45);
        }
        .pill-top-left, .pill-switch {
          position: absolute;
          top: 16px;
          background: rgba(15, 17, 23, 0.88);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 999px;
          font-size: 13px;
          font-weight: 600;
        }
        .pill-top-left {
          left: 16px;
          padding: 7px 14px;
          color: #e5e7eb;
        }
        .pill-switch {
          right: 16px;
          padding: 4px;
          display: flex;
          gap: 4px;
        }
        .sw { padding: 5px 14px; border-radius: 999px; color: #9ca3af; }
        .sw.on { background: #f3f4f6; color: #0b0d12; font-weight: 700; }

        .artist-card {
          height: 274px;
          border-radius: 20px;
          background: #12151d;
          border: 1px solid rgba(255,255,255,0.08);
          padding: 18px 22px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .artist-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .artist-id {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .artist-id img {
          width: 44px;
          height: 44px;
          border-radius: 999px;
        }
        .artist-name { font-size: 18px; font-weight: 800; color: #fff; }
        .artist-sub { font-size: 12.5px; color: #9ca3af; margin-top: 2px; }
        .artist-actions {
          display: flex;
          gap: 8px;
        }
        .btn {
          padding: 7px 14px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 600;
          border: 1px solid rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.05);
          color: #e5e7eb;
        }
        .btn.primary { background: #f3f4f6; color: #0b0d12; border-color: transparent; }
        .releases {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          flex: 1;
        }
        .rel {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border-radius: 14px;
          background: #171a24;
          border: 1px solid rgba(255,255,255,0.07);
        }
        .rel img { width: 60px; height: 60px; border-radius: 10px; flex-shrink: 0; }
        .rel-t { font-size: 14px; font-weight: 700; color: #f3f4f6; }
        .rel-s { font-size: 12px; color: #9ca3af; margin-top: 3px; }

        .queue-card {
          width: 340px;
          flex-shrink: 0;
          border-radius: 20px;
          background: #12151d;
          border: 1px solid rgba(255,255,255,0.08);
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .q-tabs {
          display: flex;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          padding-bottom: 10px;
          font-size: 13px;
          font-weight: 700;
          color: #6b7280;
        }
        .q-tabs .on { color: #ffffff; }
        .q-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .q-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 12px;
        }
        .q-row.active {
          background: rgba(255,255,255,0.08);
        }
        .q-row img { width: 42px; height: 42px; border-radius: 8px; flex-shrink: 0; }
        .q-meta { flex: 1; min-width: 0; }
        .q-title { font-size: 13.5px; font-weight: 700; color: #f3f4f6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .q-art { font-size: 12px; color: #9ca3af; margin-top: 2px; }
        .q-dur { font-size: 12px; color: #9ca3af; font-weight: 600; }

        .player-bar {
          height: 66px;
          border-radius: 18px;
          background: #141720;
          border: 1px solid rgba(255,255,255,0.09);
          padding: 0 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .pb-left { display: flex; align-items: center; gap: 12px; }
        .pb-left img { width: 40px; height: 40px; border-radius: 8px; }
        .pb-center { display: flex; align-items: center; gap: 18px; flex: 1; max-width: 480px; }
        .pb-track { flex: 1; height: 4px; border-radius: 99px; background: rgba(255,255,255,0.14); }
        .pb-fill { width: 44%; height: 100%; border-radius: 99px; background: #fff; }
      </style>
      <div class="main">
        <div class="left-col">
          <div class="stage-card">
            <span class="pill-top-left">← Back</span>
            <div class="pill-switch">
              <span class="sw on">Cover</span>
              <span class="sw">Video</span>
            </div>
            <img class="stage-art" src="${ART_MIDNIGHT}" alt="" />
          </div>
          <div class="artist-card">
            <div class="artist-head">
              <div class="artist-id">
                <img src="${ART_WARM_MONO}" alt="" />
                <div>
                  <div class="artist-name">Lumen Atlas</div>
                  <div class="artist-sub">Artist Profile · Top Songs &amp; Releases</div>
                </div>
              </div>
              <div class="artist-actions">
                <span class="btn primary">Shuffle</span>
                <span class="btn">Open Profile</span>
              </div>
            </div>
            <div class="releases">
              <div class="rel"><img src="${THUMB_A}" alt="" /><div><div class="rel-t">Midnight Echoes</div><div class="rel-s">Album · 2026</div></div></div>
              <div class="rel"><img src="${THUMB_B}" alt="" /><div><div class="rel-t">Quiet Horizon</div><div class="rel-s">Single · 2025</div></div></div>
              <div class="rel"><img src="${THUMB_C}" alt="" /><div><div class="rel-t">After Hours</div><div class="rel-s">EP · 2025</div></div></div>
            </div>
          </div>
        </div>
        <div class="queue-card">
          <div class="q-tabs">
            <span class="on">UP NEXT</span>
            <span>LYRICS</span>
            <span>RELATED</span>
          </div>
          <div class="q-list">
            <div class="q-row active"><img src="${ART_MIDNIGHT}" alt="" /><div class="q-meta"><div class="q-title">Midnight Echoes</div><div class="q-art">Lumen Atlas</div></div><span class="q-dur">3:56</span></div>
            <div class="q-row"><img src="${THUMB_A}" alt="" /><div class="q-meta"><div class="q-title">Silver Frequency</div><div class="q-art">Kaito &amp; Sora</div></div><span class="q-dur">4:12</span></div>
            <div class="q-row"><img src="${THUMB_B}" alt="" /><div class="q-meta"><div class="q-title">Low Tide Signals</div><div class="q-art">Northbound</div></div><span class="q-dur">3:28</span></div>
            <div class="q-row"><img src="${THUMB_C}" alt="" /><div class="q-meta"><div class="q-title">Paper Lanterns</div><div class="q-art">Mira Vale</div></div><span class="q-dur">2:54</span></div>
            <div class="q-row"><img src="${THUMB_D}" alt="" /><div class="q-meta"><div class="q-title">Glass Coastline</div><div class="q-art">Solis</div></div><span class="q-dur">3:41</span></div>
            <div class="q-row"><img src="${THUMB_A}" alt="" /><div class="q-meta"><div class="q-title">Morning Static</div><div class="q-art">Lumen Atlas</div></div><span class="q-dur">4:05</span></div>
          </div>
        </div>
      </div>
      <div class="player-bar">
        <div class="pb-left">
          <img src="${ART_MIDNIGHT}" alt="" />
          <div>
            <div style="font-size:14px;font-weight:700;color:#fff">Midnight Echoes</div>
            <div style="font-size:12px;color:#9ca3af">Lumen Atlas · 2026</div>
          </div>
        </div>
        <div class="pb-center">
          <span style="font-size:12px;color:#9ca3af;font-weight:600">1:42</span>
          <div class="pb-track"><div class="pb-fill"></div></div>
          <span style="font-size:12px;color:#9ca3af;font-weight:600">3:56</span>
        </div>
        <div style="display:flex;gap:10px;font-size:12.5px;color:#d1d5db;font-weight:600">
          <span>Cinema</span>
          <span>·</span>
          <span>Lyrics</span>
        </div>
      </div>
    `,
  },
  {
    name: '02-lyrics-stage.png',
    width: 1280,
    height: 800,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #0c0f16;
          padding: 28px 44px 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .tb-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 700;
          color: #e5e7eb;
        }
        .tb-brand img { width: 22px; height: 22px; }
        .seg {
          display: flex;
          gap: 4px;
          padding: 4px;
          border-radius: 999px;
          background: #151923;
          border: 1px solid rgba(255,255,255,0.09);
          font-size: 13px;
          font-weight: 600;
        }
        .seg span { padding: 6px 16px; border-radius: 999px; color: #9ca3af; }
        .seg .on { background: #f3f4f6; color: #0c0f16; font-weight: 700; }
        .tb-actions {
          display: flex;
          gap: 8px;
          font-size: 12.5px;
          font-weight: 600;
          color: #d1d5db;
        }
        .tbtn {
          padding: 7px 14px;
          border-radius: 999px;
          background: #151923;
          border: 1px solid rgba(255,255,255,0.09);
        }
        .stage {
          display: flex;
          align-items: center;
          gap: 72px;
          padding: 0 36px;
        }
        .art-col {
          width: 340px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 18px;
        }
        .cover {
          width: 340px;
          height: 340px;
          border-radius: 22px;
          object-fit: cover;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 22px 48px rgba(0,0,0,0.5);
        }
        .track-title { font-size: 24px; font-weight: 800; color: #fff; letter-spacing: -0.02em; }
        .track-artist { font-size: 15px; color: #9ca3af; font-weight: 500; margin-top: 4px; }
        .lyrics-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .line { font-size: 27px; font-weight: 600; color: #525b6e; line-height: 1.35; letter-spacing: -0.02em; }
        .line.near { color: #7e8799; }
        .line.active { font-size: 32px; font-weight: 800; color: #ffffff; }
        .dock {
          height: 62px;
          border-radius: 18px;
          background: #141821;
          border: 1px solid rgba(255,255,255,0.09);
          padding: 0 24px;
          display: flex;
          align-items: center;
          gap: 18px;
        }
        .bar { flex: 1; height: 4px; border-radius: 99px; background: rgba(255,255,255,0.14); }
        .fill { width: 38%; height: 100%; border-radius: 99px; background: #fff; }
      </style>
      <div class="topbar">
        <div class="tb-brand">
          <img src="${CROWN_URI}" alt="" />
          <span>Full-Screen Lyrics Stage</span>
        </div>
        <div class="seg">
          <span class="on">Lyrics</span>
          <span>Up Next</span>
        </div>
        <div class="tb-actions">
          <span class="tbtn">Customize</span>
          <span class="tbtn">Share Card</span>
          <span class="tbtn">Close</span>
        </div>
      </div>
      <div class="stage">
        <div class="art-col">
          <img class="cover" src="${ART_STAGE_PHOTO}" alt="" />
          <div>
            <div class="track-title">Midnight Echoes</div>
            <div class="track-artist">Lumen Atlas · Synced via LRCLIB</div>
          </div>
        </div>
        <div class="lyrics-col">
          <div class="line">City lights blur past the window glass</div>
          <div class="line near">Holding out for the morning to arrive</div>
          <div class="line active">Echoes fade cleanly across the quiet room</div>
          <div class="line near">Every signal settles into calm</div>
          <div class="line">Nothing left inside the static glow</div>
          <div class="line">Wait until the next track begins</div>
        </div>
      </div>
      <div class="dock">
        <span style="font-size:12.5px;color:#9ca3af;font-weight:600">1:32</span>
        <div class="bar"><div class="fill"></div></div>
        <span style="font-size:12.5px;color:#9ca3af;font-weight:600">3:56</span>
      </div>
    `,
  },
  {
    name: '03-audio-equalizer.png',
    width: 1280,
    height: 800,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #0c0e13;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px;
          gap: 32px;
        }
        .panel {
          width: 540px;
          height: 620px;
          border-radius: 22px;
          background: #141720;
          border: 1px solid rgba(255,255,255,0.09);
          padding: 28px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .p-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .p-title { font-size: 20px; font-weight: 800; color: #fff; }
        .p-sub { font-size: 13px; color: #9ca3af; margin-top: 4px; }
        .toggle {
          width: 44px;
          height: 24px;
          border-radius: 99px;
          background: #3b82f6;
          position: relative;
        }
        .toggle::after {
          content: '';
          position: absolute;
          top: 3px;
          right: 3px;
          width: 18px;
          height: 18px;
          border-radius: 99px;
          background: #fff;
        }
        .chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .chip {
          padding: 7px 14px;
          border-radius: 999px;
          background: #1b1f2b;
          border: 1px solid rgba(255,255,255,0.08);
          font-size: 13px;
          font-weight: 600;
          color: #cbd5e1;
        }
        .chip.on {
          background: #f3f4f6;
          color: #0c0e13;
          font-weight: 700;
        }
        .eq-grid {
          height: 310px;
          display: grid;
          grid-template-columns: repeat(10, 1fr);
          gap: 10px;
          padding: 20px 14px;
          border-radius: 16px;
          background: #0f1219;
          border: 1px solid rgba(255,255,255,0.06);
        }
        .band {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          height: 100%;
        }
        .db { font-size: 11px; color: #9ca3af; font-weight: 600; }
        .rail {
          position: relative;
          width: 6px;
          flex: 1;
          margin: 12px 0;
          border-radius: 99px;
          background: rgba(255,255,255,0.12);
        }
        .knob {
          position: absolute;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 14px;
          height: 14px;
          border-radius: 99px;
          background: #ffffff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.4);
        }
        .hz { font-size: 11.5px; color: #9ca3af; font-weight: 700; }
        .rows {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .row {
          padding: 14px 16px;
          border-radius: 14px;
          background: #181c26;
          border: 1px solid rgba(255,255,255,0.07);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .r-title { font-size: 14.5px; font-weight: 700; color: #f3f4f6; }
        .r-sub { font-size: 12.5px; color: #9ca3af; margin-top: 2px; }
        .val { font-size: 13px; font-weight: 700; color: #93c5fd; }
      </style>
      <div class="panel">
        <div>
          <div class="p-head">
            <div>
              <div class="p-title">10-Band Equalizer</div>
              <div class="p-sub">32 Hz – 16 kHz real-time Web Audio filters</div>
            </div>
            <div class="toggle"></div>
          </div>
        </div>
        <div class="chips">
          <span class="chip">Normal</span>
          <span class="chip on">Bass+</span>
          <span class="chip">Clear Voice</span>
          <span class="chip">Late Night</span>
          <span class="chip">Party</span>
          <span class="chip">Acoustic</span>
        </div>
        <div class="eq-grid">
          ${[
            ['+5', '25%', '32'],
            ['+4', '30%', '64'],
            ['+3', '35%', '125'],
            ['+1', '45%', '250'],
            ['0', '50%', '500'],
            ['0', '50%', '1k'],
            ['+1', '45%', '2k'],
            ['+2', '40%', '4k'],
            ['+2', '40%', '8k'],
            ['+3', '35%', '16k'],
          ]
            .map(
              ([db, top, hz]) => `
            <div class="band">
              <span class="db">${db}</span>
              <div class="rail"><div class="knob" style="top:${top}"></div></div>
              <span class="hz">${hz}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="panel">
        <div>
          <div class="p-title">Sound Effects &amp; Playback</div>
          <div class="p-sub">1-click audio presets and smooth transitions</div>
        </div>
        <div class="chips">
          <span class="chip">Normal</span>
          <span class="chip on">Slowed + Reverb</span>
          <span class="chip">Nightcore</span>
          <span class="chip">Concert Hall</span>
          <span class="chip">Studio Wide</span>
        </div>
        <div class="rows">
          <div class="row">
            <div><div class="r-title">Smart Volume Normalizer</div><div class="r-sub">Keeps loudness steady between quiet &amp; loud songs</div></div>
            <div class="toggle"></div>
          </div>
          <div class="row">
            <div><div class="r-title">DJ Track Crossfade</div><div class="r-sub">Blends the end of one song into the next</div></div>
            <span class="val">4.5s</span>
          </div>
          <div class="row">
            <div><div class="r-title">Playback Speed &amp; Pitch</div><div class="r-sub">Custom speed control without distortion</div></div>
            <span class="val">0.88x</span>
          </div>
          <div class="row">
            <div><div class="r-title">Hall Reverb &amp; Stereo Width</div><div class="r-sub">Natural room ambience and width balance</div></div>
            <span class="val">35%</span>
          </div>
        </div>
      </div>
    `,
  },
  {
    name: '04-adaptive-themes.png',
    width: 1280,
    height: 800,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #eef1f6;
          color: #111827;
          display: flex;
        }
        .sidebar {
          width: 220px;
          background: #ffffff;
          border-right: 1px solid #e5e7eb;
          padding: 22px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .logo-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 4px 10px 18px;
          font-size: 18px;
          font-weight: 800;
          color: #111827;
        }
        .logo-row img { width: 26px; height: 26px; }
        .nav-item {
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          color: #4b5563;
        }
        .nav-item.on {
          background: #e0e7ff;
          color: #1e3a8a;
          font-weight: 700;
        }
        .divider { height: 1px; background: #e5e7eb; margin: 10px 6px; }
        .folder-lbl { font-size: 11px; font-weight: 700; color: #6b7280; padding: 4px 12px; text-transform: uppercase; letter-spacing: 0.05em; }
        .content {
          flex: 1;
          padding: 26px 32px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 20px;
        }
        .chips-row {
          display: flex;
          gap: 8px;
        }
        .mood-chip {
          padding: 7px 14px;
          border-radius: 999px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          font-size: 13px;
          font-weight: 600;
          color: #374151;
        }
        .mood-chip.on {
          background: #111827;
          border-color: #111827;
          color: #ffffff;
        }
        .albums {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        .album-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .album-card img { width: 100%; aspect-ratio: 1 / 1; border-radius: 10px; object-fit: cover; }
        .light-bar {
          height: 56px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          padding: 0 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 13px;
          color: #4b5563;
          font-weight: 600;
        }
        .searchbar {
          height: 44px;
          border-radius: 12px;
          background: #ffffff;
          border: 1px solid #d1d5db;
          padding: 0 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 14px;
          color: #6b7280;
        }
        .sec-title { font-size: 20px; font-weight: 800; color: #111827; }
        .grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        .card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 14px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .card img { width: 52px; height: 52px; border-radius: 10px; flex-shrink: 0; }
        .ct { font-size: 14px; font-weight: 700; color: #111827; }
        .cs { font-size: 12px; color: #6b7280; margin-top: 2px; }
        .drawer {
          width: 320px;
          background: #ffffff;
          border-left: 1px solid #e5e7eb;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .d-title { font-size: 16px; font-weight: 800; color: #111827; }
        .d-label { font-size: 11px; font-weight: 700; color: #6b7280; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px; }
        .d-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .d-opt {
          padding: 12px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
          font-size: 13px;
          font-weight: 700;
          color: #374151;
        }
        .d-opt.on {
          border-color: #2563eb;
          background: #eff6ff;
          color: #1d4ed8;
        }
        .d-opt span { display: block; font-size: 11.5px; font-weight: 500; color: #6b7280; margin-top: 2px; }
      </style>
      <div class="sidebar">
        <div class="logo-row"><img src="${CROWN_URI}" alt="" /><span>Music</span></div>
        <div class="nav-item on">Home</div>
        <div class="nav-item">Explore</div>
        <div class="nav-item">Library</div>
        <div class="nav-item">Stats</div>
        <div class="divider"></div>
        <div class="folder-lbl">Folders</div>
        <div class="nav-item">Late Night Drives</div>
        <div class="nav-item">Focus &amp; Work</div>
      </div>
      <div class="content">
        <div class="searchbar">
          <span>Search songs, albums, artists...</span>
          <span style="font-weight:700;color:#111827">Frosted Daylight</span>
        </div>
        <div class="chips-row">
          <span class="mood-chip on">All</span>
          <span class="mood-chip">Focus</span>
          <span class="mood-chip">Relax</span>
          <span class="mood-chip">Commute</span>
          <span class="mood-chip">Workout</span>
        </div>
        <div>
          <div class="sec-title" style="margin-bottom:14px">Quick Picks</div>
          <div class="grid">
            <div class="card"><img src="${ART_MIDNIGHT}" alt="" /><div><div class="ct">Midnight Echoes</div><div class="cs">Lumen Atlas</div></div></div>
            <div class="card"><img src="${THUMB_A}" alt="" /><div><div class="ct">Silver Frequency</div><div class="cs">Kaito &amp; Sora</div></div></div>
            <div class="card"><img src="${THUMB_B}" alt="" /><div><div class="ct">Low Tide Signals</div><div class="cs">Northbound</div></div></div>
            <div class="card"><img src="${THUMB_C}" alt="" /><div><div class="ct">Paper Lanterns</div><div class="cs">Mira Vale</div></div></div>
            <div class="card"><img src="${THUMB_D}" alt="" /><div><div class="ct">Glass Coastline</div><div class="cs">Solis</div></div></div>
            <div class="card"><img src="${ART_WARM_MONO}" alt="" /><div><div class="ct">Morning Static</div><div class="cs">Lumen Atlas</div></div></div>
          </div>
        </div>
        <div>
          <div class="sec-title" style="margin-bottom:14px">Albums &amp; Playlists</div>
          <div class="albums">
            <div class="album-card"><img src="${ART_MIDNIGHT}" alt="" /><div><div class="ct">Night Drive Mix</div><div class="cs">32 tracks</div></div></div>
            <div class="album-card"><img src="${ART_WARM_MONO}" alt="" /><div><div class="ct">Deep Focus</div><div class="cs">24 tracks</div></div></div>
            <div class="album-card"><img src="${ART_STAGE_PHOTO}" alt="" /><div><div class="ct">Late Sessions</div><div class="cs">18 tracks</div></div></div>
            <div class="album-card"><img src="${THUMB_C}" alt="" /><div><div class="ct">Acoustic Essentials</div><div class="cs">40 tracks</div></div></div>
          </div>
        </div>
        <div class="light-bar">
          <span style="color:#111827;font-weight:700">Midnight Echoes · Lumen Atlas</span>
          <span>1:42 / 3:56</span>
        </div>
      </div>
      <div class="drawer">
        <div class="d-title">Look &amp; Themes</div>
        <div>
          <div class="d-label">Theme Mode</div>
          <div class="d-grid">
            <div class="d-opt">Ambient<span>Cover wash</span></div>
            <div class="d-opt">OLED Noir<span>Pure black</span></div>
            <div class="d-opt">Dynamic<span>Live color</span></div>
            <div class="d-opt on">Frosted<span>Light mode</span></div>
          </div>
        </div>
        <div>
          <div class="d-label">UI Style</div>
          <div class="d-grid">
            <div class="d-opt on">Sleek<span>Clean hairlines</span></div>
            <div class="d-opt">Bloom<span>Soft glass</span></div>
            <div class="d-opt">Comfy<span>Airy cards</span></div>
            <div class="d-opt">Catppuccin<span>Muted tone</span></div>
          </div>
        </div>
      </div>
    `,
  },
  {
    name: '05-island-and-popup.png',
    width: 1280,
    height: 800,
    html: `
      <style>
        ${BASE_CSS}
        body {
          background: #0d0f14;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 56px;
          gap: 36px;
        }
        .island {
          width: 410px;
          border-radius: 24px;
          background: #161923;
          border: 1px solid rgba(255,255,255,0.12);
          padding: 16px 18px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.55);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .isl-top {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .isl-top img { width: 48px; height: 48px; border-radius: 12px; }
        .isl-meta { flex: 1; }
        .isl-t { font-size: 15px; font-weight: 800; color: #fff; }
        .isl-a { font-size: 12.5px; color: #9ca3af; margin-top: 2px; }
        .isl-scrub { display: flex; align-items: center; gap: 10px; font-size: 11px; color: #9ca3af; font-weight: 600; }
        .isl-rail { flex: 1; height: 5px; border-radius: 99px; background: rgba(255,255,255,0.14); }
        .isl-fill { width: 45%; height: 100%; border-radius: 99px; background: #fff; }
        .isl-bot {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ctrls { display: flex; gap: 8px; align-items: center; }
        .cbtn {
          width: 32px;
          height: 32px;
          border-radius: 99px;
          background: rgba(255,255,255,0.08);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          color: #fff;
        }
        .cbtn.play { width: 36px; height: 36px; background: #fff; color: #0d0f14; font-weight: 800; }
        .vol {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(255,255,255,0.07);
          font-size: 12px;
          font-weight: 700;
          color: #e5e7eb;
        }
        .vrail { width: 72px; height: 6px; border-radius: 99px; background: rgba(255,255,255,0.16); }
        .vfill { width: 78%; height: 100%; border-radius: 99px; background: #93c5fd; }
        .cards {
          display: flex;
          gap: 28px;
          align-items: flex-start;
        }
        .popup {
          width: 390px;
          border-radius: 20px;
          background: #141720;
          border: 1px solid rgba(255,255,255,0.09);
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .pop-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .pop-brand { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 800; color: #fff; }
        .pop-brand img { width: 24px; height: 24px; }
        .pop-now {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border-radius: 14px;
          background: #191d28;
        }
        .pop-now img { width: 44px; height: 44px; border-radius: 10px; }
        .pop-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .p-act {
          padding: 10px;
          border-radius: 12px;
          background: #191d28;
          border: 1px solid rgba(255,255,255,0.07);
          text-align: center;
          font-size: 12.5px;
          font-weight: 700;
          color: #e5e7eb;
        }
        .stats {
          width: 390px;
          border-radius: 20px;
          background: #141720;
          border: 1px solid rgba(255,255,255,0.09);
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .kpi {
          padding: 14px;
          border-radius: 14px;
          background: #191d28;
        }
        .kpi-lbl { font-size: 11.5px; color: #9ca3af; font-weight: 600; }
        .kpi-val { font-size: 22px; font-weight: 800; color: #fff; margin-top: 4px; }
        .bars {
          height: 110px;
          display: flex;
          align-items: flex-end;
          gap: 10px;
          padding: 14px 12px 10px;
          border-radius: 14px;
          background: #0f1219;
        }
        .bcol { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
        .bf { width: 100%; border-radius: 6px; background: #93c5fd; }
        .bd { font-size: 10.5px; color: #9ca3af; font-weight: 600; }
      </style>
      <div class="island">
        <div class="isl-top">
          <img src="${ART_MIDNIGHT}" alt="" />
          <div class="isl-meta">
            <div class="isl-t">Midnight Echoes</div>
            <div class="isl-a">Lumen Atlas · Desktop Pill</div>
          </div>
          <span style="font-size:11.5px;color:#9ca3af;font-weight:600">Top-Center</span>
        </div>
        <div class="isl-scrub">
          <span>1:42</span>
          <div class="isl-rail"><div class="isl-fill"></div></div>
          <span>3:56</span>
        </div>
        <div class="isl-bot">
          <div class="ctrls">
            <span class="cbtn">‹‹</span>
            <span class="cbtn play">II</span>
            <span class="cbtn">››</span>
          </div>
          <div class="vol">
            <div class="vrail"><div class="vfill"></div></div>
            <span>78%</span>
          </div>
        </div>
      </div>

      <div class="cards">
        <div class="popup">
          <div class="pop-head">
            <div class="pop-brand"><img src="${CROWN_URI}" alt="" /><span>SuperMusic</span></div>
            <span style="font-size:12px;color:#9ca3af;font-weight:600">Extension Popup</span>
          </div>
          <div class="pop-now">
            <img src="${ART_MIDNIGHT}" alt="" />
            <div>
              <div style="font-size:14px;font-weight:700;color:#fff">Midnight Echoes</div>
              <div style="font-size:12px;color:#9ca3af">Lumen Atlas</div>
            </div>
          </div>
          <div class="pop-grid">
            <div class="p-act">Cinema</div>
            <div class="p-act">Lyrics Stage</div>
            <div class="p-act">Mini Window</div>
          </div>
          <div class="p-act" style="text-align:left;display:flex;justify-content:space-between;color:#d1d5db">
            <span>Ad &amp; Promo Blocker</span>
            <span style="color:#93c5fd">Active</span>
          </div>
          <div class="p-act" style="text-align:left;display:flex;justify-content:space-between;color:#d1d5db">
            <span>True Shuffle Queue</span>
            <span style="color:#93c5fd">On</span>
          </div>
        </div>

        <div class="stats">
          <div class="pop-head">
            <span style="font-size:15px;font-weight:800;color:#fff">Listening Stats</span>
            <span style="font-size:12px;color:#9ca3af;font-weight:600">On-Device Only</span>
          </div>
          <div class="kpis">
            <div class="kpi"><div class="kpi-lbl">Today</div><div class="kpi-val">1h 24m</div></div>
            <div class="kpi"><div class="kpi-lbl">This Week</div><div class="kpi-val">11h 48m</div></div>
          </div>
          <div class="bars">
            ${[
              ['M', '42%'],
              ['T', '68%'],
              ['W', '55%'],
              ['T', '88%'],
              ['F', '74%'],
              ['S', '92%'],
              ['S', '60%'],
            ]
              .map(
                ([d, h]) =>
                  `<div class="bcol"><div class="bf" style="height:${h}"></div><span class="bd">${d}</span></div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `,
  },
];

mkdirSync(OUT_DIR, { recursive: true });
const scratchDir = join(tmpdir(), `sm-assets-${Date.now()}`);
mkdirSync(scratchDir, { recursive: true });

try {
  for (const page of PAGES) {
    const htmlPath = join(scratchDir, `${page.name}.html`);
    const pngPath = join(OUT_DIR, page.name);
    const profileDir = join(scratchDir, `profile-${page.name}`);
    mkdirSync(profileDir, { recursive: true });

    writeFileSync(
      htmlPath,
      `<!doctype html><html><head><meta charset="utf-8" /></head><body>${page.html}</body></html>`,
      'utf8'
    );

    execFileSync(
      EDGE_EXE,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        `--user-data-dir=${profileDir}`,
        `--window-size=${page.width},${page.height}`,
        '--force-device-scale-factor=1',
        `--screenshot=${pngPath}`,
        `file:///${htmlPath.replace(/\\/g, '/')}`,
      ],
      { stdio: 'pipe' }
    );
    console.log(`Generated ${page.name} (${page.width}x${page.height})`);
  }
} finally {
  rmSync(scratchDir, { recursive: true, force: true });
}
