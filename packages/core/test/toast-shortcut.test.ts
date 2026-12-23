import { afterEach, expect, it } from 'vitest';
import { isShortcut } from '../src/toast-shortcut.js';

afterEach(() => document.body.replaceChildren());
const press = (key: string, options: KeyboardEventInit = {}, target: EventTarget = document.body) => { let event!: KeyboardEvent; const read = (given: Event) => { event = given as KeyboardEvent; }; document.addEventListener('keydown', read, { once: true }); target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })); return event; };

it('[TOAST-KEY-01] reads the names of aria-keyshortcuts: a key alone, one with modifiers, and several', () => {
  expect(isShortcut(press('F8'), 'F8')).toBe(true); expect(isShortcut(press('F9'), 'F8')).toBe(false); expect(isShortcut(press('F8', { ctrlKey: true }), 'F8')).toBe(false);
  expect(isShortcut(press('t', { altKey: true }), 'Alt+T')).toBe(true); expect(isShortcut(press('T', { altKey: true, shiftKey: true }), 'Alt+T')).toBe(false); expect(isShortcut(press('T', { altKey: true, shiftKey: true }), 'Shift+Alt+t')).toBe(true); expect(isShortcut(press('t'), 'Alt+T')).toBe(false); expect(isShortcut(press('m', { metaKey: true }), 'Control+M Meta+M')).toBe(true); expect(isShortcut(press('m', { ctrlKey: true }), 'Control+M Meta+M')).toBe(true);
  expect(isShortcut(press(' ', { ctrlKey: true }), 'Control+Space')).toBe(true); expect(isShortcut(press('+', { ctrlKey: true, shiftKey: true }), 'Control+Plus')).toBe(true); expect(isShortcut(press('1', { altKey: true, shiftKey: true }), 'Alt+1')).toBe(true); for (const nothing of ['', ' ']) expect(isShortcut(press('F8'), nothing)).toBe(false);
});

it('[TOAST-KEY-02] finds the key of a letter on an Arabic keyboard and with Option on a Mac', () => {
  expect(isShortcut(press('\u0641', { altKey: true, code: 'KeyT' }), 'Alt+T')).toBe(true); expect(isShortcut(press('\u2020', { altKey: true, code: 'KeyT' }), 'Alt+T')).toBe(true); expect(isShortcut(press('Dead', { altKey: true, code: 'KeyE' }), 'Alt+E')).toBe(true); expect(isShortcut(press('\u0661', { altKey: true, code: 'Digit1' }), 'Alt+1')).toBe(true);
  // On another Latin keyboard the letter counts, not the place.
  expect(isShortcut(press('z', { altKey: true, code: 'KeyY' }), 'Alt+Y')).toBe(false); expect(isShortcut(press('z', { altKey: true, code: 'KeyY' }), 'Alt+Z')).toBe(true);
});

it('[TOAST-KEY-03] leaves alone what is used already, repeats or belongs to a text', () => {
  const used = press('F8'); used.preventDefault(); expect(isShortcut(used, 'F8')).toBe(false); expect(isShortcut(press('F8', { repeat: true }), 'F8')).toBe(false); expect(isShortcut(press('F8', { isComposing: true }), 'F8')).toBe(false);
  document.body.innerHTML = '<input><input type="checkbox"><textarea></textarea><div contenteditable="true"><b>x</b></div>'; const [field, box, area, rich] = [...document.querySelectorAll('input, textarea, b')];
  for (const editable of [field, area, rich]) { expect(isShortcut(press('n', {}, editable), 'N')).toBe(false); expect(isShortcut(press('n', { altKey: true }, editable), 'Alt+N')).toBe(true); expect(isShortcut(press('F8', {}, editable), 'F8')).toBe(true); }
  expect(isShortcut(press('n', {}, box), 'N')).toBe(true);
});
