import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYBINDS } from '../defaults';
import {
  formatKeyCombo,
  getShortcutHint,
  isTypingTarget,
  matchesKeyCombo,
  resolveKeybindAction,
  validateRecordedCombo,
} from '../keybinds';

describe('keybinds', () => {
  it('uses Shift-based layout-independent defaults that avoid Ctrl+K / Alt browser conflicts', () => {
    expect(DEFAULT_KEYBINDS.enabled).toBe(true);
    expect(DEFAULT_KEYBINDS.shortcuts.toggleDrawer).toEqual({
      code: 'KeyM',
      shift: true,
    });
    expect(DEFAULT_KEYBINDS.shortcuts.toggleCommandPalette).toEqual({
      code: 'KeyK',
      shift: true,
    });
    expect(DEFAULT_KEYBINDS.shortcuts.toggleCinema).toEqual({
      code: 'KeyC',
      shift: true,
    });
    expect(DEFAULT_KEYBINDS.shortcuts.togglePip).toEqual({
      code: 'KeyI',
      shift: true,
    });

    for (const combo of Object.values(DEFAULT_KEYBINDS.shortcuts)) {
      expect(combo?.alt).toBeFalsy();
      expect(combo?.ctrl).toBeFalsy();
    }
  });

  it('formats shortcuts clearly for humans and respects disabled state in hints', () => {
    expect(formatKeyCombo({ code: 'KeyM', shift: true })).toBe('Shift + M');
    expect(formatKeyCombo({ code: 'Backslash' })).toBe('\\');
    expect(formatKeyCombo(null)).toBe('Off');
    expect(getShortcutHint(DEFAULT_KEYBINDS, 'toggleStage')).toBe(' (Shift + F)');
    expect(
      getShortcutHint({ ...DEFAULT_KEYBINDS, enabled: false }, 'toggleStage')
    ).toBe('');
  });

  it('matches physical code even on non-Latin key values and checks Shadow DOM typing targets', () => {
    expect(
      matchesKeyCombo(
        {
          code: 'KeyM',
          key: 'µ',
          shiftKey: true,
          ctrlKey: false,
          altKey: false,
          metaKey: false,
        },
        { code: 'KeyM', shift: true }
      )
    ).toBe(true);

    const fakeInputTarget = {
      tagName: 'INPUT',
      isContentEditable: false,
      getAttribute: () => null,
    } as unknown as HTMLElement;

    expect(isTypingTarget({ target: fakeInputTarget })).toBe(true);

    // Shadow DOM search box: target may be host while composedPath()[0] is INPUT
    const fakeHost = {
      tagName: 'YTMUSIC-SEARCH-BOX',
      isContentEditable: false,
      getAttribute: () => null,
    } as unknown as HTMLElement;

    expect(
      resolveKeybindAction(
        {
          code: 'KeyM',
          key: 'M',
          shiftKey: true,
          ctrlKey: false,
          altKey: false,
          metaKey: false,
          target: fakeHost,
          composedPath: () => [fakeInputTarget, fakeHost],
        },
        DEFAULT_KEYBINDS
      )
    ).toBeNull();

    const fakeBody = {
      tagName: 'BODY',
      isContentEditable: false,
      getAttribute: () => null,
    } as unknown as HTMLElement;

    expect(
      resolveKeybindAction(
        {
          code: 'KeyC',
          key: 'C',
          shiftKey: true,
          ctrlKey: false,
          altKey: false,
          metaKey: false,
          target: fakeBody,
          composedPath: () => [fakeBody],
        },
        DEFAULT_KEYBINDS
      )
    ).toBe('toggleCinema');
  });

  it('rejects reserved Chrome shortcuts and bare YTM typing keys when recording', () => {
    expect(
      validateRecordedCombo({
        code: 'KeyK',
        key: 'k',
        ctrlKey: true,
        altKey: false,
        shiftKey: false,
        metaKey: false,
      }).ok
    ).toBe(false);

    expect(
      validateRecordedCombo({
        code: 'KeyS',
        key: 's',
        ctrlKey: false,
        altKey: true,
        shiftKey: false,
        metaKey: false,
      }).ok
    ).toBe(false);

    expect(
      validateRecordedCombo({
        code: 'KeyF',
        key: 'f',
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false,
      }).ok
    ).toBe(false);

    expect(
      validateRecordedCombo({
        code: 'KeyF',
        key: 'F',
        ctrlKey: false,
        altKey: false,
        shiftKey: true,
        metaKey: false,
      })
    ).toEqual({
      ok: true,
      combo: { code: 'KeyF', shift: true },
    });

    expect(
      validateRecordedCombo({
        code: 'F8',
        key: 'F8',
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false,
      })
    ).toEqual({
      ok: true,
      combo: { code: 'F8' },
    });
  });
});
