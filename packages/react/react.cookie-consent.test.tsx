// What CookieConsent does after the choice: saving, the message, the way back and the focus. The question itself is tested in
// react.feedback-content.test.tsx. The cases have the same ids in the four adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createRef, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { CookieConsent, HawiyahProvider } from './src/index.js';
import type { ConsentStatus, CookieConsentProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const missing = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: CookieConsent requires "(\w+)"/.exec(String(call[0]))?.[1]).filter(Boolean);
const render = (node: ReactNode) => act(async () => root.render(node));
const region = () => container.querySelector<HTMLElement>('.hw-cookie-consent')!;
const button = (text: string) => [...container.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const press = (text: string) => act(async () => { button(text).focus(); button(text).click(); });
/** The parts of the region that a reader finds, in order. */
const shown = () => [...region().children].filter(part => !(part as HTMLElement).hidden).map(part => part.matches('.hw-button-group') ? [...part.children].map(item => item.textContent) : part.textContent);
const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;

const texts = { title: 'Cookies on this service', description: 'We use optional cookies.', acceptLabel: 'Accept all', rejectLabel: 'Reject all' };
const answer = { successMessage: 'You rejected the optional cookies.', hideLabel: 'Hide', undoLabel: 'Undo' };
const question = [texts.title, texts.description, ['Accept all', 'Reject all']];

it('[CONSENT-18] accept and reject have one look, which choiceVariant sets for both; the way to the preferences is quieter', async () => {
  const looks = () => [...region().querySelectorAll('button')].map(item => item.dataset.variant);
  for (const [choiceVariant, look, quieter] of [[undefined, 'primary', 'secondary'], ['primary', 'primary', 'secondary'], ['secondary', 'secondary', 'ghost']] as const) {
    await render(<CookieConsent {...texts} {...(choiceVariant && { choiceVariant })} preferencesLabel="Choose in detail" onPreferences={() => undefined} />);
    expect(looks(), choiceVariant).toEqual([look, look, quieter]);
  }
});

it('[CONSENT-07] with successMessage the region stays open after the choice: the message replaces the question and takes the focus, with Undo and Hide in one group', async () => {
  const events: string[] = [];
  await render(<CookieConsent {...texts} {...answer} onConsent={choice => events.push(choice)} onOpenChange={open => events.push(`open:${open}`)} onUndo={() => events.push('undo')}><p>More about cookies</p></CookieConsent>);
  const title = container.querySelector('h2')!;
  await press('Reject all');
  expect(events).toEqual(['rejected']); expect(region().hidden).toBe(false);
  expect(shown()).toEqual([answer.successMessage, ['Undo', 'Hide']]);
  const message = container.querySelector<HTMLElement>('p.hw-cookie-consent-message')!;
  expect(message.getAttribute('tabindex')).toBe('-1'); expect(document.activeElement).toBe(message);
  expect(message.nextElementSibling!.className).toBe('hw-button-group'); expect([...message.nextElementSibling!.children].map(item => (item as HTMLElement).dataset.variant)).toEqual(['secondary', 'secondary']);
  // The title is hidden and still names the region.
  expect(container.querySelector('h2')).toBe(title); expect(title.hidden).toBe(true); expect(region().getAttribute('aria-labelledby')).toBe(title.id);
});

it('[CONSENT-08] Hide closes the region, reports open false once and gives the focus to finalFocus; a focus elsewhere stays', async () => {
  const changes: boolean[] = [], target = createRef<HTMLButtonElement>();
  const page = (finalFocus?: CookieConsentProps['finalFocus']) => <><button ref={target}>Menu</button><input /><CookieConsent key={String(!!finalFocus)} {...texts} {...answer} finalFocus={finalFocus} onOpenChange={open => changes.push(open)} /></>;
  await render(page(target)); await press('Accept all'); expect(button('Undo')).toBeUndefined();
  await press('Hide'); expect(region().hidden).toBe(true); expect(changes).toEqual([false]); expect(document.activeElement).toBe(target.current);
  await render(page()); await press('Accept all'); await press('Hide'); expect(region().hidden).toBe(true); expect(document.activeElement).not.toBe(target.current);
  // The application closes it while the reader is somewhere else.
  const other = (open: boolean) => <><button>Menu</button><input /><CookieConsent {...texts} open={open} finalFocus={() => button('Menu')} /></>;
  await render(other(true)); container.querySelector('input')!.focus(); await render(other(false)); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(container.querySelector('input'));
});

it('[CONSENT-08] without a message the choice closes the region at once, also when the application takes it off the page, and finalFocus receives the focus', async () => {
  function Page() { const [asked, setAsked] = useState(true); return <><button>Menu</button>{asked && <CookieConsent {...texts} finalFocus={() => button('Menu')} onConsent={() => setAsked(false)} />}</>; }
  await render(<StrictMode><Page /></StrictMode>); await press('Accept all'); expect(region()).toBeNull(); expect(document.activeElement).toBe(button('Menu'));
  await render(<><button>Menu</button><CookieConsent {...texts} finalFocus={() => button('Menu')} /></>); await press('Reject all'); expect(region().hidden).toBe(true); expect(document.activeElement).toBe(button('Menu'));
});

it('[CONSENT-17] the settings that the question opened close together with it: the focus, which is lost with them, goes to finalFocus', async () => {
  const page = (open: boolean) => <><button>Menu</button><CookieConsent {...texts} open={open} onPreferences={() => {}} preferencesLabel="Settings" finalFocus={() => button('Menu')} /></>;
  await render(page(true)); await render(page(false)); expect(document.activeElement).toBe(document.body);
  await render(page(true)); await press('Settings'); await render(page(false)); expect(document.activeElement).toBe(button('Menu'));
});

it('[CONSENT-09] Undo shows the question again with the focus on its title, as often as the reader wants; without a handler there is no such button', async () => {
  const events: string[] = [];
  await render(<CookieConsent {...texts} {...answer} onConsent={choice => events.push(choice)} onUndo={() => events.push('undo')} />);
  for (const choice of ['Accept all', 'Reject all']) {
    await press(choice); await press('Undo');
    expect(shown()).toEqual(question); expect(document.activeElement).toBe(container.querySelector('h2')); expect(region().hidden).toBe(false);
  }
  expect(events).toEqual(['accepted', 'undo', 'rejected', 'undo']);
  // The title takes the focus for this once.
  await act(async () => button('Accept all').focus()); expect(container.querySelector('h2')!.hasAttribute('tabindex')).toBe(false);
  await render(<CookieConsent {...texts} successMessage={answer.successMessage} hideLabel="Hide" undoLabel="Undo" />); await press('Accept all'); expect(shown()).toEqual([answer.successMessage, ['Hide']]);
});

it('[CONSENT-10] with status the application decides: the pressed button is busy and keeps the focus, no button does anything, an error stands above the buttons and they work again', async () => {
  const consent = vi.fn(), preferences = vi.fn(), open = vi.fn();
  const page = (status: ConsentStatus) => <CookieConsent {...texts} {...answer} status={status} loadingMessage="Saving your choice" errorMessage="Your choice was not saved." onConsent={consent} onOpenChange={open} onPreferences={preferences} preferencesLabel="Manage" />;
  await render(page('idle')); await press('Reject all'); expect(consent.mock.calls).toEqual([['rejected']]); expect(shown()).toEqual([texts.title, texts.description, ['Accept all', 'Reject all', 'Manage']]);
  await render(page('loading'));
  const state = () => [...container.querySelectorAll('button')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled]);
  expect(state()).toEqual([[null, 'true', false], ['true', 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Reject all'));
  await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
  for (const text of ['Accept all', 'Reject all', 'Manage']) await press(text); expect(consent).toHaveBeenCalledOnce(); expect(preferences).not.toHaveBeenCalled();
  await render(page('error'));
  const alert = container.querySelector('p.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(alert.textContent).toBe('Your choice was not saved.'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
  expect(state()).toEqual([[null, null, false], [null, null, false], [null, null, false]]);
  await press('Reject all'); await press('Manage'); expect(consent).toHaveBeenCalledTimes(2); expect(preferences).toHaveBeenCalledOnce();
  await render(page('success')); expect(shown()).toEqual([answer.successMessage, ['Hide']]); expect(document.activeElement).toBe(container.querySelector('.hw-cookie-consent-message')); expect(container.querySelector('.hw-error')).toBeNull(); expect(open).not.toHaveBeenCalled();
  await render(page('idle')); expect(document.activeElement).toBe(container.querySelector('h2'));
});

it('[CONSENT-11] status success without a message leaves nothing to read, so the region is gone', async () => {
  await render(<CookieConsent {...texts} status="loading" loadingMessage="Saving" />); expect(region().hidden).toBe(false);
  await render(<CookieConsent {...texts} status="success" />); expect(region().hidden).toBe(true); expect(missing()).toEqual([]);
});

it('[CONSENT-12] a missing text renders nothing and is reported once; hideLabel is never the common text for a password', async () => {
  const Consent = CookieConsent as unknown as (props: Record<string, unknown>) => ReactNode;
  await render(<HawiyahProvider texts={{ hideLabel: 'Hide password' }}><Consent {...texts} successMessage="Saved" onUndo={() => undefined} /></HawiyahProvider>);
  await press('Accept all'); expect(shown()).toEqual(['Saved', []]); expect(missing()).toEqual(['undoLabel', 'hideLabel']);
  warn.mockClear(); await render(<Consent key="2" {...texts} hideLabel="Hide" />); await press('Accept all'); expect(shown()).toEqual([['Hide']]); expect(missing()).toEqual(['successMessage']);
  warn.mockClear(); await render(<Consent key="3" {...texts} status="loading" />); await render(<Consent key="3" {...texts} status="error" />); expect(container.querySelector('.hw-error')).toBeNull(); expect(missing()).toEqual(['loadingMessage', 'errorMessage']);
});

it('[CONSENT-12] the message may depend on the choice: the label of the button says beforehand that there will be one', async () => {
  function Page() { const [choice, setChoice] = useState<string>(); return <CookieConsent {...texts} hideLabel="Hide" successMessage={choice && `You ${choice} the optional cookies.`} onConsent={setChoice} />; }
  await render(<Page />); await press('Accept all'); expect(shown()).toEqual(['You accepted the optional cookies.', ['Hide']]); expect(missing()).toEqual([]);
});

it('[CONSENT-13] a reader who has gone on while the choice was saved keeps the focus and hears the message', async () => {
  const page = (status: ConsentStatus) => <><input /><CookieConsent {...texts} {...answer} status={status} loadingMessage="Saving" /></>;
  await render(page('idle')); await press('Accept all'); await render(page('loading')); await act(async () => container.querySelector('input')!.focus());
  await render(page('success')); expect(document.activeElement).toBe(container.querySelector('input')); expect(shown()).toEqual([answer.successMessage, ['Hide']]);
  await vi.waitFor(() => expect(spoken()).toContain(answer.successMessage));
});

it('[CONSENT-14] a region that opens again asks again', async () => {
  function Page() { const [open, setOpen] = useState(true); return <><button onClick={() => setOpen(true)}>Cookie settings</button><CookieConsent {...texts} {...answer} open={open} onOpenChange={setOpen} /></>; }
  await render(<Page />); await press('Accept all'); await press('Hide'); expect(region().hidden).toBe(true);
  await press('Cookie settings'); expect(region().hidden).toBe(false); expect(shown()).toEqual(question);
});

it('[CONSENT-14] an application that keeps the region open shows the question again when the message is hidden', async () => {
  const change = vi.fn(); await render(<CookieConsent {...texts} {...answer} open onOpenChange={change} />); await press('Accept all'); await press('Hide');
  expect(change.mock.calls).toEqual([[false]]); expect(region().hidden).toBe(false); expect(shown()).toEqual(question); expect(document.activeElement).toBe(container.querySelector('h2'));
});

it('[CONSENT-15] the server renders the question, the message and a region that stays closed as the browser does', async () => {
  const page = <><CookieConsent {...texts} {...answer} /><CookieConsent {...texts} {...answer} onUndo={() => undefined} status="success" /><CookieConsent {...texts} {...answer} defaultOpen={false} /></>;
  const html = renderToString(page); await act(async () => root.unmount());
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  container.innerHTML = html; await act(async () => { root = hydrateRoot(container, page, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
  expect([...container.querySelectorAll<HTMLElement>('section')].map(section => [section.hidden, !!section.querySelector('.hw-cookie-consent-message')])).toEqual([[false, false], [false, true], [true, false]]);
  // Nothing takes the focus when the page loads.
  expect(document.activeElement).toBe(document.body);
});

it('[CONSENT-20] variant top and banner are said to the stylesheet; what a fixed banner covers stands on the root element until it leaves the page', async () => {
  const size = () => document.documentElement.style.getPropertyValue('--hw-cookie-consent-size'), box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 200 } as DOMRect);
  await render(<CookieConsent {...texts} variant="top" />); expect(region().dataset.variant).toBe('top'); expect(size()).toBe('');
  await render(<CookieConsent key="banner" {...texts} variant="banner" style={{ position: 'fixed', bottom: 16 }} />); expect(region().dataset.variant).toBe('banner'); expect(size()).toBe('216px');
  await render(null); expect(document.documentElement.hasAttribute('style')).toBe(false); box.mockRestore();
});
