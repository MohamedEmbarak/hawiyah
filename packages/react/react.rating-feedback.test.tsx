// RatingFeedback: the stars, the step they open, and what is reported. The ids are those of the other adapters.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { HawiyahProvider, RatingDisplay, RatingFeedback } from './src/index.js';
import type { FeedbackStatus, RatingFeedbackProps, RatingFeedbackValue } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
async function render(node: ReactNode) { await act(async () => root.render(node)); }
async function click(element: Element) { await act(async () => (element as HTMLElement).click()); }
async function type(value: string) { await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(comment(), value); comment().dispatchEvent(new Event('input', { bubbles: true })); }); }
async function resetForm() { await act(async () => { $<HTMLFormElement>('form').reset(); await new Promise(done => setTimeout(done, 40)); }); }
const $ = <T extends Element = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...container.querySelectorAll<T>(selector)];
const warnings = () => (warn.mock.calls as unknown[][]).map(call => /^Hawiyah: (\w+) requires "(\w+)"/.exec(String(call[0]))?.slice(1).join('.')).filter(Boolean);

const slow = { value: 'slow', label: 'It took too long' }, unclear = { value: 'unclear', label: 'A step was not clear' }, quick = { value: 'quick', label: 'It was quick' };
const getReasons = (rating: number) => rating <= 2 ? [slow, unclear] : rating === 3 ? [quick, slow] : [];
const texts = { label: 'How would you rate this service?', getRatingLabel: (value: number, max: number) => `${value} of ${max} stars`, commentLabel: 'Tell us more', submitLabel: 'Send', successMessage: 'Thank you', reasonsLabel: 'What was the reason?', loadingMessage: 'Sending your answer', errorMessage: 'Your answer did not arrive.' };
const stars = () => $$<HTMLInputElement>('.hw-rating input[type=radio]'), chosen = () => stars().filter(star => star.checked).map(star => star.value);
const boxes = () => $$<HTMLInputElement>('.hw-feedback-reasons input'), comment = () => $<HTMLTextAreaElement>('textarea'), send = () => $<HTMLButtonElement>('.hw-rating-feedback-comment > button');
const step = () => $('.hw-rating-feedback-comment'), thanks = () => $('.hw-feedback-success'), section = () => $('.hw-rating-feedback');

it('[RATINGFEEDBACK-01] the question is the heading of the section and the name of the stars, the description describes them, and the numbers of others are no part of the answer', async () => {
  await render(<RatingFeedback id="rate" {...texts} description="Your answer is not published." summary={<><RatingDisplay value={4.2} showValue={false} getValueLabel={() => 'Rated 4.2 of 5'} /><span>4.2 of 5, 1,284 votes</span></>}><p id="own">Own</p></RatingFeedback>);
  const [live, heading, description, summary, group, own] = [...section().children];
  expect([section().localName, section().id, section().getAttribute('aria-labelledby')]).toEqual(['section', 'rate', 'rate-title']); expect(heading!.outerHTML).toBe('<h2 id="rate-title">How would you rate this service?</h2>');
  expect(live!.outerHTML).toBe('<div role="status"></div>'); expect(description!.outerHTML).toBe('<p class="hw-rating-feedback-description" id="rate-description">Your answer is not published.</p>');
  expect(summary!.className).toBe('hw-rating-feedback-summary'); expect(summary!.textContent).toContain('4.2 of 5, 1,284 votes'); expect(group!.contains(summary!)).toBe(false); expect(own!.id).toBe('own');
  expect(group!.matches('fieldset.hw-rating')).toBe(true); expect(group!.querySelector('legend')!.textContent).toBe('How would you rate this service?'); expect(group!.getAttribute('aria-describedby')).toBe('rate-description');
  expect(stars().map(star => star.getAttribute('aria-label'))).toEqual([1, 2, 3, 4, 5].map(value => `${value} of 5 stars`)); expect(chosen()).toEqual([]); expect(step()).toBeNull(); expect(section().hasAttribute('data-status')).toBe(false); expect(warnings()).toEqual([]);
});

it('[RATINGFEEDBACK-02] the first star opens the step and keeps the focus, another star changes the reasons and keeps the comment, and only the button sends', async () => {
  const changed = vi.fn(), sent = vi.fn(); await render(<RatingFeedback {...texts} getReasons={getReasons} max={4} onValueChange={changed} onFeedback={sent} />);
  expect(stars()).toHaveLength(4); stars()[1]!.focus(); await click(stars()[1]!); expect(document.activeElement).toBe(stars()[1]);
  expect(changed.mock.lastCall).toEqual([{ rating: 2, comment: '', reasons: [] }]); expect([...step()!.children].map(part => part.className)).toEqual(['hw-field hw-feedback-reasons', 'hw-field', 'hw-button']); expect(boxes().map(box => box.value)).toEqual(['slow', 'unclear']);
  await click(boxes()[1]!); await click(boxes()[0]!); await type('Two days'); expect(changed.mock.lastCall).toEqual([{ rating: 2, comment: 'Two days', reasons: ['slow', 'unclear'] }]);
  await click(stars()[2]!); expect(changed.mock.lastCall).toEqual([{ rating: 3, comment: 'Two days', reasons: ['slow'] }]); expect(boxes().map(box => [box.value, box.checked])).toEqual([['quick', false], ['slow', true]]); expect(comment().value).toBe('Two days');
  await click(stars()[3]!); expect(changed.mock.lastCall).toEqual([{ rating: 4, comment: 'Two days', reasons: [] }]); expect($('.hw-feedback-reasons')).toBeNull();
  await click(stars()[3]!); expect(changed).toHaveBeenCalledTimes(6); expect(sent).not.toHaveBeenCalled();
  await click(send()); expect(sent.mock.calls).toEqual([[{ rating: 4, comment: 'Two days', reasons: [] }]]); expect(section().dataset.status).toBe('success');
});

it('[RATINGFEEDBACK-03] on its way nothing changes and nothing counts twice; the thanks replace the question, the stars and the step, and the numbers of others stay', async () => {
  const changed = vi.fn(), sent = vi.fn(), value = { rating: 3, comment: 'Fine', reasons: ['quick'] };
  const view = (status: FeedbackStatus) => <><button id="other">Other</button><RatingFeedback {...texts} getReasons={getReasons} description="Not published" summary="4.2 of 5" defaultValue={value} status={status} onValueChange={changed} onFeedback={sent} /></>;
  await render(view('idle')); expect(chosen()).toEqual(['3']); await click(send()); expect(sent.mock.calls).toEqual([[value]]); send().focus(); const button = send();
  await render(view('loading')); expect(send()).toBe(button); expect(document.activeElement).toBe(button); expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]);
  expect($('.hw-rating').getAttribute('data-hw-readonly')).toBe('true'); expect(comment().readOnly).toBe(true); for (const control of [stars()[0]!, boxes()[1]!, button]) await click(control);
  expect(chosen()).toEqual(['3']); expect(boxes().map(box => box.checked)).toEqual([true, false]); expect(changed).not.toHaveBeenCalled(); expect(sent).toHaveBeenCalledTimes(1);
  await render(view('error')); expect(send().nextElementSibling!.outerHTML).toBe('<p class="hw-error" role="alert">Your answer did not arrive.</p>'); expect(document.activeElement).toBe(send());
  await render(view('success')); expect(section().firstElementChild).toBe(thanks()); expect(document.activeElement).toBe(thanks()); expect([...section().children].map(part => part.className)).toEqual(['hw-feedback-success', '', 'hw-rating-feedback-summary']); expect(section().hasAttribute('aria-labelledby')).toBe(false);
  // The next answer starts at the star that was chosen, where Tab would go too.
  await render(view('idle')); expect(document.activeElement).toBe(stars()[2]); expect(comment().value).toBe('Fine');
  $('#other').focus(); await render(view('success')); expect(document.activeElement).toBe($('#other')); expect($('[role=status]').contains(thanks())).toBe(true);
});

it('[RATINGFEEDBACK-04] a form reset brings the answer of the start back, reports it once and takes the thanks away', async () => {
  const changed = vi.fn(), start = { rating: 2, comment: 'Start', reasons: ['slow'] }; await render(<form><RatingFeedback {...texts} getReasons={getReasons} name="stars" defaultValue={start} onValueChange={changed} /></form>);
  await click(stars()[4]!); await type('Other'); expect(new FormData($('form')).get('stars')).toBe('5'); changed.mockClear(); await resetForm();
  expect(changed.mock.calls).toEqual([[start]]); expect(chosen()).toEqual(['2']); expect(comment().value).toBe('Start'); expect(boxes().map(box => box.checked)).toEqual([true, false]);
  await click(send()); expect(thanks()).not.toBeNull(); changed.mockClear(); await resetForm(); expect(thanks()).toBeNull(); expect(chosen()).toEqual(['2']); expect(changed).not.toHaveBeenCalled();
});

it('[RATINGFEEDBACK-05] a value that the application keeps is the one that is shown, and disabled closes every control', async () => {
  const asked = vi.fn(), held: RatingFeedbackValue = { rating: 0, comment: '' }; await render(<RatingFeedback {...texts} value={held} onValueChange={asked} />);
  await click(stars()[3]!); expect(asked.mock.calls).toEqual([[{ rating: 4, comment: '' }]]); expect(chosen()).toEqual([]); expect(step()).toBeNull();
  await render(<RatingFeedback {...texts} value={{ rating: 4, comment: '' }} disabled onValueChange={asked} />); expect(chosen()).toEqual(['4']); expect([$<HTMLFieldSetElement>('.hw-rating').disabled, comment().disabled, send().disabled]).toEqual([true, true, true]);
});

it('[NAME-02] an aria-label of the application names the section, and the level of the heading is that of the page', async () => {
  await render(<RatingFeedback {...texts} aria-label="Your opinion" headingLevel={3} />); expect([section().getAttribute('aria-label'), section().hasAttribute('aria-labelledby')]).toEqual(['Your opinion', false]); expect($('h3').textContent).toBe(texts.label);
});

it('[TEXT-01] each missing text is reported once under the name of the component, and the common ones come from the page as well', async () => {
  await render(<RatingFeedback {...({} as RatingFeedbackProps)} getReasons={getReasons} defaultValue={{ rating: 1, comment: '' }} />); await render(<RatingFeedback {...({} as RatingFeedbackProps)} getReasons={getReasons} defaultValue={{ rating: 1, comment: '' }} />);
  expect(warnings().sort()).toEqual(['commentLabel', 'getRatingLabel', 'label', 'reasonsLabel', 'submitLabel', 'successMessage'].map(name => `RatingFeedback.${name}`)); expect($('h2')).toBeNull(); expect($('legend')?.textContent ?? '').toBe('');
  resetTextWarnings(); warn.mockClear();
  await render(<HawiyahProvider texts={{ getRatingLabel: '{value} of {max}', commentLabel: 'More', submitLabel: 'Go' }}><RatingFeedback key="page" label="Rate" successMessage="Thanks" defaultValue={{ rating: 1, comment: '' }} /></HawiyahProvider>);
  expect(warnings()).toEqual([]); expect(stars()[0]!.getAttribute('aria-label')).toBe('1 of 5'); expect(send().textContent).toBe('Go');
});

it('[SSR-01] the server prints the question, a chosen answer and the thanks as the first render of the browser does', async () => {
  const node = <><RatingFeedback {...texts} /><RatingFeedback {...texts} getReasons={getReasons} defaultValue={{ rating: 2, comment: 'Slow', reasons: ['slow'] }} status="error" /><RatingFeedback {...texts} status="success" /></>;
  const html = renderToString(node); expect(html.match(/<section class="hw-rating-feedback"/g)).toHaveLength(3); expect(html.match(/hw-rating-feedback-comment/g)).toHaveLength(1); expect(html.match(/hw-feedback-success/g)).toHaveLength(1);
  await act(async () => root.unmount()); container.innerHTML = html; const errors = vi.fn(); await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(document.activeElement).toBe(document.body);
});
