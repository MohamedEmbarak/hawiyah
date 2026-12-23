// hw-cookie-preferences: the kinds of cookies with a switch each, and the three ways to save a choice. The cases have the same
// ids in the four adapters; the server output is in ssr.test.ts and hydration.test.ts.
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { HwCookieCategory } from '@hawiyah/angular';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const categories: HwCookieCategory[] = [{ id: 'necessary', label: 'Necessary', description: 'They keep you signed in.', required: true }, { id: 'statistics', label: 'Statistics', description: 'They count visits.' }, { id: 'comfort', label: 'Comfort' }];
const buttons = 'confirmLabel="Save my choice" rejectLabel="Reject all" acceptLabel="Accept all"', labels = `title="Cookie settings" [categories]="categories" requiredLabel="Always on" ${buttons}`;
const answer = 'successMessage="Your choice is saved." hideLabel="Hide" undoLabel="Undo"', events = '(saved)="log($event)" (selectedChange)="log([\'change\'].concat($event))" (openChange)="log($event)"';
const region = () => document.querySelector<HTMLElement>('hw-cookie-preferences')!;
const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const switches = () => [...document.querySelectorAll<HTMLInputElement>('input[role="switch"]')];
const on = () => switches().map(input => input.checked);
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;
/** The texts of the elements that describe a control, in the order in which they are read. */
const described = (element: Element) => (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map(id => document.getElementById(id)?.textContent);
function open<T extends object>(template: string, state: T = {} as T) {
  document.body.replaceChildren(); const seen: unknown[] = [];
  const host = page(template, { categories, log: (event: unknown) => { seen.push(event); }, ...state }); host.update();
  return { ...host, seen, press(text: string) { button(text).focus(); button(text).click(); host.update(); }, async flip(index: number) { switches()[index]!.focus(); switches()[index]!.click(); await Promise.resolve(); host.update(); } };
}

it('[PREFERENCES-01] a region named by its heading holds the text, the policy, one switch for each kind and the three buttons, in the order in which they are read', () => {
  open(`<hw-cookie-preferences ${labels} class="mine" data-place="page" description="Choose which cookies this service may use." policyHref="/cookies" policyLabel="Cookie policy"><p id="extra">More</p></hw-cookie-preferences>`);
  expect(region().getAttribute('role')).toBe('region'); expect([...region().classList].sort()).toEqual(['hw-cookie-preferences', 'mine']); expect(region().dataset.place).toBe('page'); expect(region().hasAttribute('title')).toBe(false);
  expect([...region().children].map(part => part.localName)).toEqual(['h2', 'p', 'a', 'p', 'ul', 'div']);
  const heading = region().querySelector('h2')!; expect(heading.textContent).toBe('Cookie settings'); expect(region().getAttribute('aria-labelledby')).toBe(heading.id);
  const list = region().querySelector('ul')!; expect(list.className).toBe('hw-cookie-preferences-list'); expect(list.getAttribute('role')).toBe('list'); expect(list.children).toHaveLength(3);
  expect(switches().map(input => [input.type, input.labels![0]!.textContent, input.checked, input.disabled])).toEqual([['checkbox', 'Necessary', true, false], ['checkbox', 'Statistics', false, false], ['checkbox', 'Comfort', false, false]]);
  // The word and the description belong to the switch, so a screen reader reads them with it.
  expect(switches().map(described)).toEqual([['Always on', 'They keep you signed in.'], ['They count visits.'], []]);
  expect([...list.querySelectorAll('.hw-cookie-preferences-required')].map(word => [word.parentElement === list.firstElementChild, word.textContent])).toEqual([[true, 'Always on']]);
  const group = region().querySelector('.hw-button-group')!; expect([...group.children].map(item => [item.textContent, (item as HTMLElement).dataset.variant, item.getAttribute('type')])).toEqual([['Save my choice', 'primary', 'button'], ['Reject all', 'secondary', 'button'], ['Accept all', 'secondary', 'button']]);
});

it('[PREFERENCES-16] reject and accept have one look, which choiceVariant sets for both', () => {
  open(`<hw-cookie-preferences ${labels} choiceVariant="primary" />`);
  expect([...region().querySelectorAll<HTMLElement>('.hw-button-group > button')].map(item => item.dataset['variant'])).toEqual(['primary', 'primary', 'primary']);
});

it('[PREFERENCES-02] a required kind is on, read-only and in the tab order; no key, press or script switches it off, and every report holds it', async () => {
  for (const selected of [undefined, []]) {
    const { seen, press, flip } = open(`<hw-cookie-preferences ${labels} ${selected ? '[selected]="selected"' : ''} ${events} />`, { selected }), [necessary] = switches();
    expect(necessary!.checked).toBe(true); expect(necessary!.readOnly).toBe(true); expect(necessary!.getAttribute('aria-disabled')).toBe('true'); expect(necessary!.disabled).toBe(false); expect(necessary!.tabIndex).toBe(0);
    await flip(0); expect(document.activeElement).toBe(necessary); expect(necessary!.checked).toBe(true);
    const key = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); necessary!.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
    necessary!.labels![0]!.click(); await Promise.resolve(); expect(necessary!.checked).toBe(true); expect(seen).toEqual([]);
    press('Save my choice'); expect(seen).toEqual([['necessary']]);
  }
  expect(switches().slice(1).map(input => [input.readOnly, input.getAttribute('aria-disabled')])).toEqual([[false, null], [false, null]]);
});

it('[PREFERENCES-03] each switch reports the kinds that are on, in their order; [(selected)] holds the choice in the application', async () => {
  const { state, seen, flip, update } = open(`<hw-cookie-preferences ${labels} [(selected)]="selected" ${events} />`, { selected: ['comfort'] as readonly string[] }); expect(on()).toEqual([true, false, true]);
  await flip(1); expect(state.selected).toEqual(['necessary', 'statistics', 'comfort']); await flip(2); expect(state.selected).toEqual(['necessary', 'statistics']); expect(on()).toEqual([true, true, false]);
  expect(seen).toEqual([['change', 'necessary', 'statistics', 'comfort'], ['change', 'necessary', 'statistics']]);
  update({ selected: ['comfort', 'gone'] }); expect(on()).toEqual([true, false, true]); expect(seen).toHaveLength(2);
});

it('[PREFERENCES-04] confirm reports the present choice, reject only the required kinds, accept all of them; the switches follow and the settings stay', async () => {
  const { seen, press, flip } = open(`<hw-cookie-preferences ${labels} ${events} />`);
  await flip(2); press('Save my choice'); expect(seen.splice(0)).toEqual([['change', 'necessary', 'comfort'], ['necessary', 'comfort']]);
  press('Accept all'); expect(seen.splice(0)).toEqual([['change', 'necessary', 'statistics', 'comfort'], ['necessary', 'statistics', 'comfort']]); expect(on()).toEqual([true, true, true]);
  press('Reject all'); expect(seen.splice(0)).toEqual([['change', 'necessary'], ['necessary']]); expect(on()).toEqual([true, false, false]);
  press('Reject all'); expect(seen.splice(0)).toEqual([['necessary']]);
  expect(region().hasAttribute('hidden')).toBe(false); expect(document.activeElement).toBe(button('Reject all'));
  open(`<hw-cookie-preferences title="Cookie settings" [categories]="categories" requiredLabel="Always on" confirmLabel="Save my choice" rejectLabel="Reject all" />`); expect([...region().querySelectorAll('button')].map(item => item.textContent)).toEqual(['Save my choice', 'Reject all']);
});

it('[PREFERENCES-05] what the application receives is its own list, and a press right after a change reports the new choice', () => {
  const held = ['statistics'], lists: string[][] = [], { update } = open(`<hw-cookie-preferences ${labels} [selected]="selected" (saved)="keep($event)" />`, { selected: held, keep: (list: string[]) => { list.push('mine'); lists.push(list); } });
  switches()[2]!.click(); button('Save my choice').click(); update(); expect(lists[0]).toEqual(['necessary', 'statistics', 'comfort', 'mine']); expect(held).toEqual(['statistics']);
  button('Save my choice').click(); expect(lists[1]).toEqual(['necessary', 'statistics', 'comfort', 'mine']);
});

it('[PREFERENCES-06] with successMessage it replaces the settings and takes the focus; Hide closes them, Undo brings the switches back as they were', () => {
  const { seen, press } = open(`<hw-cookie-preferences ${labels} ${answer} [selected]="selected" ${events} (undone)="log('undo')" />`, { selected: ['statistics'] });
  press('Reject all'); const message = region().querySelector<HTMLElement>('.hw-cookie-consent-message')!;
  expect(message.textContent).toBe('Your choice is saved.'); expect(document.activeElement).toBe(message); expect(region().querySelector('ul')).toBeNull(); expect(region().querySelector('h2')!.hidden).toBe(true);
  expect([...region().querySelectorAll('button')].map(item => item.textContent)).toEqual(['Undo', 'Hide']);
  press('Undo'); expect(on()).toEqual([true, true, false]); expect(document.activeElement).toBe(region().querySelector('h2'));
  expect(seen.splice(0)).toEqual([['change', 'necessary'], ['necessary'], ['change', 'necessary', 'statistics'], 'undo']);
  press('Save my choice'); press('Hide'); expect(region().hasAttribute('hidden')).toBe(true); expect(seen).toEqual([['necessary', 'statistics'], false]);
});

it('[PREFERENCES-07] while the choice is being saved no switch and no button changes anything; an error stands above the buttons and they work again', async () => {
  const { seen, press, flip, update } = open(`<hw-cookie-preferences ${labels} ${answer} [status]="status" loadingMessage="Saving your choice" errorMessage="Your choice was not saved." ${events} />`, { status: 'idle' });
  await flip(1); press('Save my choice'); seen.length = 0; update({ status: 'loading' });
  expect([...region().querySelectorAll('button')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled])).toEqual([['true', 'true', false], [null, 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Save my choice'));
  expect(switches().map(input => [input.readOnly, input.disabled])).toEqual([[true, false], [true, false], [true, false]]); await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  await flip(1); await flip(2); press('Accept all'); expect(on()).toEqual([true, true, false]); expect(seen).toEqual([]);
  update({ status: 'error' }); const alert = region().querySelector('p.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(alert.textContent).toBe('Your choice was not saved.'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
  await flip(2); press('Save my choice'); expect(seen.at(-1)).toEqual(['necessary', 'statistics', 'comfort']);
  update({ status: 'success' }); expect(region().querySelector('.hw-cookie-consent-message')!.textContent).toBe('Your choice is saved.');
});

it('[PREFERENCES-08] details of a kind stand in a collapsible part below it, opened by a text of the application; a kind without text has none', () => {
  const { update } = open(`<ng-template #details let-category let-index="index"><p>{{ index }}: {{ category.id }}</p></ng-template><hw-cookie-preferences ${labels} [detailsTemplate]="details" [getDetailsLabel]="label" />`, { label: 'Cookies: {label}' as string | ((category: HwCookieCategory) => string) });
  const parts = () => [...region().querySelectorAll('li')].map(entry => entry.querySelector('details')).map(part => part && [part.className, part.open, part.querySelector('summary')!.textContent, part.querySelector('p')!.textContent]);
  expect(parts()).toEqual([['hw-collapsible', false, 'Cookies: Necessary', '0: necessary'], ['hw-collapsible', false, 'Cookies: Statistics', '1: statistics'], ['hw-collapsible', false, 'Cookies: Comfort', '2: comfort']]);
  update({ label: category => category.required ? '' : `About ${category.label}` }); expect(parts()).toEqual([null, ['hw-collapsible', false, 'About Statistics', '1: statistics'], ['hw-collapsible', false, 'About Comfort', '2: comfort']]);
});

it('[PREFERENCES-09] inside a dialog that has the title an aria-labelledby names the region, and no heading is needed', () => {
  open(`<h2 id="dialog-title">Settings of the dialog</h2><hw-cookie-preferences [categories]="categories" requiredLabel="Always on" ${buttons} aria-labelledby="dialog-title" />`);
  expect(region().getAttribute('aria-labelledby')).toBe('dialog-title'); expect(region().querySelector('h2')).toBeNull();
  open(`<hw-cookie-preferences ${labels} aria-label="Cookies" [headingLevel]="3" />`); expect(region().getAttribute('aria-label')).toBe('Cookies'); expect(region().hasAttribute('aria-labelledby')).toBe(false); expect(region().querySelector('h3')!.textContent).toBe('Cookie settings');
});

it('[PREFERENCES-10] a missing text renders nothing and is reported once', () => {
  const warnings = missingTextWarnings(), names = () => warnings.splice(0).map(warning => /^Hawiyah: hw-cookie-preferences requires "(\w+)"/.exec(warning)![1]).sort();
  open(`<ng-template #details>x</ng-template><hw-cookie-preferences [categories]="categories" confirmLabel="" rejectLabel="" policyHref="/cookies" [detailsTemplate]="details" />`).update();
  expect(names()).toEqual(['confirmLabel', 'getDetailsLabel', 'policyLabel', 'rejectLabel', 'requiredLabel', 'title']);
  expect(region().querySelector('h1, h2, h3, h4, h5, h6, .hw-cookie-preferences-required, details')).toBeNull();
});

it('[PREFERENCES-11] Arabic, from right to left: the texts and their order in the page are those of the application', () => {
  open(`<hw-cookie-preferences title="إعدادات ملفات تعريف الارتباط" [categories]="kinds" requiredLabel="مفعّلة دائمًا" confirmLabel="حفظ اختياري" rejectLabel="رفض الكل" acceptLabel="قبول الكل" dir="rtl" lang="ar" />`, { kinds: [{ id: 'a', label: 'الضرورية', required: true }, { id: 'b', label: 'الإحصاءات' }] });
  expect(region().dir).toBe('rtl'); expect(region().textContent).toBe('إعدادات ملفات تعريف الارتباطالضروريةمفعّلة دائمًاالإحصاءاتحفظ اختياريرفض الكلقبول الكل');
});

it('[PREFERENCES-13] an application may close and open the settings', () => {
  const { press } = open(`<button #link (click)="shown = true">Cookie settings of the footer</button><hw-cookie-preferences ${labels} ${answer} [(open)]="shown" [finalFocus]="link" />`, { shown: false }); expect(region().hasAttribute('hidden')).toBe(true);
  press('Cookie settings of the footer'); expect(region().hasAttribute('hidden')).toBe(false); press('Reject all'); press('Hide'); expect(region().hasAttribute('hidden')).toBe(true); expect(document.activeElement).toBe(button('Cookie settings of the footer'));
  press('Cookie settings of the footer'); expect(region().querySelector('.hw-cookie-consent-message')).toBeNull(); expect(region().querySelector('ul')).not.toBeNull();
});
