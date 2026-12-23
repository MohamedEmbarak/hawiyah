import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastVisits, getToasts, lockPageScroll, prepareToastDismissFocus } from '../src/internal.js';
import { countListeners } from './fixtures/layout';

let shortcut: string | undefined; let visits: ReturnType<typeof createToastVisits>;
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!; const active = () => document.activeElement!.id;
const toast = (id: string) => `<article class="hw-toast" data-hw-toast="${id}"><button id="${id}" data-hw-dismiss>Dismiss</button></article>`;
/** Whether the key was used. */
const press = (key: string, options: KeyboardEventInit = {}) => !document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }));
beforeEach(() => {
  document.body.innerHTML = `<button id="save">Save</button><input id="name"><section class="hw-toast-region" id="region" tabindex="-1">${toast('one')}${toast('two')}</section><button id="after">After</button><dialog></dialog>`;
  shortcut = 'F8'; visits = createToastVisits(find('#region'), () => shortcut); visits.sync();
});
afterEach(() => { visits.destroy(); document.body.replaceChildren(); vi.restoreAllMocks(); });
/** The reader presses the button of a message, and the application takes the message away. */
function dismiss(id: string) { const button = find(`#${id}`); button.focus(); const move = prepareToastDismissFocus(find('#region'), button.closest<HTMLElement>('.hw-toast')!, visits.previous); button.closest('.hw-toast')!.remove(); move(); visits.sync(); }

it('[TOAST-KEY-04] the key leads to the messages and back, and so does Escape, which takes no message away', () => {
  find('#name').focus(); expect(press('F8')).toBe(true); expect(active()).toBe('region'); expect(press('F8')).toBe(true); expect(active()).toBe('name');
  press('F8'); find('#two').focus(); expect(press('Escape')).toBe(true); expect(active()).toBe('name'); expect(getToasts(find('#region'))).toHaveLength(2);
  // Elsewhere Escape is not ours.
  expect(press('Escape')).toBe(false); expect(press('F9')).toBe(false); expect(active()).toBe('name');
});

it('[TOAST-KEY-05] without a message, without a shortcut and behind a modal the key keeps its meaning', () => {
  find('#name').focus(); const dialog = document.querySelector('dialog')!; dialog.open = true; const release = lockPageScroll(dialog); expect(press('F8')).toBe(false); dialog.open = false; release(); expect(press('F8')).toBe(true); press('F8');
  shortcut = undefined; visits.sync(); expect(press('F8')).toBe(false); shortcut = 'Alt+T'; visits.sync(); expect(press('F8')).toBe(false); expect(press('t', { altKey: true })).toBe(true); press('Escape'); expect(active()).toBe('name');
  for (const message of getToasts(find('#region'))) message.remove(); visits.sync(); expect(press('t', { altKey: true })).toBe(false); expect(active()).toBe('name');
});

it('[TOAST-KEY-06] after the last message the focus is where it was before it came, by the key or in another way', () => {
  find('#name').focus(); press('F8'); dismiss('one'); expect(active()).toBe('two'); dismiss('two'); expect(active()).toBe('name');
  find('#region').innerHTML = toast('three'); visits.sync(); find('#after').focus(); dismiss('three'); expect(active()).toBe('after');
});

it('[TOAST-KEY-07] only when that place has gone, or there was none, does the region take it', () => {
  find('#name').focus(); press('F8'); find('#name').remove(); dismiss('one'); dismiss('two'); expect(active()).toBe('region'); expect(press('F8')).toBe(false);
  // A visit that has ended is forgotten: this one comes from nowhere.
  find('#region').innerHTML = toast('three') + toast('four'); find('#save').focus(); visits.sync(); press('F8'); press('F8'); expect(active()).toBe('save'); find('#save').blur(); find('#three').focus(); dismiss('three'); dismiss('four'); expect(active()).toBe('region');
});

it('[TOAST-KEY-08] a press on the empty page ends a visit, a window that is used again and a control that goes do not', () => {
  // Here the element that the browser names after a removal is the body, which is no place to go back to.
  find('#save').focus(); find('#one').focus(); find('#one').remove(); find('#two').focus(); expect(visits.previous?.id).toBe('save'); find('#name').focus(); expect(visits.previous).toBeNull(); find('[data-hw-toast="one"]').innerHTML = '<button id="one" data-hw-dismiss>Dismiss</button>';
  find('#save').focus(); find('#one').focus(); find('#one').blur(); find('#one').focus(); expect(visits.previous?.id).toBe('save'); find('#one').blur(); find('#two').focus(); expect(visits.previous).toBeNull();
});

it('[TOAST-KEY-09] a reader at the region itself is sent back when the application takes the messages away', () => {
  find('#save').focus(); press('F8'); for (const message of getToasts(find('#region'))) message.remove(); visits.sync(); expect(active()).toBe('save');
});

it('[TOAST-KEY-10] listens on the document only while there is a shortcut, and to nothing after its end', () => {
  visits.destroy(); shortcut = undefined; const left = countListeners(); visits = createToastVisits(find('#region'), () => shortcut); visits.sync(); expect(left().filter(name => name.startsWith('document'))).toEqual([]);
  shortcut = 'F8'; visits.sync(); visits.sync(); expect(left().filter(name => name.startsWith('document'))).toEqual(['document:keydown']); visits.destroy(); visits.sync(); expect(left()).toEqual([]); find('#name').focus(); expect(press('F8')).toBe(false);
});
