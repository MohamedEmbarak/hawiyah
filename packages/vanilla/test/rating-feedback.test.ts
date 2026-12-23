// @vitest-environment jsdom
// RatingFeedback: the stars, the step they open, and what is reported. The ids are those of the other adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createRatingFeedback, enhance } from '../src/index.js';
import type { RatingFeedbackController } from '../src/index.js';

let controller: RatingFeedbackController | undefined, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); warn.mockRestore(); });
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const warnings = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: (\w+) requires "(\w+)"/.exec(String(call[0]))?.slice(1).join('.')).filter(Boolean);

const texts = 'data-hw-success-message="Thank you" data-hw-loading-message="Sending your answer" data-hw-error-message="Your answer did not arrive."';
const star = (value: number, checked: number) => `<label><input type="radio" class="hw-radio" name="stars" value="${value}" aria-label="${value} of 4 stars"${value === checked ? ' checked' : ''}><span aria-hidden="true">★</span></label>`;
const reasons = (ratings: string, list: string[], checked: string[] = []) => `<fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="${ratings}"><legend class="hw-label">What was the reason?</legend>${list.map(value => `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="${value}"${checked.includes(value) ? ' checked' : ''}>${value}</label>`).join('')}</fieldset>`;
/** The documented markup; the reasons for one and two stars, for three, and none for four. */
const markup = ({ rating = 0, comment = '', ticks = [] as string[], attributes = texts } = {}) => `<section class="hw-rating-feedback" data-hw="rating-feedback" aria-labelledby="question" ${attributes}><div role="status" data-hw-feedback-status></div><h2 id="question">How would you rate this service?</h2><p class="hw-rating-feedback-description" id="why">Not published</p><div class="hw-rating-feedback-summary">4.2 of 5</div><fieldset class="hw-rating" aria-describedby="why"><legend class="hw-label">How would you rate this service?</legend>${[1, 2, 3, 4].map(value => star(value, rating)).join('')}</fieldset><div class="hw-rating-feedback-comment" data-hw-feedback-comment ${rating ? '' : 'hidden'}>${reasons('1 2', ['slow', 'unclear'], ticks)}${reasons('3', ['quick', 'slow'])}<div class="hw-field"><label class="hw-label" for="comment">Tell us more</label><textarea class="hw-textarea" id="comment">${comment}</textarea></div><button type="button" class="hw-button" data-hw-feedback-submit>Send</button></div></section>`;
const mount = (html = markup()) => { document.body.innerHTML = `<button id="other">Other</button>${html}`; return section(); };
const section = () => $('[data-hw="rating-feedback"]'), stars = () => $$<HTMLInputElement>('.hw-rating input'), chosen = () => stars().filter(input => input.checked).map(input => input.value);
const sets = () => $$<HTMLFieldSetElement>('.hw-feedback-reasons'), box = (set: number, value: string) => sets()[set]!.querySelector<HTMLInputElement>(`[value=${value}]`)!;
const step = () => $('[data-hw-feedback-comment]'), comment = () => $<HTMLTextAreaElement>('textarea'), send = () => $<HTMLButtonElement>('[data-hw-feedback-submit]'), thanks = () => $('.hw-feedback-success');
const type = (value: string) => { comment().value = value; comment().dispatchEvent(new Event('input', { bubbles: true })); };

it('[RATINGFEEDBACK-02] the first star opens the step and keeps the focus, another star changes the reasons and keeps the comment, and only the button sends', () => {
  const changed = vi.fn(), sent = vi.fn(), details: unknown[] = []; const root = mount(); root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  controller = createRatingFeedback(root, { onValueChange: changed, onFeedback: sent }); expect(step().hidden).toBe(true); expect(controller.value).toEqual({ rating: 0, comment: '', reasons: [] });
  stars()[1]!.focus(); stars()[1]!.click(); expect(document.activeElement).toBe(stars()[1]); expect(step().hidden).toBe(false); expect(sets().map(set => set.hidden)).toEqual([false, true]); expect(changed.mock.lastCall).toEqual([{ rating: 2, comment: '', reasons: [] }]);
  box(0, 'unclear').click(); box(0, 'slow').click(); type('Two days'); expect(changed.mock.lastCall).toEqual([{ rating: 2, comment: 'Two days', reasons: ['slow', 'unclear'] }]);
  stars()[2]!.click(); expect(changed.mock.lastCall).toEqual([{ rating: 3, comment: 'Two days', reasons: ['slow'] }]); expect(sets().map(set => set.hidden)).toEqual([true, false]); expect([box(0, 'slow'), box(1, 'quick'), box(1, 'slow')].map(input => input.checked)).toEqual([false, false, true]); expect(comment().value).toBe('Two days');
  stars()[3]!.click(); expect(changed.mock.lastCall).toEqual([{ rating: 4, comment: 'Two days', reasons: [] }]); expect(sets().map(set => set.hidden)).toEqual([true, true]);
  stars()[3]!.click(); expect(changed).toHaveBeenCalledTimes(6); expect(sent).not.toHaveBeenCalled();
  send().click(); expect(sent.mock.calls).toEqual([[{ rating: 4, comment: 'Two days', reasons: [] }]]); expect(section().dataset.status).toBe('success');
  // One event for each report and nothing else: the stars have no event of their own.
  expect(details.map(detail => Object.keys(detail as object))).toEqual([...Array(6).fill(['value']), ['feedback']]);
});

it('[RATINGFEEDBACK-03] on its way nothing changes and nothing counts twice; the thanks replace the question, the stars and the step, and the numbers of others stay', () => {
  const value = { rating: 3, comment: 'Fine', reasons: ['quick'] }, changed = vi.fn(), sent = vi.fn(); const root = mount(markup({ rating: 1 })), before = document.body.innerHTML;
  controller = createRatingFeedback(root, { value, status: 'idle', onValueChange: changed, onFeedback: () => { sent(); controller!.setStatus('loading'); } });
  expect(chosen()).toEqual(['3']); expect(controller.value).toEqual(value); send().focus(); send().click(); expect(controller.status).toBe('loading'); expect(document.activeElement).toBe(send()); expect([send().getAttribute('aria-busy'), send().getAttribute('aria-disabled'), send().disabled]).toEqual(['true', 'true', false]);
  expect($('.hw-rating').getAttribute('data-hw-readonly')).toBe('true'); expect(comment().readOnly).toBe(true); for (const control of [stars()[0]!, box(1, 'slow'), send()]) control.click(); controller.select(1); controller.setComment('Late'); controller.setReasons(['slow']);
  const key = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true, bubbles: true }); stars()[2]!.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
  expect(chosen()).toEqual(['3']); expect([box(1, 'quick').checked, box(1, 'slow').checked]).toEqual([true, false]); expect(controller.value).toEqual(value); expect(changed).not.toHaveBeenCalled(); expect(sent).toHaveBeenCalledTimes(1);
  controller.setStatus('error'); expect(send().nextElementSibling!.outerHTML).toBe('<p class="hw-error" role="alert">Your answer did not arrive.</p>'); expect(document.activeElement).toBe(send());
  controller.setStatus('success'); expect(section().firstElementChild).toBe(thanks()); expect(document.activeElement).toBe(thanks()); expect([...section().children].filter(part => !(part as HTMLElement).hidden).map(part => part.className)).toEqual(['hw-feedback-success', '', 'hw-rating-feedback-summary']);
  // The next answer starts at the star that was chosen, where Tab would go too.
  controller.setStatus('idle'); expect(document.activeElement).toBe(stars()[2]); expect(comment().value).toBe('Fine'); expect($('.hw-rating').hasAttribute('data-hw-readonly')).toBe(false);
  $('#other').focus(); controller.setStatus('success'); expect(document.activeElement).toBe($('#other')); expect($('[role=status]').contains(thanks())).toBe(true);
  controller.destroy(); $$('[data-hw-announcer]').forEach(region => region.remove()); expect(document.body.innerHTML).toBe(before); expect(chosen()).toEqual(['1']);
});

it('[RATINGFEEDBACK-04] a form reset brings the answer of the start back, reports it once and takes the thanks away', async () => {
  const changed = vi.fn(), start = { rating: 2, comment: 'Start', reasons: ['slow'] }; document.body.innerHTML = `<form>${markup({ rating: 2, comment: 'Start', ticks: ['slow'] })}</form>`; controller = createRatingFeedback(section(), { onValueChange: changed }); expect(controller.value).toEqual(start);
  const form = $<HTMLFormElement>('form'), reset = async () => { form.reset(); await new Promise(done => setTimeout(done, 40)); };
  stars()[3]!.click(); type('Other'); expect(new FormData(form).get('stars')).toBe('4'); changed.mockClear(); await reset();
  expect(changed.mock.calls).toEqual([[start]]); expect(chosen()).toEqual(['2']); expect(comment().value).toBe('Start'); expect(box(0, 'slow').checked).toBe(true);
  send().click(); expect(thanks()).not.toBeNull(); changed.mockClear(); await reset(); expect(thanks()).toBeNull(); expect(chosen()).toEqual(['2']); expect(changed).not.toHaveBeenCalled();
});

it('[RATINGFEEDBACK-05] disabled and read-only close every control, and the ratings of the markup are the only ones that select() takes', async () => {
  controller = createRatingFeedback(mount(markup({ rating: 2 }))); controller.select(9); expect(controller.value.rating).toBe(2); controller.select(3); expect(chosen()).toEqual(['3']); expect(controller.value.rating).toBe(3);
  section().setAttribute('data-hw-disabled', 'true'); await Promise.resolve(); expect([stars()[0]!.disabled, comment().disabled, send().disabled]).toEqual([true, true, true]); controller.select(1); expect(controller.value.rating).toBe(3); controller.destroy();
  mount(markup({ rating: 2 })).setAttribute('data-hw-readonly', 'true'); controller = createRatingFeedback(section()); stars()[3]!.click(); expect(chosen()).toEqual(['2']); expect($('.hw-rating').dataset.hwReadonly).toBe('true');
});

it('[RATINGFEEDBACK-06] markup without stars or without a button that sends is refused', () => {
  expect(() => createRatingFeedback(mount(markup().replace(/<fieldset class="hw-rating".*?<\/fieldset>/u, '')))).toThrow(/\.hw-rating/); expect(() => createRatingFeedback(mount(markup().replace('data-hw-feedback-submit', '')))).toThrow(/data-hw-feedback-submit/);
});

it('[TEXT-01] the texts for sending are reported under the name of the component, and the common one comes from the page as well', () => {
  controller = createRatingFeedback(mount(markup({ rating: 1, attributes: '' }))); expect(warnings()).toEqual(['RatingFeedback.successMessage']); controller.setStatus('error'); expect(warnings()).toEqual(['RatingFeedback.successMessage', 'RatingFeedback.errorMessage']);
  controller.destroy(); resetTextWarnings(); warn.mockClear(); mount(markup({ rating: 1, attributes: 'data-hw-success-message="Thank you" data-status="loading"' })); const release = enhance(document.body, { texts: { loadingMessage: 'Working' } }); expect(warnings()).toEqual([]); expect(send().getAttribute('aria-busy')).toBe('true'); release();
});
