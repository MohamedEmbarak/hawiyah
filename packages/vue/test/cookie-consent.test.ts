// What CookieConsent does after the choice: saving, the message, the way back and the focus. The question itself is tested in
// cookie-consent-parity.test.ts. The cases have the same ids in the four adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref, shallowReactive, type App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { CookieConsent, HawiyahProvider } from '../src/index.js';

let app: App | undefined; let host: HTMLElement; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); warn.mockRestore(); });
const missing = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: CookieConsent requires "(\w+)"/.exec(String(call[0]))?.[1]).filter(Boolean);
function mount(render: () => unknown) {
  app?.unmount(); host = document.createElement('div'); document.body.replaceChildren(host);
  app = createApp(defineComponent(() => render as () => ReturnType<typeof h>)); app.mount(host);
}
const region = () => host.querySelector<HTMLElement>('.hw-cookie-consent')!;
const button = (text: string) => [...host.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const press = async (text: string) => { button(text).focus(); button(text).click(); await nextTick(); };
/** The parts of the region that a reader finds, in order. */
const shown = () => [...region().children].filter(part => !(part as HTMLElement).hidden).map(part => part.matches('.hw-button-group') ? [...part.children].map(item => item.textContent) : part.textContent);
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;

const texts = { title: 'Cookies on this service', description: 'We use optional cookies.', acceptLabel: 'Accept all', rejectLabel: 'Reject all' };
const answer = { successMessage: 'You rejected the optional cookies.', hideLabel: 'Hide', undoLabel: 'Undo' };
const question = [texts.title, texts.description, ['Accept all', 'Reject all']];
type State = Record<string, unknown>;

it('[CONSENT-18] accept and reject have one look, which choiceVariant sets for both; the way to the preferences is quieter', () => {
  const looks = () => [...region().querySelectorAll('button')].map(item => item.dataset.variant);
  for (const [choiceVariant, look, quieter] of [[undefined, 'primary', 'secondary'], ['primary', 'primary', 'secondary'], ['secondary', 'secondary', 'ghost']] as const) {
    mount(() => h(CookieConsent, { ...texts, choiceVariant, preferencesLabel: 'Choose in detail', onPreferences: () => {} }));
    expect(looks(), choiceVariant).toEqual([look, look, quieter]);
  }
});

it('[CONSENT-07] with successMessage the region stays open after the choice: the message replaces the question and takes the focus, with Undo and Hide in one group', async () => {
  const events: string[] = [];
  mount(() => h(CookieConsent, { ...texts, ...answer, onConsent: choice => events.push(choice), 'onUpdate:open': open => events.push(`open:${open}`), onUndo: () => events.push('undo') }, () => h('p', 'More about cookies')));
  const title = host.querySelector('h2')!;
  await press('Reject all');
  expect(events).toEqual(['rejected']); expect(region().hidden).toBe(false);
  expect(shown()).toEqual([answer.successMessage, ['Undo', 'Hide']]);
  const message = host.querySelector<HTMLElement>('p.hw-cookie-consent-message')!;
  expect(message.getAttribute('tabindex')).toBe('-1'); expect(document.activeElement).toBe(message);
  expect(message.nextElementSibling!.className).toBe('hw-button-group'); expect([...message.nextElementSibling!.children].map(item => (item as HTMLElement).dataset.variant)).toEqual(['secondary', 'secondary']);
  // The title is hidden and still names the region.
  expect(host.querySelector('h2')).toBe(title); expect(title.hidden).toBe(true); expect(region().getAttribute('aria-labelledby')).toBe(title.id);
});

it('[CONSENT-08] Hide closes the region, reports open false once and gives the focus to finalFocus; a focus elsewhere stays', async () => {
  const changes: boolean[] = [];
  const page = (named: boolean) => mount(() => [h('button', 'Menu'), h('input'), h(CookieConsent, { ...texts, ...answer, ...(named && { finalFocus: () => button('Menu') }), 'onUpdate:open': (open: boolean) => changes.push(open) })]);
  page(true); await press('Accept all'); expect(button('Undo')).toBeUndefined();
  await press('Hide'); expect(region().hidden).toBe(true); expect(changes).toEqual([false]); expect(document.activeElement).toBe(button('Menu'));
  page(false); await press('Accept all'); await press('Hide'); expect(region().hidden).toBe(true); expect(document.activeElement).not.toBe(button('Menu'));
  // The application closes it while the reader is somewhere else.
  const open = ref(true); mount(() => [h('button', 'Menu'), h('input'), h(CookieConsent, { ...texts, open: open.value, finalFocus: button('Menu') })]);
  host.querySelector('input')!.focus(); open.value = false; await nextTick(); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(host.querySelector('input'));
});

it('[CONSENT-08] without a message the choice closes the region at once, also when the application takes it off the page, and finalFocus receives the focus', async () => {
  const asked = ref(true); mount(() => [h('button', 'Menu'), asked.value && h(CookieConsent, { ...texts, finalFocus: () => button('Menu'), onConsent: () => { asked.value = false; } })]);
  await press('Accept all'); expect(region()).toBeNull(); expect(document.activeElement).toBe(button('Menu'));
  mount(() => [h('button', 'Menu'), h(CookieConsent, { ...texts, finalFocus: () => button('Menu') })]); await press('Reject all'); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(button('Menu'));
});

it('[CONSENT-17] the settings that the question opened close together with it: the focus, which is lost with them, goes to finalFocus', async () => {
  const open = ref(true); mount(() => [h('button', 'Menu'), h(CookieConsent, { ...texts, open: open.value, onPreferences: () => {}, preferencesLabel: 'Settings', finalFocus: () => button('Menu') })]);
  open.value = false; await nextTick(); expect(document.activeElement).toBe(document.body);
  open.value = true; await nextTick(); await press('Settings'); open.value = false; await nextTick(); expect(document.activeElement).toBe(button('Menu'));
});

it('[CONSENT-09] Undo shows the question again with the focus on its title, as often as the reader wants; without a listener there is no such button', async () => {
  const events: string[] = [], state = shallowReactive<State>({ onUndo: () => events.push('undo') });
  mount(() => h(CookieConsent, { ...texts, ...answer, onConsent: choice => events.push(choice), ...state }));
  for (const choice of ['Accept all', 'Reject all']) {
    await press(choice); await press('Undo');
    expect(shown()).toEqual(question); expect(document.activeElement).toBe(host.querySelector('h2')); expect(region().hidden).toBe(false);
  }
  expect(events).toEqual(['accepted', 'undo', 'rejected', 'undo']);
  // The title takes the focus for this once.
  button('Accept all').focus(); expect(host.querySelector('h2')!.hasAttribute('tabindex')).toBe(false);
  // The button follows a listener that is bound or removed on its own.
  await press('Accept all'); expect(shown()).toEqual([answer.successMessage, ['Undo', 'Hide']]); delete state.onUndo; await nextTick(); expect(shown()).toEqual([answer.successMessage, ['Hide']]);
});

it('[CONSENT-10] with status the application decides: the pressed button is busy and keeps the focus, no button does anything, an error stands above the buttons and they work again', async () => {
  const consent = vi.fn(), preferences = vi.fn(), open = vi.fn(), state = shallowReactive<State>({ status: 'idle' });
  mount(() => h(CookieConsent, { ...texts, ...answer, ...state, loadingMessage: 'Saving your choice', errorMessage: 'Your choice was not saved.', onConsent: consent, 'onUpdate:open': open, onPreferences: preferences, preferencesLabel: 'Manage' }));
  await press('Reject all'); expect(consent.mock.calls).toEqual([['rejected']]); expect(shown()).toEqual([texts.title, texts.description, ['Accept all', 'Reject all', 'Manage']]);
  state.status = 'loading'; await nextTick();
  const buttons = () => [...host.querySelectorAll('button')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled]);
  expect(buttons()).toEqual([[null, 'true', false], ['true', 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Reject all'));
  await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  for (const text of ['Accept all', 'Reject all', 'Manage']) await press(text); expect(consent).toHaveBeenCalledOnce(); expect(preferences).not.toHaveBeenCalled();
  state.status = 'error'; await nextTick();
  const alert = host.querySelector('p.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(alert.textContent).toBe('Your choice was not saved.'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
  expect(buttons()).toEqual([[null, null, false], [null, null, false], [null, null, false]]);
  await press('Reject all'); await press('Manage'); expect(consent).toHaveBeenCalledTimes(2); expect(preferences).toHaveBeenCalledOnce();
  state.status = 'success'; await nextTick(); expect(shown()).toEqual([answer.successMessage, ['Hide']]); expect(document.activeElement).toBe(host.querySelector('.hw-cookie-consent-message')); expect(host.querySelector('.hw-error')).toBeNull(); expect(open).not.toHaveBeenCalled();
  state.status = 'idle'; await nextTick(); expect(document.activeElement).toBe(host.querySelector('h2'));
});

it('[CONSENT-11] status success without a message leaves nothing to read, so the region is gone', async () => {
  const state = shallowReactive<State>({ status: 'loading' }); mount(() => h(CookieConsent, { ...texts, ...state, loadingMessage: 'Saving' })); expect(region().hidden).toBe(false);
  state.status = 'success'; await nextTick(); expect(region().hidden).toBe(true); expect(missing()).toEqual([]);
});

it('[CONSENT-12] a missing text renders nothing and is reported once; hideLabel is never the common text for a password', async () => {
  mount(() => h(HawiyahProvider, { texts: { hideLabel: 'Hide password' } }, () => h(CookieConsent, { ...texts, successMessage: 'Saved', onUndo: () => undefined })));
  await press('Accept all'); expect(shown()).toEqual(['Saved', []]); expect(missing()).toEqual(['undoLabel', 'hideLabel']);
  warn.mockClear(); mount(() => h(CookieConsent, { ...texts, hideLabel: 'Hide' })); await press('Accept all'); expect(shown()).toEqual([['Hide']]); expect(missing()).toEqual(['successMessage']);
  warn.mockClear(); const state = shallowReactive<State>({ status: 'idle' }); mount(() => h(CookieConsent, { ...texts, ...state })); state.status = 'loading'; await nextTick(); state.status = 'error'; await nextTick(); expect(host.querySelector('.hw-error')).toBeNull(); expect(missing()).toEqual(['loadingMessage', 'errorMessage']);
});

it('[CONSENT-12] the message may depend on the choice: the label of the button says beforehand that there will be one', async () => {
  const choice = ref<string>(); mount(() => h(CookieConsent, { ...texts, hideLabel: 'Hide', successMessage: choice.value && `You ${choice.value} the optional cookies.`, onConsent: (value: string) => { choice.value = value; } }));
  await press('Accept all'); expect(shown()).toEqual(['You accepted the optional cookies.', ['Hide']]); expect(missing()).toEqual([]);
});

it('[CONSENT-13] a reader who has gone on while the choice was saved keeps the focus and hears the message', async () => {
  const state = shallowReactive<State>({ status: 'idle' }); mount(() => [h('input'), h(CookieConsent, { ...texts, ...answer, ...state, loadingMessage: 'Saving' })]);
  await press('Accept all'); state.status = 'loading'; await nextTick(); host.querySelector('input')!.focus();
  state.status = 'success'; await nextTick(); expect(document.activeElement).toBe(host.querySelector('input')); expect(shown()).toEqual([answer.successMessage, ['Hide']]);
  await vi.waitFor(() => expect(spoken()).toContain(answer.successMessage));
});

it('[CONSENT-14] a region that opens again asks again', async () => {
  const open = ref(true); mount(() => [h('button', { onClick: () => { open.value = true; } }, 'Cookie settings'), h(CookieConsent, { ...texts, ...answer, open: open.value, 'onUpdate:open': (next: boolean) => { open.value = next; } })]);
  await press('Accept all'); await press('Hide'); expect(region().hidden).toBe(true);
  await press('Cookie settings'); expect(region().hidden).toBe(false); expect(shown()).toEqual(question);
});

it('[CONSENT-14] an application that keeps the region open shows the question again when the message is hidden', async () => {
  const change = vi.fn(); mount(() => h(CookieConsent, { ...texts, ...answer, open: true, 'onUpdate:open': change })); await press('Accept all'); await press('Hide');
  expect(change.mock.calls).toEqual([[false]]); expect(region().hidden).toBe(false); expect(shown()).toEqual(question); expect(document.activeElement).toBe(host.querySelector('h2'));
});

it('[CONSENT-15] the server renders the question, the message and a region that stays closed as the browser does', async () => {
  const render = () => h('div', [h(CookieConsent, { ...texts, ...answer }), h(CookieConsent, { ...texts, ...answer, onUndo: () => undefined, status: 'success' }), h(CookieConsent, { ...texts, ...answer, defaultOpen: false })]);
  const html = await renderToString(createSSRApp(defineComponent(() => render)));
  host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const server = host.innerHTML, error = vi.spyOn(console, 'error').mockImplementation(() => {});
  app = createSSRApp(defineComponent(() => render)); app.mount(host); await nextTick();
  expect(host.innerHTML).toBe(server); expect([...warn.mock.calls, ...error.mock.calls].map(call => String(call[0])).filter(message => /hydration/i.test(message))).toEqual([]); error.mockRestore();
  expect([...host.querySelectorAll<HTMLElement>('section')].map(section => [section.hidden, !!section.querySelector('.hw-cookie-consent-message')])).toEqual([[false, false], [false, true], [true, false]]);
  // Nothing takes the focus when the page loads.
  expect(document.activeElement).toBe(document.body);
});

it('[CONSENT-01] the Preferences button follows a listener that is bound or removed on its own', async () => {
  const state = shallowReactive<State>({}); mount(() => h(CookieConsent, { ...texts, preferencesLabel: 'Manage', ...state }));
  expect(button('Manage')).toBeUndefined(); state.onPreferences = () => {}; await nextTick(); expect(button('Manage')).toBeDefined(); delete state.onPreferences; await nextTick(); expect(button('Manage')).toBeUndefined();
});

it('[CONSENT-20] variant top and banner are said to the stylesheet; what a fixed banner covers stands on the root element until it leaves the page', () => {
  const size = () => document.documentElement.style.getPropertyValue('--hw-cookie-consent-size'), box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 200 } as DOMRect);
  mount(() => h(CookieConsent, { ...texts, variant: 'top' })); expect(region().dataset.variant).toBe('top'); expect(size()).toBe('');
  mount(() => h(CookieConsent, { ...texts, variant: 'banner', style: { position: 'fixed', bottom: '16px' } })); expect(region().dataset.variant).toBe('banner'); expect(size()).toBe('216px');
  app!.unmount(); app = undefined; expect(document.documentElement.hasAttribute('style')).toBe(false); box.mockRestore();
});
