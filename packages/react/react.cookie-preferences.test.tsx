// CookiePreferences: the kinds of cookies with a switch each, and the three ways to save a choice. The cases have the same ids
// in the four adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { CookiePreferences, HawiyahProvider } from './src/index.js';
import type { ConsentStatus, CookieCategory, CookiePreferencesProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const missing = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: CookiePreferences requires "(\w+)"/.exec(String(call[0]))?.[1]).filter(Boolean);
const render = (node: ReactNode) => act(async () => root.render(node));
const region = () => container.querySelector<HTMLElement>('.hw-cookie-preferences')!;
const button = (text: string) => [...container.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const press = (text: string) => act(async () => { button(text).focus(); button(text).click(); });
const switches = () => [...container.querySelectorAll<HTMLInputElement>('input[role="switch"]')];
const on = () => switches().map(input => input.checked);
const flip = (index: number) => act(async () => { switches()[index]!.focus(); switches()[index]!.click(); });
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;
/** The texts of the elements that describe a control, in the order in which they are read. */
const described = (element: Element) => (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map(id => document.getElementById(id)?.textContent);

const categories: CookieCategory[] = [{ id: 'necessary', label: 'Necessary', description: 'They keep you signed in.', required: true }, { id: 'statistics', label: 'Statistics', description: 'They count visits.' }, { id: 'comfort', label: 'Comfort' }];
const texts = { title: 'Cookie settings', categories, requiredLabel: 'Always on', confirmLabel: 'Save my choice', rejectLabel: 'Reject all', acceptLabel: 'Accept all' };
const answer = { successMessage: 'Your choice is saved.', hideLabel: 'Hide', undoLabel: 'Undo' };

it('[PREFERENCES-01] a region named by its heading holds the text, the policy, one switch for each kind and the three buttons, in the order in which they are read', async () => {
  await render(<CookiePreferences {...texts} description="Choose which cookies this service may use." policyHref="/cookies" policyLabel="Cookie policy" className="mine" data-place="page"><p id="extra">More</p></CookiePreferences>);
  expect(region().localName).toBe('section'); expect(region().className).toBe('hw-cookie-preferences mine'); expect(region().dataset.place).toBe('page');
  expect([...region().children].map(part => part.localName)).toEqual(['h2', 'p', 'a', 'p', 'ul', 'div']);
  const heading = region().querySelector('h2')!; expect(heading.textContent).toBe('Cookie settings'); expect(region().getAttribute('aria-labelledby')).toBe(heading.id);
  const list = region().querySelector('ul')!; expect(list.className).toBe('hw-cookie-preferences-list'); expect(list.getAttribute('role')).toBe('list'); expect(list.children).toHaveLength(3);
  expect(switches().map(input => [input.type, input.labels![0]!.textContent, input.checked, input.disabled])).toEqual([['checkbox', 'Necessary', true, false], ['checkbox', 'Statistics', false, false], ['checkbox', 'Comfort', false, false]]);
  // The word and the description belong to the switch, so a screen reader reads them with it.
  expect(switches().map(described)).toEqual([['Always on', 'They keep you signed in.'], ['They count visits.'], []]);
  expect([...list.querySelectorAll('.hw-cookie-preferences-required')].map(word => [word.parentElement === list.firstElementChild, word.textContent])).toEqual([[true, 'Always on']]);
  const group = region().querySelector('.hw-button-group')!; expect([...group.children].map(item => [item.textContent, (item as HTMLElement).dataset.variant, item.getAttribute('type')])).toEqual([['Save my choice', 'primary', 'button'], ['Reject all', 'secondary', 'button'], ['Accept all', 'secondary', 'button']]);
  expect(missing()).toEqual([]);
});

it('[PREFERENCES-16] reject and accept have one look, which choiceVariant sets for both', async () => {
  await render(<CookiePreferences {...texts} choiceVariant="primary" />);
  expect([...region().querySelectorAll<HTMLElement>('.hw-button-group > button')].map(item => item.dataset.variant)).toEqual(['primary', 'primary', 'primary']);
});

it('[PREFERENCES-02] a required kind is on, read-only and in the tab order; no key, press or script switches it off, and every report holds it', async () => {
  const change = vi.fn(), save = vi.fn();
  for (const selected of [undefined, []] as const) {
    await render(<CookiePreferences key={String(selected)} {...texts} {...(selected && { selected })} onSelectedChange={change} onSave={save} />);
    const [necessary] = switches(); expect(necessary!.checked).toBe(true); expect(necessary!.readOnly).toBe(true); expect(necessary!.getAttribute('aria-disabled')).toBe('true'); expect(necessary!.disabled).toBe(false); expect(necessary!.tabIndex).toBe(0);
    await flip(0); expect(document.activeElement).toBe(necessary); expect(necessary!.checked).toBe(true);
    const key = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); await act(async () => { necessary!.dispatchEvent(key); }); expect(key.defaultPrevented).toBe(true);
    await act(async () => { necessary!.labels![0]!.click(); }); expect(necessary!.checked).toBe(true); expect(change).not.toHaveBeenCalled();
    await press('Save my choice'); expect(save).toHaveBeenLastCalledWith(['necessary']);
  }
  expect(switches().slice(1).map(input => [input.readOnly, input.getAttribute('aria-disabled')])).toEqual([[false, null], [false, null]]);
});

it('[PREFERENCES-03] each switch reports the kinds that are on, in their order; the application may keep the choice', async () => {
  const change = vi.fn();
  await render(<CookiePreferences {...texts} defaultSelected={['comfort']} onSelectedChange={change} />); expect(on()).toEqual([true, false, true]);
  await flip(1); expect(change).toHaveBeenLastCalledWith(['necessary', 'statistics', 'comfort']); await flip(2); expect(change).toHaveBeenLastCalledWith(['necessary', 'statistics']); expect(on()).toEqual([true, true, false]); expect(change).toHaveBeenCalledTimes(2);
  change.mockClear(); await render(<CookiePreferences key="kept" {...texts} selected={['statistics']} onSelectedChange={change} />); await flip(2); expect(change.mock.calls).toEqual([[['necessary', 'statistics', 'comfort']]]); expect(on()).toEqual([true, true, false]);
  await render(<CookiePreferences key="kept" {...texts} selected={['comfort', 'gone']} onSelectedChange={change} />); expect(on()).toEqual([true, false, true]); expect(change).toHaveBeenCalledOnce();
});

it('[PREFERENCES-04] confirm reports the present choice, reject only the required kinds, accept all of them; the switches follow and the settings stay', async () => {
  const events: unknown[] = [];
  await render(<CookiePreferences {...texts} onSave={selected => events.push(selected)} onSelectedChange={selected => events.push(['change', ...selected])} onOpenChange={open => events.push(open)} />);
  await flip(2); await press('Save my choice'); expect(events.splice(0)).toEqual([['change', 'necessary', 'comfort'], ['necessary', 'comfort']]);
  await press('Accept all'); expect(events.splice(0)).toEqual([['change', 'necessary', 'statistics', 'comfort'], ['necessary', 'statistics', 'comfort']]); expect(on()).toEqual([true, true, true]);
  await press('Reject all'); expect(events.splice(0)).toEqual([['change', 'necessary'], ['necessary']]); expect(on()).toEqual([true, false, false]);
  await press('Reject all'); expect(events.splice(0)).toEqual([['necessary']]);
  expect(region().hidden).toBe(false); expect(document.activeElement).toBe(button('Reject all'));
  await render(<CookiePreferences {...texts} acceptLabel={undefined} />); expect([...region().querySelectorAll('button')].map(item => item.textContent)).toEqual(['Save my choice', 'Reject all']);
});

it('[PREFERENCES-05] what the application receives is its own list, and a press right after a change reports the new choice', async () => {
  const save = vi.fn((selected: string[]) => { selected.push('mine'); }), held: string[] = ['statistics'];
  await render(<CookiePreferences {...texts} defaultSelected={held} onSave={save} onSelectedChange={selected => selected.push('mine')} />);
  await act(async () => { switches()[2]!.click(); button('Save my choice').click(); });
  expect(save.mock.calls[0]![0].slice(0, 3)).toEqual(['necessary', 'statistics', 'comfort']); expect(held).toEqual(['statistics']);
  await press('Save my choice'); expect(save.mock.calls[1]![0]).toEqual(['necessary', 'statistics', 'comfort', 'mine']); expect(on()).toEqual([true, true, true]);
});

it('[PREFERENCES-06] with successMessage it replaces the settings and takes the focus; Hide closes them, Undo brings the switches back as they were', async () => {
  const events: unknown[] = [];
  await render(<CookiePreferences {...texts} {...answer} defaultSelected={['statistics']} onSave={selected => events.push(selected)} onSelectedChange={selected => events.push(['change', ...selected])} onUndo={() => events.push('undo')} onOpenChange={open => events.push(open)} />);
  await press('Reject all'); const message = region().querySelector<HTMLElement>('.hw-cookie-consent-message')!;
  expect(message.textContent).toBe('Your choice is saved.'); expect(document.activeElement).toBe(message); expect(region().querySelector('ul')).toBeNull(); expect(region().querySelector('h2')!.hidden).toBe(true);
  expect([...region().querySelectorAll('button')].map(item => item.textContent)).toEqual(['Undo', 'Hide']);
  await press('Undo'); expect(on()).toEqual([true, true, false]); expect(document.activeElement).toBe(region().querySelector('h2'));
  expect(events.splice(0)).toEqual([['change', 'necessary'], ['necessary'], ['change', 'necessary', 'statistics'], 'undo']);
  await press('Save my choice'); await press('Hide'); expect(region().hidden).toBe(true); expect(events).toEqual([['necessary', 'statistics'], false]);
});

it('[PREFERENCES-07] while the choice is being saved no switch and no button changes anything; an error stands above the buttons and they work again', async () => {
  const save = vi.fn(), change = vi.fn(), page = (status: ConsentStatus) => <CookiePreferences {...texts} {...answer} status={status} loadingMessage="Saving your choice" errorMessage="Your choice was not saved." onSave={save} onSelectedChange={change} />;
  await render(page('idle')); await flip(1); await press('Save my choice'); change.mockClear(); save.mockClear(); await render(page('loading'));
  expect([...region().querySelectorAll('button')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled])).toEqual([['true', 'true', false], [null, 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Save my choice'));
  expect(switches().map(input => [input.readOnly, input.disabled])).toEqual([[true, false], [true, false], [true, false]]); await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  await flip(1); await flip(2); await press('Accept all'); expect(on()).toEqual([true, true, false]); expect(change).not.toHaveBeenCalled(); expect(save).not.toHaveBeenCalled();
  await render(page('error')); const alert = region().querySelector('p.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(alert.textContent).toBe('Your choice was not saved.'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
  await flip(2); await press('Save my choice'); expect(save.mock.calls).toEqual([[['necessary', 'statistics', 'comfort']]]);
  await render(page('success')); expect(region().querySelector('.hw-cookie-consent-message')!.textContent).toBe('Your choice is saved.');
});

it('[PREFERENCES-08] details of a kind stand in a collapsible part below it, opened by a text of the application; a kind without text or content has none', async () => {
  const details = (category: CookieCategory, index: number) => category.id !== 'comfort' && <p>{`${index}: ${category.id}`}</p>;
  await render(<CookiePreferences {...texts} renderDetails={details} getDetailsLabel="Cookies: {label}" />);
  const parts = () => [...region().querySelectorAll('li')].map(entry => entry.querySelector('details')).map(part => part && [part.className, part.open, part.querySelector('summary')!.textContent, part.querySelector('p')!.textContent]);
  expect(parts()).toEqual([['hw-collapsible', false, 'Cookies: Necessary', '0: necessary'], ['hw-collapsible', false, 'Cookies: Statistics', '1: statistics'], null]);
  await render(<CookiePreferences {...texts} renderDetails={details} getDetailsLabel={category => category.required ? '' : `About ${category.label}`} />); expect(parts()).toEqual([null, ['hw-collapsible', false, 'About Statistics', '1: statistics'], null]); expect(missing()).toEqual([]);
});

it('[PREFERENCES-09] inside a dialog that has the title an aria-labelledby names the region, and no heading is needed', async () => {
  await render(<><h2 id="dialog-title">Settings of the dialog</h2><CookiePreferences {...texts} title={undefined} aria-labelledby="dialog-title" /></>);
  expect(region().getAttribute('aria-labelledby')).toBe('dialog-title'); expect(region().querySelector('h2')).toBeNull(); expect(missing()).toEqual([]);
  await render(<CookiePreferences {...texts} aria-label="Cookies" headingLevel={3} />); expect(region().getAttribute('aria-label')).toBe('Cookies'); expect(region().hasAttribute('aria-labelledby')).toBe(false); expect(region().querySelector('h3')!.textContent).toBe('Cookie settings');
});

it('[PREFERENCES-10] a missing text renders nothing and is reported once', async () => {
  const Settings = CookiePreferences as unknown as (props: Record<string, unknown>) => ReactNode, plain = { categories };
  await render(<HawiyahProvider texts={{}}><Settings {...plain} policyHref="/cookies" renderDetails={() => 'x'} /></HawiyahProvider>); await render(<HawiyahProvider texts={{}}><Settings {...plain} policyHref="/cookies" renderDetails={() => 'x'} /></HawiyahProvider>);
  expect(missing()).toEqual(['title', 'requiredLabel', 'getDetailsLabel', 'policyLabel', 'confirmLabel', 'rejectLabel']);
  expect(region().querySelector('h1, h2, h3, h4, h5, h6, .hw-cookie-preferences-required, details')).toBeNull(); expect(described(switches()[0]!)).toEqual(['They keep you signed in.']);
  resetTextWarnings(); warn.mockClear(); await render(<CookiePreferences key="2" {...texts} requiredLabel={undefined} categories={categories.slice(1)} />); expect(missing()).toEqual([]);
});

it('[PREFERENCES-11] Arabic, from right to left: the texts and their order in the page are those of the application', async () => {
  const arabic: CookiePreferencesProps = { title: 'إعدادات ملفات تعريف الارتباط', categories: [{ id: 'a', label: 'الضرورية', required: true }, { id: 'b', label: 'الإحصاءات' }], requiredLabel: 'مفعّلة دائمًا', confirmLabel: 'حفظ اختياري', rejectLabel: 'رفض الكل', acceptLabel: 'قبول الكل', dir: 'rtl', lang: 'ar' };
  await render(<CookiePreferences {...arabic} />); expect(region().dir).toBe('rtl'); expect(region().textContent).toBe('إعدادات ملفات تعريف الارتباطالضروريةمفعّلة دائمًاالإحصاءاتحفظ اختياريرفض الكلقبول الكل');
});

it('[PREFERENCES-12] the server renders the settings, the message and closed settings as the browser does, and nothing takes the focus', async () => {
  const page = <><CookiePreferences {...texts} defaultSelected={['comfort']} renderDetails={category => category.id} getDetailsLabel="About {label}" /><CookiePreferences {...texts} {...answer} onUndo={() => undefined} status="success" /><CookiePreferences {...texts} defaultOpen={false} /></>;
  const html = renderToString(page); await act(async () => root.unmount());
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  container.innerHTML = html; await act(async () => { root = hydrateRoot(container, page, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
  expect([...container.querySelectorAll<HTMLElement>('section')].map(section => [section.hidden, section.querySelectorAll('input:checked').length, !!section.querySelector('.hw-cookie-consent-message')])).toEqual([[false, 2, false], [false, 0, true], [true, 1, false]]); expect(document.activeElement).toBe(document.body);
  // The browser takes over: the next press is reported.
  await flip(1); expect(on().slice(0, 3)).toEqual([true, true, true]);
});

it('[PREFERENCES-13] the ref is the region, and an application may close and open the settings', async () => {
  const ref = createRef<HTMLElement>();
  function Page() { const [open, setOpen] = useState(false); return <><button onClick={() => setOpen(true)}>Cookie settings of the footer</button><CookiePreferences {...texts} {...answer} ref={ref} open={open} onOpenChange={setOpen} finalFocus={() => button('Cookie settings of the footer')} /></>; }
  await render(<Page />); expect(ref.current).toBe(region()); expect(region().hidden).toBe(true);
  await press('Cookie settings of the footer'); expect(region().hidden).toBe(false); await press('Reject all'); await press('Hide'); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(button('Cookie settings of the footer'));
  await press('Cookie settings of the footer'); expect(region().querySelector('.hw-cookie-consent-message')).toBeNull(); expect(region().querySelector('ul')).not.toBeNull();
});
