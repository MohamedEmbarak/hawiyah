// Feedback: an answer on its way, one that failed and one that arrived. The ids are those of the other adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { Feedback, HawiyahProvider } from './src/index.js';
import type { FeedbackProps, FeedbackStatus } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
async function render(node: ReactNode) { await act(async () => root.render(node)); }
async function click(element: Element) { await act(async () => (element as HTMLElement).click()); }
const $ = <T extends Element = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...container.querySelectorAll<T>(selector)];
const warnings = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: (\w+) requires "(\w+)"/.exec(String(call[0]))?.slice(1).join('.')).filter(Boolean);
/** What the shared hidden regions say; they get a text about a tenth of a second after it was asked for. */
const said = async () => { await act(async () => { await new Promise(done => setTimeout(done, 160)); }); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent; };

const reasons = [{ value: 'clear', label: 'Clear' }, { value: 'quick', label: 'Quick' }];
const texts = { label: 'Was this page helpful?', yesLabel: 'Yes', noLabel: 'No', commentLabel: 'Tell us more', submitLabel: 'Send', successMessage: 'Thank you', loadingMessage: 'Sending your answer', errorMessage: 'Your answer did not arrive. Send it again.' };
const answered = { helpful: true, comment: 'Slow', reasons: ['clear'] };
const answers = () => $$<HTMLButtonElement>('.hw-feedback-actions > button'), send = () => $<HTMLButtonElement>('.hw-feedback-comment > button');
const thanks = () => $('.hw-feedback-success'), live = () => $('.hw-feedback > [role=status]');
const packaged = '<p class="hw-feedback-success" tabindex="-1"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span> Thank you</p>';
const states = (element: Element) => ['aria-busy', 'aria-disabled', 'disabled'].map(name => element.getAttribute(name));

it('[FEEDBACK-08] a slow answer: the button that sends keeps its place and the focus and says that it is at work; the answers stay, and nothing counts twice', async () => {
  const sent = vi.fn(), changed = vi.fn(); const view = (status: FeedbackStatus) => <Feedback {...texts} yesReasons={reasons} reasonsLabel="Why?" defaultValue={answered} status={status} onFeedback={sent} onValueChange={changed} />;
  await render(view('idle')); expect($('.hw-feedback').dataset.status).toBe('idle'); expect(document.querySelectorAll('[data-hw-announcer]')).toHaveLength(2);
  const button = send(), [yes, no] = answers(); button.focus(); await click(button); expect(sent.mock.calls).toEqual([[answered]]);
  await render(view('loading'));
  expect(send()).toBe(button); expect(document.activeElement).toBe(button); expect(states(button)).toEqual(['true', 'true', null]); expect($('.hw-feedback').dataset.status).toBe('loading');
  expect([yes!, no!].map(states)).toEqual([[null, 'true', null], [null, 'true', null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(true);
  const box = $<HTMLInputElement>('input[value=quick]'); expect(box.getAttribute('aria-disabled')).toBe('true');
  for (const control of [button, no!, box, button]) await click(control);
  expect(sent).toHaveBeenCalledTimes(1); expect(changed).not.toHaveBeenCalled(); expect(box.checked).toBe(false); expect(yes!.getAttribute('aria-pressed')).toBe('true');
  expect(await said()).toBe('Sending your answer'); expect(live().textContent).toBe('');
  document.querySelector('[data-hw-announcer][role="status"]')!.textContent = ''; await render(view('loading')); expect(await said()).toBe('');
  await render(view('idle')); expect([button, yes!, no!, box].map(states)).toEqual([[null, null, null], [null, null, null], [null, null, null], [null, null, null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(false);
});

it('[FEEDBACK-09] a failing answer: the alert stands below the button, the answer stays and can be sent again', async () => {
  const sent = vi.fn(); const view = (status: FeedbackStatus) => <Feedback {...texts} defaultValue={{ helpful: false, comment: 'Slow' }} status={status} onFeedback={sent} />;
  await render(view('loading')); send().focus(); await render(view('error'));
  const alert = $('[role=alert]'); expect(alert.outerHTML).toBe('<p class="hw-error" role="alert">Your answer did not arrive. Send it again.</p>'); expect(alert.previousElementSibling).toBe(send()); expect(alert.nextElementSibling).toBeNull();
  expect(document.activeElement).toBe(send()); expect(answers().map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']); expect($<HTMLTextAreaElement>('textarea').value).toBe('Slow');
  await click(send()); expect(sent.mock.calls).toEqual([[{ helpful: false, comment: 'Slow' }]]);
  await render(view('loading')); expect($('[role=alert]')).toBeNull();
});

it('[FEEDBACK-10] the thanks replace the question, the answers and the step; they take the focus of a control that goes, and otherwise the status element says them', async () => {
  const view = (status: FeedbackStatus) => <><button id="other">Other</button><Feedback {...texts} defaultValue={answered} yesReasons={reasons} reasonsLabel="Why?" status={status}><p id="own">1,284 answers</p></Feedback></>;
  await render(view('loading')); const element = live(); send().focus(); await render(view('success'));
  expect($('.hw-feedback > p:first-child')).toBe(thanks()); expect(thanks().outerHTML).toBe(packaged); expect(document.activeElement).toBe(thanks());
  expect($$('.hw-feedback button, .hw-feedback textarea, .hw-feedback input')).toEqual([]); expect($('.hw-feedback').hasAttribute('aria-labelledby')).toBe(false);
  expect(live()).toBe(element); expect(element.innerHTML).toBe(''); expect($('#own').textContent).toBe('1,284 answers'); expect($$('.hw-feedback-success')).toHaveLength(1);
  // The next answer: the question is back, and the focus stands on the first answer.
  await render(view('idle')); expect(thanks()).toBeNull(); expect(document.activeElement).toBe(answers()[0]); expect($('.hw-feedback > p').textContent).toBe('Was this page helpful?'); expect($('.hw-feedback').getAttribute('aria-labelledby')).toBe($('.hw-feedback > p').id);
  $('#other').focus(); await render(view('loading')); await render(view('success'));
  expect(document.activeElement).toBe($('#other')); expect(live()).toBe(element); expect(element.innerHTML).toBe(packaged); expect($$('.hw-feedback-success')).toHaveLength(1);
  await render(view('idle')); expect(document.activeElement).toBe($('#other')); expect(element.innerHTML).toBe('');
});

it('[FEEDBACK-11] without a status the thanks come right after the report, once', async () => {
  const sent = vi.fn(); const view = (status?: FeedbackStatus) => <Feedback {...texts} onFeedback={sent} status={status} />;
  await render(view()); expect($('.hw-feedback').hasAttribute('data-status')).toBe(false); expect(document.querySelector('[data-hw-announcer]')).toBeNull();
  await click(answers()[0]!); send().focus(); await click(send());
  expect(sent.mock.calls).toEqual([[{ helpful: true, comment: '' }]]); expect(document.activeElement).toBe(thanks()); expect($('.hw-feedback').dataset.status).toBe('success'); expect(answers()).toEqual([]);
  // From here on the application says where the answer is.
  await render(view('idle')); expect(answers()).toHaveLength(2); await render(view()); expect(answers()).toHaveLength(2);
});

it('[TEXT-01] the texts for sending and failing are asked for while their status is shown, and the common one comes from the page as well', async () => {
  const some: FeedbackProps = { ...texts, defaultValue: { helpful: true, comment: '' }, loadingMessage: undefined, errorMessage: undefined };
  await render(<Feedback {...some} status="idle" />); expect(warnings()).toEqual([]);
  await render(<Feedback {...some} status="loading" />); expect(warnings()).toEqual(['Feedback.loadingMessage']); expect(states(send())).toEqual(['true', 'true', null]);
  await render(<Feedback {...some} status="error" />); expect(warnings()).toEqual(['Feedback.loadingMessage', 'Feedback.errorMessage']); expect($('[role=alert]')).toBeNull();
  await render(<HawiyahProvider texts={{ loadingMessage: 'Working' }}><Feedback {...some} status="loading" /></HawiyahProvider>); expect(await said()).toMatch(/\bWorking$/);
});

it('[SSR-01] the server prints each status as the first render of the browser does', async () => {
  const node = <>{(['idle', 'loading', 'error', 'success'] as const).map(status => <Feedback key={status} {...texts} defaultValue={{ helpful: true, comment: '' }} status={status} />)}</>;
  const html = renderToString(node); expect(html.match(/hw-feedback-success/g)).toHaveLength(1); expect(html.replaceAll('<!-- -->', '')).toContain(`<div role="status">${packaged}</div>`);
  await act(async () => root.unmount()); container.innerHTML = html; const errors = vi.fn(); await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(document.activeElement).toBe(document.body);
});

it('[FEEDBACK-12] the root says the look of the answers only where it is not that of a text', async () => {
  await render(<>{([undefined, 'text', 'icon', 'icon-text'] as const).map(variant => <Feedback key={String(variant)} {...texts} choiceVariant={variant} />)}</>);
  expect($$('.hw-feedback').map(group => group.getAttribute('data-choice-variant'))).toEqual([null, null, 'icon', 'icon-text']);
});
