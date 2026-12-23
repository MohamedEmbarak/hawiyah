import { expect, it } from 'vitest';
import { isRemoveKey } from '../src/internal.js';

const key = (name: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, ...init });

it('[REMOVE-KEY-01] is true for Delete and Backspace, once for each key press', () => {
  expect(isRemoveKey(key('Delete'))).toBe(true); expect(isRemoveKey(key('Backspace'))).toBe(true);
  // A held key repeats; the first event has removed one chip and moved the focus to the next one.
  expect(isRemoveKey(key('Delete', { repeat: true }))).toBe(false); expect(isRemoveKey(key('Backspace', { repeat: true }))).toBe(false);
});

it('[REMOVE-KEY-02] leaves every other key and the shortcuts of the browser alone, and prevents nothing itself', () => {
  for (const name of ['Enter', ' ', 'Escape', 'Tab', 'ArrowLeft', 'x', 'Del']) expect(isRemoveKey(key(name)), name).toBe(false);
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) expect(isRemoveKey(key('Backspace', { [modifier]: true })), modifier).toBe(false);
  const event = key('Delete', { cancelable: true }); isRemoveKey(event); expect(event.defaultPrevented).toBe(false);
  // The synthetic event of a framework is enough.
  expect(isRemoveKey({ key: 'Delete' })).toBe(true);
});
