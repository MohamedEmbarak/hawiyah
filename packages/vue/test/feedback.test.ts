// Feedback: an answer on its way, one that failed and one that arrived. The ids are those of the other adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App, VNode } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { createHawiyah, Feedback } from '../src/index.js';
import type { FeedbackStatus } from '../src/index.js';

let app: App | undefined, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); warn.mockRestore(); });
/** `view` is drawn with the state that `update` changes. */
async function mount(view: (state: { status?: FeedbackStatus | undefined }) => VNode | VNode[], status?: FeedbackStatus) {
  const state = shallowReactive<{ status?: FeedbackStatus | undefined }>({ status }); const host = document.createElement('div'); document.body.append(host);
  app?.unmount(); app = createApp({ render: () => view(state) }); app.mount(host); await nextTick();
  return async (next?: FeedbackStatus) => { state.status = next; await nextTick(); await nextTick(); };
}
async function click(element: Element) { (element as HTMLElement).click(); await nextTick(); await nextTick(); }
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const warnings = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: (\w+) requires "(\w+)"/.exec(String(call[0]))?.slice(1).join('.')).filter(Boolean);
/** What the shared hidden regions say; they get a text about a tenth of a second after it was asked for. */
const said = async () => { await new Promise(done => setTimeout(done, 160)); return $('[data-hw-announcer][role="status"]')?.textContent; };

const reasons = [{ value: 'clear', label: 'Clear' }, { value: 'quick', label: 'Quick' }];
const texts = { label: 'Was this page helpful?', yesLabel: 'Yes', noLabel: 'No', commentLabel: 'Tell us more', submitLabel: 'Send', successMessage: 'Thank you', loadingMessage: 'Sending your answer', errorMessage: 'Your answer did not arrive. Send it again.' };
const answered = { helpful: true, comment: 'Slow', reasons: ['clear'] };
const answers = () => $$<HTMLButtonElement>('.hw-feedback-actions > button'), send = () => $<HTMLButtonElement>('.hw-feedback-comment > button');
const thanks = () => $('.hw-feedback-success'), live = () => $('.hw-feedback > [role=status]');
const packaged = '<p class="hw-feedback-success" tabindex="-1"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span> Thank you</p>';
const states = (element: Element) => ['aria-busy', 'aria-disabled', 'disabled'].map(name => element.getAttribute(name));

it('[FEEDBACK-08] a slow answer: the button that sends keeps its place and the focus and says that it is at work; the answers stay, and nothing counts twice', async () => {
  const sent = vi.fn(), changed = vi.fn();
  const show = await mount(({ status }) => h(Feedback, { ...texts, yesReasons: reasons, reasonsLabel: 'Why?', defaultValue: answered, status, onFeedback: sent, 'onUpdate:modelValue': changed }), 'idle');
  expect($('.hw-feedback').dataset.status).toBe('idle'); expect($$('[data-hw-announcer]')).toHaveLength(2);
  const button = send(), [yes, no] = answers(); button.focus(); await click(button); expect(sent.mock.calls).toEqual([[answered]]);
  await show('loading');
  expect(send()).toBe(button); expect(document.activeElement).toBe(button); expect(states(button)).toEqual(['true', 'true', null]); expect($('.hw-feedback').dataset.status).toBe('loading');
  expect([yes!, no!].map(states)).toEqual([[null, 'true', null], [null, 'true', null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(true);
  const box = $<HTMLInputElement>('input[value=quick]'); expect(box.getAttribute('aria-disabled')).toBe('true');
  for (const control of [button, no!, box, button]) await click(control);
  expect(sent).toHaveBeenCalledTimes(1); expect(changed).not.toHaveBeenCalled(); expect(box.checked).toBe(false); expect(yes!.getAttribute('aria-pressed')).toBe('true');
  expect(await said()).toBe('Sending your answer'); expect(live().textContent).toBe('');
  $('[data-hw-announcer][role="status"]').textContent = ''; await show('loading'); expect(await said()).toBe('');
  await show('idle'); expect([button, yes!, no!, box].map(states)).toEqual([[null, null, null], [null, null, null], [null, null, null], [null, null, null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(false);
});

it('[FEEDBACK-09] a failing answer: the alert stands below the button, the answer stays and can be sent again', async () => {
  const sent = vi.fn(); const show = await mount(({ status }) => h(Feedback, { ...texts, defaultValue: { helpful: false, comment: 'Slow' }, status, onFeedback: sent }), 'loading');
  send().focus(); await show('error');
  const alert = $('[role=alert].hw-error'); expect(alert.outerHTML).toBe('<p class="hw-error" role="alert">Your answer did not arrive. Send it again.</p>'); expect(alert.previousElementSibling).toBe(send()); expect(alert.nextElementSibling).toBeNull();
  expect(document.activeElement).toBe(send()); expect(answers().map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']); expect($<HTMLTextAreaElement>('textarea').value).toBe('Slow');
  await click(send()); expect(sent.mock.calls).toEqual([[{ helpful: false, comment: 'Slow' }]]);
  await show('loading'); expect($('[role=alert].hw-error')).toBeNull();
});

it('[FEEDBACK-10] the thanks replace the question, the answers and the step; they take the focus of a control that goes, and otherwise the status element says them', async () => {
  const show = await mount(({ status }) => h('div', [h('button', { id: 'other' }, 'Other'), h(Feedback, { ...texts, defaultValue: answered, yesReasons: reasons, reasonsLabel: 'Why?', status }, () => h('p', { id: 'own' }, '1,284 answers'))]), 'loading');
  const element = live(); send().focus(); await show('success');
  expect($('.hw-feedback > p:first-of-type')).toBe(thanks()); expect(thanks().outerHTML).toBe(packaged); expect(document.activeElement).toBe(thanks());
  expect($$('.hw-feedback button, .hw-feedback textarea, .hw-feedback input')).toEqual([]); expect($('.hw-feedback').hasAttribute('aria-labelledby')).toBe(false);
  expect(live()).toBe(element); expect(element.textContent).toBe(''); expect($('#own').textContent).toBe('1,284 answers'); expect($$('.hw-feedback-success')).toHaveLength(1);
  // The next answer: the question is back, and the focus stands on the first answer.
  await show('idle'); expect(thanks()).toBeNull(); expect(document.activeElement).toBe(answers()[0]); expect($('.hw-feedback > p').textContent).toBe('Was this page helpful?'); expect($('.hw-feedback').getAttribute('aria-labelledby')).toBe($('.hw-feedback > p').id);
  $('#other').focus(); await show('loading'); await show('success');
  expect(document.activeElement).toBe($('#other')); expect(live()).toBe(element); expect(element.innerHTML).toBe(packaged); expect($$('.hw-feedback-success')).toHaveLength(1);
  await show('idle'); expect(document.activeElement).toBe($('#other')); expect(element.textContent).toBe('');
});

it('[FEEDBACK-11] without a status the thanks come right after the report, once', async () => {
  const sent = vi.fn(); const show = await mount(({ status }) => h(Feedback, { ...texts, status, onFeedback: sent }));
  expect($('.hw-feedback').hasAttribute('data-status')).toBe(false); expect($('[data-hw-announcer]')).toBeNull();
  await click(answers()[0]!); send().focus(); await click(send());
  expect(sent.mock.calls).toEqual([[{ helpful: true, comment: '' }]]); expect(document.activeElement).toBe(thanks()); expect($('.hw-feedback').dataset.status).toBe('success'); expect(answers()).toEqual([]);
  // From here on the application says where the answer is.
  await show('idle'); expect(answers()).toHaveLength(2); await show(); expect(answers()).toHaveLength(2);
});

it('[TEXT-01] the texts for sending and failing are asked for while their status is shown, and the common one comes from the page as well', async () => {
  const show = await mount(({ status }) => h(Feedback, { ...texts, defaultValue: { helpful: true, comment: '' }, loadingMessage: undefined, errorMessage: undefined, status }), 'idle'); expect(warnings()).toEqual([]);
  await show('loading'); expect(warnings()).toEqual(['Feedback.loadingMessage']); expect(states(send())).toEqual(['true', 'true', null]);
  await show('error'); expect(warnings()).toEqual(['Feedback.loadingMessage', 'Feedback.errorMessage']); expect($('[role=alert].hw-error')).toBeNull();
  app!.unmount(); app = createApp({ render: () => h(Feedback, { ...texts, loadingMessage: undefined, status: 'loading' }) }); app.use(createHawiyah({ texts: { loadingMessage: 'Working' } })); app.mount(document.body.appendChild(document.createElement('div'))); expect(await said()).toMatch(/\bWorking$/);
});

it('[SSR-01] the server prints each status as the first render of the browser does', async () => {
  const view = { render: () => (['idle', 'loading', 'error', 'success'] as const).map(status => h(Feedback, { key: status, ...texts, defaultValue: { helpful: true, comment: '' }, status })) };
  const html = await renderToString(createSSRApp(view)); expect(html.match(/hw-feedback-success/g)).toHaveLength(1); expect(html).toMatch(/<div role="status"><p class="hw-feedback-success" tabindex="-1">/);
  const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  app = createSSRApp(view); app.mount(host); await nextTick();
  expect((warn.mock.calls as unknown[][]).filter(call => String(call[0]).includes('Hydration'))).toEqual([]); expect(error).not.toHaveBeenCalled(); expect(document.activeElement).toBe(document.body); error.mockRestore();
});

it('[FEEDBACK-12] the root says the look of the answers only where it is not that of a text', async () => {
  await mount(() => ([undefined, 'text', 'icon', 'icon-text'] as const).map(variant => h(Feedback, { key: String(variant), ...texts, choiceVariant: variant })));
  expect($$('.hw-feedback').map(group => group.getAttribute('data-choice-variant'))).toEqual([null, null, 'icon', 'icon-text']);
});
