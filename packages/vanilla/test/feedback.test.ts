// @vitest-environment jsdom
// Feedback: an answer on its way, one that failed and one that arrived. The ids are those of the other adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createFeedback, enhance } from '../src/index.js';
import type { FeedbackController } from '../src/index.js';

let controller: FeedbackController | undefined, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); warn.mockRestore(); });
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const warnings = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: (\w+) requires "(\w+)"/.exec(String(call[0]))?.slice(1).join('.')).filter(Boolean);
/** What the shared hidden regions say; they get a text about a tenth of a second after it was asked for. */
const said = async () => { await new Promise(done => setTimeout(done, 160)); return $('[data-hw-announcer][role="status"]')?.textContent; };

const texts = 'data-hw-success-message="Thank you" data-hw-loading-message="Sending your answer" data-hw-error-message="Your answer did not arrive. Send it again."';
const button = (value: string, label: string, pressed = false) => `<button type="button" class="hw-button" data-variant="secondary" data-hw-value="${value}" aria-pressed="${pressed}"><span class="hw-feedback-label">${label}</span></button>`;
/** The documented markup, with an answer that is already given. */
const markup = (attributes = texts, helpful = 'yes') => `<div class="hw-feedback" data-hw="feedback" role="group" aria-labelledby="question" ${attributes}><p id="question">Was this page helpful?</p><div class="hw-feedback-actions">${button('yes', 'Yes', helpful === 'yes')}${button('no', 'No', helpful === 'no')}</div><div class="hw-feedback-comment" data-hw-feedback-comment><fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="yes"><legend class="hw-label">Why?</legend><label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="clear" checked>Clear</label><label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="quick">Quick</label></fieldset><div class="hw-field"><label class="hw-label" for="comment">Tell us more</label><textarea class="hw-textarea" id="comment">Slow</textarea></div><button type="button" class="hw-button" data-hw-feedback-submit>Send</button></div><div role="status" data-hw-feedback-status></div><p id="own">1,284 answers</p></div>`;
const mount = (html = markup()) => { document.body.innerHTML = `<button id="other">Other</button>${html}`; return $('[data-hw="feedback"]'); };
const answered = { helpful: true, comment: 'Slow', reasons: ['clear'] };
const answers = () => $$<HTMLButtonElement>('.hw-feedback-actions > button'), send = () => $<HTMLButtonElement>('[data-hw-feedback-submit]'), step = () => $('[data-hw-feedback-comment]');
const thanks = () => $('.hw-feedback-success'), live = () => $('[data-hw-feedback-status]');
const packaged = '<p class="hw-feedback-success" tabindex="-1"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span> Thank you</p>';
const states = (element: Element) => ['aria-busy', 'aria-disabled', 'disabled'].map(name => element.getAttribute(name));

it('[FEEDBACK-08] a slow answer: the button that sends keeps its place and the focus and says that it is at work; the answers stay, and nothing counts twice', async () => {
  const sent = vi.fn(), changed = vi.fn(); const root = mount(); controller = createFeedback(root, { onFeedback: () => { sent(controller!.value); controller!.setStatus('loading'); }, onValueChange: changed });
  const [yes, no] = answers(), box = $<HTMLInputElement>('input[value=quick]'); expect(root.hasAttribute('data-status')).toBe(false); expect(controller.status).toBe('idle');
  send().focus(); send().click();
  expect(sent.mock.calls).toEqual([[answered]]); expect(controller.status).toBe('loading'); expect(root.dataset.status).toBe('loading'); expect(document.activeElement).toBe(send()); expect(states(send())).toEqual(['true', 'true', null]);
  expect([yes!, no!].map(states)).toEqual([[null, 'true', null], [null, 'true', null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(true); expect(box.getAttribute('aria-disabled')).toBe('true');
  for (const control of [send(), no!, box, send()]) control.click(); controller.select(false); controller.setComment('Late'); controller.setReasons(['quick']); controller.submit();
  expect(sent).toHaveBeenCalledTimes(1); expect(changed).not.toHaveBeenCalled(); expect(box.checked).toBe(false); expect(yes!.getAttribute('aria-pressed')).toBe('true'); expect(controller.value).toEqual(answered);
  expect(await said()).toBe('Sending your answer'); expect(live().textContent).toBe('');
  $('[data-hw-announcer][role="status"]').textContent = ''; controller.setStatus('loading'); expect(await said()).toBe('');
  controller.setStatus('idle'); expect([send(), yes!, no!, box].map(states)).toEqual([[null, null, null], [null, null, null], [null, null, null], [null, null, null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(false); expect(root.hasAttribute('data-status')).toBe(false);
});

it('[FEEDBACK-09] a failing answer: the alert stands below the button, the answer stays and can be sent again', () => {
  const sent = vi.fn(); const root = mount(markup(texts, 'no')); controller = createFeedback(root, { status: 'loading', onFeedback: sent });
  send().focus(); controller.setStatus('error');
  const alert = $('.hw-error'); expect(alert.outerHTML).toBe('<p class="hw-error" role="alert">Your answer did not arrive. Send it again.</p>'); expect(alert.previousElementSibling).toBe(send()); expect(alert.nextElementSibling).toBeNull();
  expect(document.activeElement).toBe(send()); expect(answers().map(answer => answer.getAttribute('aria-pressed'))).toEqual(['false', 'true']); expect($<HTMLTextAreaElement>('textarea').value).toBe('Slow');
  // With a status at the start every further one comes from the application: the report brings no thanks.
  send().click(); expect(sent.mock.calls).toEqual([[{ helpful: false, comment: 'Slow', reasons: [] }]]); expect(thanks()).toBeNull();
  controller.setStatus('loading'); expect($('.hw-error')).toBeNull();
  // A message of its own replaces the text of that status from then on.
  controller.setStatus('error', 'The service answers again at 14:00.'); expect($('.hw-error').textContent).toBe('The service answers again at 14:00.');
});

it('[FEEDBACK-10] the thanks replace the question, the answers and the step; they take the focus of a control that goes, and otherwise the status element says them', () => {
  const root = mount(), before = document.body.innerHTML; controller = createFeedback(root); const element = live(), asked = [$('#question'), $('.hw-feedback-actions'), step()];
  controller.setStatus('loading'); send().focus(); controller.setStatus('success');
  expect(asked.map(part => part.hidden)).toEqual([true, true, true]); expect(thanks().outerHTML).toBe(packaged); expect(thanks().nextElementSibling).toBe(element); expect(document.activeElement).toBe(thanks());
  expect(element.innerHTML).toBe(''); expect($('#own').hidden).toBe(false); expect($$('.hw-feedback-success')).toHaveLength(1);
  // The next answer: the question is back, and the focus stands on the first answer.
  controller.setStatus('idle'); expect(thanks()).toBeNull(); expect(asked.map(part => part.hidden)).toEqual([false, false, false]); expect(document.activeElement).toBe(answers()[0]);
  $('#other').focus(); controller.setStatus('loading'); controller.setStatus('success');
  expect(document.activeElement).toBe($('#other')); expect(element.innerHTML).toBe(packaged); expect($$('.hw-feedback-success')).toHaveLength(1);
  controller.setStatus('idle'); expect(document.activeElement).toBe($('#other')); expect(element.innerHTML).toBe('');
  controller.setStatus('success'); controller.destroy(); document.querySelectorAll('[data-hw-announcer]').forEach(region => region.remove()); expect(document.body.innerHTML).toBe(before);
});

it('[FEEDBACK-11] without a status the thanks come right after the report, once; the form that takes the answer back brings the question again', async () => {
  const details: unknown[] = []; document.body.innerHTML = `<form>${markup().replace('<div role="status"', '<input type="hidden" name="helpful" value="yes" data-hw-feedback-value><div role="status"')}</form>`;
  const root = $('[data-hw="feedback"]'), form = $<HTMLFormElement>('form'); root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail)); controller = createFeedback(root);
  expect($('[data-hw-announcer]')).toBeNull(); send().focus(); send().click(); expect(details).toEqual([{ feedback: answered }]); expect(document.activeElement).toBe(thanks()); expect(root.dataset.status).toBe('success'); expect(new FormData(form).get('helpful')).toBe('yes');
  controller.select(false); controller.setComment('Late'); controller.submit(); expect(details).toHaveLength(1);
  form.reset(); await Promise.resolve(); expect(controller.status).toBe('idle'); expect(thanks()).toBeNull(); expect($('.hw-feedback-actions').hidden).toBe(false);
});

it('[FEEDBACK-10] the thanks also replace answers that stand directly in the component, and find their place without a status element', () => {
  document.body.innerHTML = `<div data-hw="feedback" role="group" aria-label="Useful?" ${texts}>${button('yes', 'Yes')}${button('no', 'No')}</div>`;
  const root = $('[data-hw="feedback"]'); controller = createFeedback(root); controller.setStatus('error'); expect(root.lastElementChild!.className).toBe('hw-error');
  answers(); $<HTMLButtonElement>('[data-hw-value="no"]').focus(); $<HTMLButtonElement>('[data-hw-value="no"]').click();
  expect($$<HTMLButtonElement>('[data-hw-value]').map(answer => answer.hidden)).toEqual([true, true]); expect(root.lastElementChild).toBe(thanks()); expect(document.activeElement).toBe(thanks()); expect($('.hw-error')).toBeNull();
});

it('[TEXT-01] the texts for sending and failing are asked for while their status is shown, and the common one comes from the page as well', async () => {
  controller = createFeedback(mount(markup('data-hw-success-message="Thank you"'))); expect(warnings()).toEqual([]);
  controller.setStatus('loading'); expect(warnings()).toEqual(['Feedback.loadingMessage']); expect(states(send())).toEqual(['true', 'true', null]);
  controller.setStatus('error'); expect(warnings()).toEqual(['Feedback.loadingMessage', 'Feedback.errorMessage']); expect($('.hw-error')).toBeNull();
  controller.destroy(); mount(markup('data-hw-success-message="Thank you" data-status="loading"'));
  const release = enhance(document.body, { texts: { loadingMessage: 'Working' } }); expect(states(send())).toEqual(['true', 'true', null]); expect(await said()).toMatch(/\bWorking$/); release();
});
