import { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import { useI18n } from '../shared/i18n';
import {
  KEYBIND_ACTION_META,
  KEYBIND_ACTION_ORDER,
  formatKeyCombo,
  validateRecordedCombo,
} from '../shared/keybinds';
import { useSuperMusicStore } from '../shared/store';
import type { KeybindActionId } from '../shared/types';
import { ToggleSwitch } from './UiPrimitives';

interface KeybindControlsProps {
  compact?: boolean;
  overlayStyle?: boolean;
}

export function KeybindControls({
  compact = false,
  overlayStyle = false,
}: KeybindControlsProps) {
  const { t } = useI18n();
  const keybinds = useSuperMusicStore((s) => s.settings.utilities.keybinds);
  const updateKeybinds = useSuperMusicStore((s) => s.updateKeybinds);
  const setKeybindShortcut = useSuperMusicStore((s) => s.setKeybindShortcut);
  const resetKeybinds = useSuperMusicStore((s) => s.resetKeybinds);
  const setRecordingKeybind = useSuperMusicStore((s) => s.setRecordingKeybind);

  const [recordingId, setRecordingId] = useState<KeybindActionId | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);

  useEffect(() => {
    setRecordingKeybind(recordingId !== null);
    return () => setRecordingKeybind(false);
  }, [recordingId, setRecordingKeybind]);

  useEffect(() => {
    if (!recordingId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.code === 'Escape') {
        setRecordingId(null);
        setHintError(null);
        return;
      }

      if (e.code === 'Backspace' || e.code === 'Delete') {
        setKeybindShortcut(recordingId, null);
        setRecordingId(null);
        setHintError(null);
        return;
      }

      const res = validateRecordedCombo(e);
      if (!res.ok) {
        setHintError(res.reason);
        return;
      }

      // Clear conflicting duplicate binding if another action used the exact same combo
      for (const otherId of KEYBIND_ACTION_ORDER) {
        if (otherId === recordingId) continue;
        const other = keybinds.shortcuts[otherId];
        if (
          other &&
          other.code === res.combo.code &&
          Boolean(other.shift) === Boolean(res.combo.shift) &&
          Boolean(other.ctrl) === Boolean(res.combo.ctrl) &&
          Boolean(other.alt) === Boolean(res.combo.alt) &&
          Boolean(other.meta) === Boolean(res.combo.meta)
        ) {
          setKeybindShortcut(otherId, null);
        }
      }

      setKeybindShortcut(recordingId, res.combo);
      setRecordingId(null);
      setHintError(null);
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [keybinds.shortcuts, recordingId, setKeybindShortcut]);

  if (overlayStyle) {
    return (
      <div className="sm-keybind-box">
        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">{t('shortcutsLabel')}</span>
            <span className="sm-row-sub">{t('shortcutsSub')}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={keybinds.enabled}
            aria-label="Enable Keyboard Shortcuts"
            className={`sm-toggle ${keybinds.enabled ? 'sm-toggle--on' : ''}`}
            onClick={() => updateKeybinds({ enabled: !keybinds.enabled })}
          >
            <span className="sm-toggle-knob" />
          </button>
        </div>

        {hintError && <div className="sm-keybind-warn">{hintError}</div>}

        {keybinds.enabled && (
          <div className="sm-keybind-list">
            {KEYBIND_ACTION_ORDER.map((id) => {
              const meta = KEYBIND_ACTION_META[id];
              const combo = keybinds.shortcuts[id];
              const isRecording = recordingId === id;
              return (
                <div key={id} className="sm-keybind-row">
                  <div className="sm-row-text" style={{ minWidth: 0 }}>
                    <span className="sm-row-title">{meta.label}</span>
                    {!compact && (
                      <span className="sm-row-sub">{meta.desc}</span>
                    )}
                  </div>
                  <div className="sm-keybind-actions">
                    <button
                      type="button"
                      className={`sm-kbd-btn ${
                        isRecording ? 'sm-kbd-btn--recording' : ''
                      }`}
                      onClick={() => {
                        setHintError(null);
                        setRecordingId(isRecording ? null : id);
                      }}
                      title="Click then press new shortcut keys (Backspace to clear)"
                    >
                      {isRecording ? 'Press keys…' : formatKeyCombo(combo)}
                    </button>
                    {combo && !isRecording && (
                      <button
                        type="button"
                        className="sm-kbd-clear"
                        aria-label={`Disable ${meta.label} shortcut`}
                        title="Turn off this shortcut"
                        onClick={() => setKeybindShortcut(id, null)}
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              className="sm-action-btn"
              onClick={() => {
                setRecordingId(null);
                setHintError(null);
                resetKeybinds();
              }}
            >
              <RotateCcw size={13} />
              Reset Shortcuts to Safe Defaults
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
            <Keyboard size={14} className="text-[var(--muted-foreground)]" />
            <span>{t('shortcutsLabel')}</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted-foreground)]">
            {t('shortcutsSub')}
          </p>
        </div>
        <ToggleSwitch
          label="Enable Keyboard Shortcuts"
          checked={keybinds.enabled}
          onChange={(enabled) => updateKeybinds({ enabled })}
        />
      </div>

      {hintError && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--destructive-border)] bg-[var(--destructive-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--destructive-fg)]">
          {hintError}
        </div>
      )}

      {keybinds.enabled && (
        <div className="space-y-1.5 pt-0.5">
          {KEYBIND_ACTION_ORDER.map((id) => {
            const meta = KEYBIND_ACTION_META[id];
            const combo = keybinds.shortcuts[id];
            const isRecording = recordingId === id;
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card-subtle)] px-2.5 py-2"
              >
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium text-[var(--foreground)]">
                    {meta.label}
                  </div>
                  {!compact && (
                    <div className="text-[10.5px] text-[var(--muted-foreground)]">
                      {meta.desc}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setHintError(null);
                      setRecordingId(isRecording ? null : id);
                    }}
                    title="Click and press new keys (Esc to cancel, Backspace to clear)"
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                      isRecording
                        ? 'animate-pulse border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--secondary)] text-[var(--foreground)] hover:bg-[var(--secondary-hover)]'
                    }`}
                  >
                    {isRecording ? 'Press keys…' : formatKeyCombo(combo)}
                  </button>
                  {combo && !isRecording && (
                    <button
                      type="button"
                      onClick={() => setKeybindShortcut(id, null)}
                      title="Disable this key"
                      aria-label={`Disable ${meta.label} shortcut`}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setRecordingId(null);
              setHintError(null);
              resetKeybinds();
            }}
            className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--secondary)] text-[11px] font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
          >
            <RotateCcw size={12} />
            Reset Shortcuts to Defaults
          </button>
        </div>
      )}
    </div>
  );
}
