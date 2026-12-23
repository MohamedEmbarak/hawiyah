// createCookiePreferences: the kinds of cookies with a switch each, and the three ways to save a choice. The cases have the same
// ids in the four adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createCookiePreferences, enhance } from '../src/index.js';
import type { CookiePreferencesController, CookiePreferencesOptions } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>, controller: CookiePreferencesController | undefined;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); warn.mockRestore(); });

const entry = (index: number, id: string, label: string, attributes = '', word = '') => `<li><div class="hw-field"><label class="hw-choice" for="kind-${index}"><input class="hw-switch" type="checkbox" role="switch" id="kind-${index}" data-hw-category="${id}" ${attributes}>${label}</label></div>${word}</li>`;
const save = (kind: string, label: string) => `<button class="hw-button" data-variant="${kind === 'confirm' ? 'primary' : 'secondary'}" data-size="md" data-hw-save="${kind}">${label}</button>`;
const after = '<p class="hw-cookie-consent-message" hidden>Your choice is saved.</p><div class="hw-button-group" hidden><button class="hw-button" data-hw-consent-undo>Undo</button><button class="hw-button" data-hw-consent-hide>Hide</button></div>';
const markup = ({ statistics = '', answer = '' } = {}) => `<button>Menu</button><section class="hw-cookie-preferences" data-hw="cookie-preferences" aria-labelledby="settings-title"><h2 id="settings-title">Cookie settings</h2><ul class="hw-cookie-preferences-list" role="list">${entry(0, 'necessary', 'Necessary', 'checked readonly aria-describedby="kind-0-required"', '<span class="hw-cookie-preferences-required" id="kind-0-required">Always on</span>')}${entry(1, 'statistics', 'Statistics', statistics)}${entry(2, 'comfort', 'Comfort')}</ul><p class="hw-error" hidden>Your choice was not saved.</p><div class="hw-button-group">${save('confirm', 'Save my choice')}${save('reject', 'Reject all')}${save('accept', 'Accept all')}</div>${answer}</section>`;
/** The option and the event of each change, in the order in which they arrive. */
function mount(options: CookiePreferencesOptions = {}, html = markup()) {
  document.body.innerHTML = html; const details: unknown[] = [], calls: unknown[] = [];
  region().addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  controller = createCookiePreferences(region(), { onSelectedChange: selected => calls.push(['change', ...selected]), onSave: selected => calls.push(selected), onUndo: () => calls.push('undo'), onOpenChange: open => calls.push(open), ...options });
  return { details, calls, controller };
}
const region = () => document.querySelector<HTMLElement>('.hw-cookie-preferences')!;
const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const press = (text: string) => { button(text).focus(); button(text).click(); };
const switches = () => [...document.querySelectorAll<HTMLInputElement>('input[role="switch"]')];
const on = () => switches().map(input => input.checked);
const flip = async (index: number) => { switches()[index]!.focus(); switches()[index]!.click(); await Promise.resolve(); };
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;

it('[PREFERENCES-02] a required kind is on, read-only and in the tab order; no key, press or script switches it off, and every report holds it', async () => {
  // A page may have forgotten the native attribute: a required kind is on all the same.
  for (const html of [markup(), markup().replace('checked readonly', 'readonly')]) {
    const { calls, controller } = mount({ selected: [] }, html), [necessary] = switches();
    expect(necessary!.checked).toBe(true); expect(necessary!.readOnly).toBe(true); expect(necessary!.getAttribute('aria-disabled')).toBe('true'); expect(necessary!.disabled).toBe(false); expect(necessary!.tabIndex).toBe(0);
    await flip(0); expect(document.activeElement).toBe(necessary); expect(necessary!.checked).toBe(true);
    const key = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); necessary!.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
    necessary!.labels![0]!.click(); await Promise.resolve(); expect(necessary!.checked).toBe(true); controller.setSelected([]); expect(controller.selected).toEqual(['necessary']); expect(calls).toEqual([]);
    press('Save my choice'); expect(calls).toEqual([['necessary']]); controller.destroy();
  }
  mount(); expect(switches().slice(1).map(input => [input.readOnly, input.getAttribute('aria-disabled')])).toEqual([[false, null], [false, null]]);
});

it('[PREFERENCES-03] each switch reports the kinds that are on, in their order; the application may set the choice', async () => {
  const { calls, details, controller } = mount({ selected: ['comfort'] }); expect(on()).toEqual([true, false, true]);
  await flip(1); await flip(2); expect(on()).toEqual([true, true, false]); expect(calls.splice(0)).toEqual([['change', 'necessary', 'statistics', 'comfort'], ['change', 'necessary', 'statistics']]); expect(details.splice(0)).toEqual([{ selected: ['necessary', 'statistics', 'comfort'] }, { selected: ['necessary', 'statistics'] }]);
  controller.setSelected(['comfort', 'gone']); expect(on()).toEqual([true, false, true]); expect(calls).toEqual([['change', 'necessary', 'comfort']]);
  controller.setSelected(['necessary', 'comfort']); expect(calls).toHaveLength(1); controller.destroy();
  // Without the option the markup says what is on.
  expect(mount({}, markup({ statistics: 'checked' })).controller.selected).toEqual(['necessary', 'statistics']);
});

it('[PREFERENCES-04] confirm reports the present choice, reject only the required kinds, accept all of them; the switches follow and the settings stay', async () => {
  const { calls, details, controller } = mount(); expect(button('Save my choice').type).toBe('button');
  await flip(2); press('Save my choice'); expect(calls.splice(0)).toEqual([['change', 'necessary', 'comfort'], ['necessary', 'comfort']]); expect(details.splice(0)).toEqual([{ selected: ['necessary', 'comfort'] }, { save: ['necessary', 'comfort'] }]);
  press('Accept all'); expect(calls.splice(0)).toEqual([['change', 'necessary', 'statistics', 'comfort'], ['necessary', 'statistics', 'comfort']]); expect(on()).toEqual([true, true, true]);
  press('Reject all'); expect(calls.splice(0)).toEqual([['change', 'necessary'], ['necessary']]); expect(on()).toEqual([true, false, false]);
  press('Reject all'); expect(calls.splice(0)).toEqual([['necessary']]); expect(region().hidden).toBe(false); expect(document.activeElement).toBe(button('Reject all'));
  controller.save('accept'); expect(calls.splice(0).at(-1)).toEqual(['necessary', 'statistics', 'comfort']); controller.save('other' as 'accept'); expect(calls).toEqual([]);
});

it('[PREFERENCES-05] what the application receives is its own list', () => {
  const { controller } = mount({ onSave: selected => selected.push('mine'), onSelectedChange: selected => selected.push('mine') }); press('Accept all'); expect(controller.selected).toEqual(['necessary', 'statistics', 'comfort']); controller.selected.pop(); expect(controller.selected).toHaveLength(3);
});

it('[PREFERENCES-06] with an authored message it replaces the settings and takes the focus; Hide closes them, Undo brings the switches back as they were', () => {
  const { calls, details } = mount({ selected: ['statistics'] }, markup({ answer: after }));
  press('Reject all'); const message = region().querySelector<HTMLElement>('.hw-cookie-consent-message')!, shown = () => [...region().children].filter(part => !(part as HTMLElement).hidden).map(part => part.className);
  expect(shown()).toEqual(['hw-cookie-consent-message', 'hw-button-group']); expect(document.activeElement).toBe(message); expect(region().querySelector('h2')!.hidden).toBe(true);
  press('Undo'); expect(shown()).toEqual(['', 'hw-cookie-preferences-list', 'hw-button-group']); expect(on()).toEqual([true, true, false]); expect(document.activeElement).toBe(region().querySelector('h2'));
  expect(calls.splice(0)).toEqual([['change', 'necessary'], ['necessary'], ['change', 'necessary', 'statistics'], 'undo']); expect(details.splice(0)).toEqual([{ selected: ['necessary'] }, { save: ['necessary'] }, { selected: ['necessary', 'statistics'] }, { undo: true }]);
  press('Save my choice'); press('Hide'); expect(region().hidden).toBe(true); expect(calls).toEqual([['necessary', 'statistics'], false]);
});

it('[PREFERENCES-07] while the choice is being saved no switch and no button changes anything; an error stands above the buttons and they work again', async () => {
  const { calls, controller } = mount({ status: 'idle', loadingMessage: 'Saving your choice' }, markup({ answer: after }));
  await flip(1); press('Save my choice'); calls.length = 0; controller.setStatus('loading');
  const buttons = () => [...region().querySelectorAll<HTMLButtonElement>('[data-hw-save]')];
  expect(buttons().map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled])).toEqual([['true', 'true', false], [null, 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Save my choice'));
  expect(switches().map(input => [input.readOnly, input.disabled])).toEqual([[true, false], [true, false], [true, false]]); await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  await flip(1); await flip(2); press('Accept all'); expect(on()).toEqual([true, true, false]); expect(calls).toEqual([]);
  controller.setStatus('error'); const alert = region().querySelector<HTMLElement>('p.hw-error')!; expect(alert.hidden).toBe(false); expect(alert.getAttribute('role')).toBe('alert'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
  expect(switches().map(input => [input.readOnly, input.getAttribute('aria-disabled')])).toEqual([[true, 'true'], [false, null], [false, null]]);
  await flip(2); press('Save my choice'); expect(calls.at(-1)).toEqual(['necessary', 'statistics', 'comfort']);
  controller.setStatus('success'); expect(region().querySelector<HTMLElement>('.hw-cookie-consent-message')!.hidden).toBe(false);
});

it('[PREFERENCES-13] an application may close and open the settings; enhance starts them and destroy gives the authored markup back', async () => {
  document.body.innerHTML = markup({ answer: after }); const before = document.body.innerHTML, seen: unknown[] = []; region().addEventListener('hw:change', event => seen.push((event as CustomEvent).detail));
  const stop = enhance(document.body); await flip(1); press('Save my choice'); expect(seen).toEqual([{ selected: ['necessary', 'statistics'] }, { save: ['necessary', 'statistics'] }]); stop(); expect(document.body.innerHTML).toBe(before);
  press('Accept all'); await flip(2); expect(seen).toHaveLength(2);
  const { controller } = mount({ open: false, finalFocus: () => button('Menu') }, markup({ answer: after })); expect(region().hidden).toBe(true); controller.setOpen(true); expect(region().hidden).toBe(false);
  press('Accept all'); press('Hide'); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(button('Menu')); controller.setOpen(true); expect(region().querySelector<HTMLElement>('ul')!.hidden).toBe(false);
});

it('[PREFERENCES-14] without script every button can be the submit button of a form, and a reset of that form leaves the choice', async () => {
  document.body.innerHTML = `<form>${markup()}</form>`; expect(button('Reject all').type).toBe('submit');
  controller = createCookiePreferences(region()); const submit = vi.fn((event: Event) => event.preventDefault()); document.querySelector('form')!.addEventListener('submit', submit);
  await flip(1); press('Save my choice'); expect(submit).not.toHaveBeenCalled(); document.querySelector('form')!.reset(); await vi.waitFor(() => expect(on()).toEqual([true, true, false])); expect(controller.selected).toEqual(['necessary', 'statistics']);
  controller.destroy(); controller = undefined; expect(button('Reject all').type).toBe('submit');
});
