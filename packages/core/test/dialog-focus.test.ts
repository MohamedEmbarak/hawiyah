import { beforeEach, expect, it } from 'vitest';
import { restoreFocusAfterClose } from '../src/internal.js';

let dialog: HTMLDialogElement; let opener: HTMLButtonElement; let field: HTMLInputElement; let other: HTMLButtonElement;
beforeEach(() => {
  document.body.innerHTML = '<button id="opener">Open</button><dialog><button id="inside">Close</button></dialog><input id="field"><button id="other">Other</button>';
  dialog = document.querySelector('dialog')!; opener = document.querySelector('#opener')!; field = document.querySelector('#field')!; other = document.querySelector('#other')!;
});

it('[dialog-focus] returns focus that was lost, stayed in the dialog or went back to the element before it', () => {
  expect(document.activeElement).toBe(document.body);
  expect(restoreFocusAfterClose(dialog, opener)).toBe(true); expect(document.activeElement).toBe(opener);
  dialog.open = true; dialog.querySelector('button')!.focus(); expect(document.activeElement?.id).toBe('inside');
  expect(restoreFocusAfterClose(dialog, opener)).toBe(true); expect(document.activeElement).toBe(opener);
  other.focus();
  expect(restoreFocusAfterClose(dialog, opener, other)).toBe(true); expect(document.activeElement).toBe(opener);
});

it('[dialog-focus] leaves focus that has moved on', () => {
  field.focus();
  expect(restoreFocusAfterClose(dialog, opener)).toBe(false); expect(document.activeElement).toBe(field);
  expect(restoreFocusAfterClose(dialog, opener, other)).toBe(false); expect(document.activeElement).toBe(field);
});

it('[dialog-focus] reports false without an element that can take focus', () => {
  expect(restoreFocusAfterClose(dialog, null)).toBe(false);
  opener.disabled = true; expect(restoreFocusAfterClose(dialog, opener)).toBe(false);
  opener.remove(); expect(restoreFocusAfterClose(dialog, opener)).toBe(false);
});
