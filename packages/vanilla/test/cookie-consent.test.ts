// What createCookieConsent does after the choice: saving, the message, the way back and the focus. The question itself is tested
// in feedback-content-parity.test.ts. The cases have the same ids in the four adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createCookieConsent } from '../src/cookie-consent.js';
import type { CookieConsentOptions } from '../src/cookie-consent.js';
import { enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); warn.mockRestore(); });
const missing = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: CookieConsent requires "(\w+)"/.exec(String(call[0]))?.[1]).filter(Boolean);

const undo = '<button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-consent-undo>Undo</button>';
const markup = ({ message = 'You rejected the optional cookies.', attributes = '', ways = undo } = {}) => `<button>Menu</button><input><section class="hw-cookie-consent" data-hw="cookie-consent" aria-labelledby="consent-title" ${attributes}><h2 id="consent-title">Cookies on this service</h2><p>We use optional cookies.</p><p class="hw-error" hidden>Your choice was not saved.</p><div class="hw-button-group"><button type="button" class="hw-button" data-variant="primary" data-size="md" data-hw-consent="accepted">Accept all</button><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-consent="rejected">Reject all</button></div><p class="hw-cookie-consent-message" tabindex="-1" hidden>${message}</p><div class="hw-button-group" hidden>${ways}<button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-consent-hide>Hide</button></div></section>`;
function mount(options: CookieConsentOptions = {}, html = markup()) {
  document.body.innerHTML = html; const root = region(), details: unknown[] = [];
  root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  return { root, details, controller: createCookieConsent(root, options) };
}
const region = () => document.querySelector<HTMLElement>('.hw-cookie-consent')!;
const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const press = (text: string) => { button(text).focus(); button(text).click(); };
/** The parts of the region that a reader finds, in order. */
const shown = () => [...region().children].filter(part => !(part as HTMLElement).hidden).map(part => part.matches('.hw-button-group') ? [...part.children].map(item => item.textContent) : part.textContent);
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;
const question = ['Cookies on this service', 'We use optional cookies.', ['Accept all', 'Reject all']], answered = ['You rejected the optional cookies.', ['Undo', 'Hide']];

it('[CONSENT-07] with an authored message the region stays open after the choice: the message replaces the question and takes the focus, with Undo and Hide in one group', () => {
  const { root, details, controller } = mount(); expect(shown()).toEqual(question);
  press('Reject all'); expect(details).toEqual([{ consent: 'rejected' }]); expect(root.hidden).toBe(false); expect(shown()).toEqual(answered); expect(controller.status).toBe('success');
  expect(document.activeElement).toBe(root.querySelector('.hw-cookie-consent-message'));
  // The title is hidden and still names the region.
  expect(root.querySelector('h2')!.hidden).toBe(true); expect(root.getAttribute('aria-labelledby')).toBe('consent-title'); controller.destroy();
});

it('[CONSENT-08] Hide closes the region, reports open false once and gives the focus to finalFocus or to data-hw-final-focus; a focus elsewhere stays', () => {
  const changes: boolean[] = [];
  let mounted = mount({ finalFocus: () => button('Menu'), onOpenChange: open => changes.push(open) }); press('Accept all'); press('Hide');
  expect(mounted.root.hidden).toBe(true); expect(changes).toEqual([false]); expect(mounted.details).toEqual([{ consent: 'accepted' }, { open: false }]); expect(document.activeElement).toBe(button('Menu')); mounted.controller.destroy();
  mounted = mount({}, markup({ attributes: 'data-hw-final-focus="input"' })); press('Accept all'); press('Hide'); expect(document.activeElement).toBe(document.querySelector('input')); mounted.controller.destroy();
  // The application closes it while the reader is somewhere else.
  mounted = mount({ finalFocus: () => button('Menu') }); document.querySelector('input')!.focus(); mounted.controller.setOpen(false); expect(mounted.root.hidden).toBe(true); expect(document.activeElement).toBe(document.querySelector('input')); mounted.controller.destroy();
});

it('[CONSENT-08] without a message the choice closes the region at once and finalFocus receives the focus', () => {
  document.body.innerHTML = '<button>Menu</button><section class="hw-cookie-consent" data-hw="cookie-consent" aria-label="Cookies"><button data-hw-consent="accepted">Accept all</button><button data-hw-consent="rejected">Reject all</button></section>';
  const controller = createCookieConsent(region(), { finalFocus: button('Menu') }); press('Reject all'); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(button('Menu')); controller.destroy();
});

it('[CONSENT-09] Undo shows the question again with the focus on its title, as often as the reader wants', () => {
  const events: string[] = [], { root, details, controller } = mount({ onConsent: choice => events.push(choice), onUndo: () => events.push('undo') });
  for (const choice of ['Accept all', 'Reject all']) {
    press(choice); press('Undo'); expect(shown()).toEqual(question); expect(document.activeElement).toBe(root.querySelector('h2')); expect(root.hidden).toBe(false);
  }
  expect(events).toEqual(['accepted', 'undo', 'rejected', 'undo']); expect(details).toEqual([{ consent: 'accepted' }, { undo: true }, { consent: 'rejected' }, { undo: true }]);
  // The title takes the focus for this once.
  button('Accept all').focus(); expect(root.querySelector('h2')!.hasAttribute('tabindex')).toBe(false); controller.destroy();
});

it('[CONSENT-10] with status the application decides: the pressed button is busy and keeps the focus, no button does anything, an error stands above the buttons and they work again', async () => {
  const consent = vi.fn(), { root, controller } = mount({ status: 'idle', loadingMessage: 'Saving your choice', onConsent: consent });
  press('Reject all'); expect(consent.mock.calls).toEqual([['rejected']]); expect(shown()).toEqual(question);
  controller.setStatus('loading');
  const state = () => [...root.querySelectorAll<HTMLButtonElement>('[data-hw-consent]')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled]);
  expect(state()).toEqual([[null, 'true', false], ['true', 'true', false]]); expect(document.activeElement).toBe(button('Reject all'));
  await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  press('Accept all'); press('Reject all'); controller.choose('accepted'); expect(consent).toHaveBeenCalledOnce();
  controller.setStatus('error'); const alert = root.querySelector<HTMLElement>('.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(shown()).toEqual([question[0], question[1], 'Your choice was not saved.', question[2]]);
  expect(state()).toEqual([[null, null, false], [null, null, false]]); controller.setStatus('error', 'The server did not answer.'); expect(alert.textContent).toBe('The server did not answer.');
  press('Reject all'); expect(consent).toHaveBeenCalledTimes(2);
  controller.setStatus('success', 'You rejected all of them.'); expect(shown()).toEqual(['You rejected all of them.', ['Undo', 'Hide']]); expect(document.activeElement).toBe(root.querySelector('.hw-cookie-consent-message'));
  controller.setStatus('idle'); expect(document.activeElement).toBe(root.querySelector('h2')); controller.destroy();
});

it('[CONSENT-10] a status that the application sets while the choice is reported stays', () => {
  document.body.innerHTML = markup(); const controller = createCookieConsent(region(), { loadingMessage: 'Saving', onConsent: () => controller.setStatus('loading') });
  press('Accept all'); expect(controller.status).toBe('loading'); expect(shown()).toEqual(question); expect(button('Accept all').getAttribute('aria-busy')).toBe('true'); controller.destroy();
});

it('[CONSENT-11] status success without a message leaves nothing to read, so the region closes', () => {
  document.body.innerHTML = '<section class="hw-cookie-consent" aria-label="Cookies"><button data-hw-consent="accepted">Accept all</button></section>'; const open = vi.fn();
  const controller = createCookieConsent(region(), { status: 'idle', onOpenChange: open }); press('Accept all'); expect(region().hidden).toBe(false); controller.setStatus('success'); expect(region().hidden).toBe(true); expect(open.mock.calls).toEqual([[false]]); expect(missing()).toEqual([]); controller.destroy();
});

it('[CONSENT-12] a missing text renders nothing and is reported once', () => {
  document.body.innerHTML = markup({ message: '' }).replace('Your choice was not saved.', ''); const controller = createCookieConsent(region());
  press('Accept all'); expect(shown()).toEqual(['', ['Undo', 'Hide']]); expect(missing()).toEqual(['successMessage']);
  controller.setStatus('loading'); controller.setStatus('error'); expect(region().querySelector('.hw-error')!.textContent).toBe(''); expect(missing()).toEqual(['successMessage', 'loadingMessage', 'errorMessage']); controller.destroy();
});

it('[CONSENT-12] the message may depend on the choice, and may stand in data-hw-success-message', () => {
  document.body.innerHTML = markup({ message: '' }); let controller = createCookieConsent(region(), { onConsent: choice => controller.setStatus('success', `You ${choice} the optional cookies.`) });
  press('Accept all'); expect(shown()).toEqual(['You accepted the optional cookies.', ['Undo', 'Hide']]); controller.destroy();
  document.body.innerHTML = markup({ message: '', attributes: 'data-hw-success-message="Saved."' }); controller = createCookieConsent(region()); press('Accept all'); expect(shown()).toEqual(['Saved.', ['Undo', 'Hide']]); expect(missing()).toEqual([]); controller.destroy();
});

it('[CONSENT-13] a reader who has gone on while the choice was saved keeps the focus and hears the message', async () => {
  const { controller } = mount({ status: 'idle', loadingMessage: 'Saving' }); press('Accept all'); controller.setStatus('loading'); document.querySelector('input')!.focus();
  controller.setStatus('success'); expect(document.activeElement).toBe(document.querySelector('input')); expect(shown()).toEqual(answered);
  await vi.waitFor(() => expect(spoken()).toContain('You rejected the optional cookies.')); controller.destroy();
});

it('[CONSENT-14] a region that opens again asks again', () => {
  const { root, controller } = mount(); press('Accept all'); press('Hide'); expect(root.hidden).toBe(true); controller.setOpen(true); expect(root.hidden).toBe(false); expect(shown()).toEqual(question); controller.destroy();
});

it('[CONSENT-15] a page that the server sent with the message shows it, and destroy gives the markup back', () => {
  document.body.innerHTML = markup(); const before = document.body.innerHTML, release = enhance(document.body); press('Accept all'); expect(shown()).toEqual(answered); release(); expect(document.body.innerHTML).toBe(before);
  document.body.innerHTML = markup().replaceAll(' hidden', '').replace('<p class="hw-error">Your choice was not saved.</p>', ''); const controller = createCookieConsent(region());
  expect(controller.status).toBe('success'); expect(shown()).toEqual(answered); expect(document.activeElement).toBe(document.body); press('Undo'); expect(shown()).toEqual(question); controller.destroy();
});

it('[CONSENT-20] what a fixed banner covers stands on the root element until destroy; a region in the flow writes nothing', () => {
  const size = () => document.documentElement.style.getPropertyValue('--hw-cookie-consent-size'), box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 200 } as DOMRect);
  mount({}, markup({ attributes: 'data-variant="top"' })).controller.destroy(); expect(size()).toBe('');
  const { controller } = mount({}, markup({ attributes: 'data-variant="banner" style="position: fixed; bottom: 16px"' })); expect(size()).toBe('216px');
  controller.destroy(); expect(document.documentElement.hasAttribute('style')).toBe(false); box.mockRestore();
});
