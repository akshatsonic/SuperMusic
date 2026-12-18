import type { KeyCombo, KeybindActionId, KeybindSettings } from './types';

export interface KeybindMeta {
  id: KeybindActionId;
  label: string;
  desc: string;
}

export const KEYBIND_ACTION_META: Record<KeybindActionId, KeybindMeta> = {
  toggleDrawer: {
    id: 'toggleDrawer',
    label: 'Open SuperMusic Menu',
    desc: 'Show or hide themes, sound effects, and quick toggles',
  },
  toggleStage: {
    id: 'toggleStage',
    label: 'Big Lyrics Stage',
    desc: 'Expand the full-screen lyrics & album cover view',
  },
  toggleCinema: {
    id: 'toggleCinema',
    label: 'Cinema Mode',
    desc: 'Watch video/cover beside Artist Profile and albums',
  },
  toggleVisualizer: {
    id: 'toggleVisualizer',
    label: 'Live Audio Visuals',
    desc: 'Show 60fps reactive waves & bars on your player',
  },
  togglePip: {
    id: 'togglePip',
    label: 'Mini Floating Window',
    desc: 'Pop out a tiny always-on-top music window',
  },
  toggleCommandPalette: {
    id: 'toggleCommandPalette',
    label: 'Quick Command Search',
    desc: 'Jump to any theme, preset, or feature by typing',
  },
  toggleHelp: {
    id: 'toggleHelp',
    label: 'Welcome Tour & Help',
    desc: 'Replay the simple step-by-step guide anytime',
  },
};

export const KEYBIND_ACTION_ORDER: KeybindActionId[] = [
  'toggleDrawer',
  'toggleStage',
  'toggleCinema',
  'toggleVisualizer',
  'togglePip',
  'toggleCommandPalette',
  'toggleHelp',
];

const SPECIAL_CODE_LABELS: Record<string, string> = {
  Space: 'Space',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
};

const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
]);

const BROWSER_RESERVED_CTRL = new Set([
  'KeyW',
  'KeyT',
  'KeyN',
  'KeyR',
  'KeyQ',
  'KeyL',
  'KeyK',
  'KeyH',
  'KeyJ',
  'KeyF',
  'KeyP',
  'KeyS',
  'Tab',
]);

const SAFE_SINGLE_CODES = new Set([
  'F1',
  'F2',
  'F3',
  'F4',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'Backslash',
  'Backquote',
  'BracketLeft',
  'BracketRight',
  'Insert',
  'Pause',
]);

/**
 * Formats a physical KeyboardEvent.code into a clear human label.
 */
export function formatKeyCode(code: string): string {
  if (!code) return '';
  if (SPECIAL_CODE_LABELS[code]) return SPECIAL_CODE_LABELS[code];
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith('Numpad')) {
    return `Num ${code.slice(6)}`;
  }
  return code;
}

/**
 * Formats a KeyCombo into e.g. "Shift + M" or "Off".
 */
export function formatKeyCombo(combo: KeyCombo | null | undefined): string {
  if (!combo || !combo.code) return 'Off';
  const parts: string[] = [];
  if (combo.ctrl) parts.push('Ctrl');
  if (combo.meta) parts.push('Cmd');
  if (combo.alt) parts.push('Alt');
  if (combo.shift) parts.push('Shift');
  parts.push(formatKeyCode(combo.code));
  return parts.join(' + ');
}

/**
 * Returns a short tooltip suffix such as " (Shift + M)" or "" if disabled.
 */
export function getShortcutHint(
  keybinds: KeybindSettings | undefined,
  action: KeybindActionId
): string {
  if (!keybinds?.enabled) return '';
  const combo = keybinds.shortcuts[action];
  if (!combo) return '';
  return ` (${formatKeyCombo(combo)})`;
}

export type KeyEventLike = Pick<
  KeyboardEvent,
  'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'
>;

/**
 * Matches a KeyboardEvent against a configured KeyCombo using layout-independent `code`.
 */
export function matchesKeyCombo(
  event: KeyEventLike,
  combo: KeyCombo | null | undefined
): boolean {
  if (!combo || !combo.code) return false;
  if (Boolean(combo.ctrl) !== Boolean(event.ctrlKey)) return false;
  if (Boolean(combo.alt) !== Boolean(event.altKey)) return false;
  if (Boolean(combo.shift) !== Boolean(event.shiftKey)) return false;
  if (Boolean(combo.meta) !== Boolean(event.metaKey)) return false;

  if (event.code) {
    return event.code.toLowerCase() === combo.code.toLowerCase();
  }

  // Fallback for synthetic events lacking `code`
  if (combo.code.startsWith('Key') && combo.code.length === 4) {
    return event.key.toLowerCase() === combo.code.slice(3).toLowerCase();
  }
  return event.key.toLowerCase() === combo.code.toLowerCase();
}

/**
 * Checks `target` AND `composedPath()` so Shadow DOM search/input boxes in YTM
 * never trigger SuperMusic shortcuts while typing.
 */
export function isTypingTarget(
  event: Pick<KeyboardEvent, 'target'> & { composedPath?: () => EventTarget[] }
): boolean {
  const nodes: EventTarget[] =
    typeof event.composedPath === 'function'
      ? event.composedPath()
      : event.target
        ? [event.target]
        : [];

  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue;
    const el = node as HTMLElement;
    const tag = el.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    if (el.isContentEditable) return true;
    const role = el.getAttribute?.('role');
    if (role === 'textbox' || role === 'searchbox' || role === 'combobox') {
      return true;
    }
  }
  return false;
}

/**
 * Resolves which SuperMusic action should run for a keyboard event, if any.
 */
export function resolveKeybindAction(
  event: KeyEventLike &
    Pick<KeyboardEvent, 'target'> & { composedPath?: () => EventTarget[] },
  keybinds: KeybindSettings | undefined
): KeybindActionId | null {
  if (!keybinds?.enabled) return null;
  if (isTypingTarget(event)) return null;

  for (const actionId of KEYBIND_ACTION_ORDER) {
    const combo = keybinds.shortcuts[actionId];
    if (matchesKeyCombo(event, combo)) {
      return actionId;
    }
  }
  return null;
}

/**
 * Validates and normalizes a newly recorded shortcut press, blocking Chrome/Edge
 * reserved keys and bare typing letters so shortcuts never hijack YouTube or browser settings.
 */
export function validateRecordedCombo(
  event: KeyEventLike
): { ok: true; combo: KeyCombo } | { ok: false; reason: string } {
  const code = event.code || '';
  if (!code || MODIFIER_CODES.has(code)) {
    return { ok: false, reason: 'Now press a letter, number, or F-key…' };
  }

  if (code === 'Escape') {
    return { ok: false, reason: 'Escape always closes menus' };
  }
  if (code === 'F5' || code === 'F11' || code === 'F12') {
    return { ok: false, reason: `${code} is used by Chrome — pick another key` };
  }

  const ctrl = Boolean(event.ctrlKey);
  const alt = Boolean(event.altKey);
  const shift = Boolean(event.shiftKey);
  const meta = Boolean(event.metaKey);

  if (alt && !ctrl && !shift && !meta) {
    return {
      ok: false,
      reason: 'Alt alone can open your browser menu — hold Shift or use Shift + key',
    };
  }

  if ((ctrl || meta) && !alt && !shift && BROWSER_RESERVED_CTRL.has(code)) {
    return {
      ok: false,
      reason: `${formatKeyCombo({ code, ctrl, meta })} controls Chrome — try Shift + ${formatKeyCode(code)}`,
    };
  }

  const hasModifier = ctrl || alt || shift || meta;
  if (!hasModifier && !SAFE_SINGLE_CODES.has(code)) {
    return {
      ok: false,
      reason: 'Hold Shift (or use Backslash \\ / F1–F10) so YouTube keys do not clash',
    };
  }

  return {
    ok: true,
    combo: {
      code,
      ...(ctrl ? { ctrl: true } : {}),
      ...(alt ? { alt: true } : {}),
      ...(shift ? { shift: true } : {}),
      ...(meta ? { meta: true } : {}),
    },
  };
}
