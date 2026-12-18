import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  copyCanvasToClipboard,
  downloadCanvasPng,
  renderShareCardToCanvas,
  type ShareCardStyle,
} from '../../lib/share/renderShareCard';
import { useSuperMusicStore } from '../../shared/store';

export function ShareCardModal() {
  const open = useSuperMusicStore((s) => s.shareCardOpen);
  const initialLines = useSuperMusicStore((s) => s.shareCardLines);
  const closeShareCard = useSuperMusicStore((s) => s.closeShareCard);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);
  const lyrics = useSuperMusicStore((s) => s.lyrics);

  const [selectedLines, setSelectedLines] = useState<string[]>([]);
  const [style, setStyle] = useState<ShareCardStyle>('vibrant');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedLines(
      initialLines.length > 0
        ? initialLines
        : lyrics?.lines.slice(0, 2).map((l) => l.text) ?? [
            nowPlaying.title || 'Music speaks where words fail.',
          ]
    );
  }, [open, initialLines, lyrics, nowPlaying.title]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    void renderShareCardToCanvas(canvasRef.current, {
      title: nowPlaying.title,
      artist: nowPlaying.artist,
      artworkUrl: nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl,
      lines: selectedLines,
      palette,
      style,
    });
  }, [open, selectedLines, style, nowPlaying, palette]);

  if (!open) return null;

  const toggleLine = (text: string) => {
    setSelectedLines((prev) => {
      if (prev.includes(text)) {
        return prev.length > 1 ? prev.filter((l) => l !== text) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), text];
      }
      return [...prev, text];
    });
  };

  const handleCopy = async () => {
    if (!canvasRef.current) return;
    const ok = await copyCanvasToClipboard(canvasRef.current);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const slug = (nowPlaying.title || 'supermusic-lyric')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadCanvasPng(canvasRef.current, `${slug || 'lyric'}-card.png`);
  };

  return (
    <div
      className="sm-modal-backdrop"
      style={{ paddingTop: '6vh' }}
      onClick={() => closeShareCard()}
    >
      <div className="sm-share-box" onClick={(e) => e.stopPropagation()}>
        <div className="sm-header">
          <div className="sm-brand">
            <span className="sm-brand-title">Share Lyric Card</span>
            <span className="sm-brand-sub">Pick up to 4 lines</span>
          </div>
          <button
            type="button"
            className="sm-icon-btn"
            onClick={() => closeShareCard()}
          >
            <X size={14} />
          </button>
        </div>

        <div className="sm-share-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <canvas ref={canvasRef} className="sm-share-canvas" />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="sm-action-btn"
                onClick={() => void handleCopy()}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied PNG' : 'Copy Image'}
              </button>
              <button
                type="button"
                className="sm-action-btn"
                onClick={handleDownload}
              >
                <Download size={14} />
                Save PNG
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <div className="sm-section-label">Card Style</div>
              <div className="sm-pill-chips">
                {(['vibrant', 'noir', 'glass'] as ShareCardStyle[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyle(s)}
                    className={`sm-chip ${style === s ? 'sm-chip--active' : ''}`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="sm-section-label">
                Select Lyrics ({selectedLines.length}/4)
              </div>
              <div className="sm-share-lines">
                {(lyrics?.lines ?? []).length > 0 ? (
                  lyrics!.lines.map((l, idx) => {
                    const active = selectedLines.includes(l.text);
                    return (
                      <button
                        key={`${idx}-${l.text}`}
                        type="button"
                        onClick={() => toggleLine(l.text)}
                        className={`sm-share-line-btn ${
                          active ? 'sm-share-line-btn--selected' : ''
                        }`}
                      >
                        {l.text}
                      </button>
                    );
                  })
                ) : (
                  <div style={{ fontSize: '12px', color: 'rgb(255 255 255 / 0.5)' }}>
                    No lyrics available for this track — card uses track title.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
