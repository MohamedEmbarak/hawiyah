// RatingFeedback: the stars, the step they open, and what is reported. The ids are those of the other adapters.
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

type Status = 'idle' | 'loading' | 'error' | 'success';
interface Value { rating: number; comment: string; reasons?: string[] }
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!, $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const slow = { value: 'slow', label: 'It took too long' }, unclear = { value: 'unclear', label: 'A step was not clear' }, quick = { value: 'quick', label: 'It was quick' };
const functions = { getReasons: (rating: number) => rating <= 2 ? [slow, unclear] : rating === 3 ? [quick, slow] : [], starLabel: (value: number, max: number) => `${value} of ${max} stars` };
const texts = 'label="How would you rate this service?" [getRatingLabel]="starLabel" commentLabel="Tell us more" submitLabel="Send" successMessage="Thank you" reasonsLabel="What was the reason?" loadingMessage="Sending your answer" errorMessage="Your answer did not arrive."';
const stars = () => $$<HTMLInputElement>('.hw-rating input[type=radio]'), chosen = () => stars().filter(star => star.checked).map(star => star.value);
/** The name of a star: an aria-label, or a text that only a screen reader finds. */
const starNames = () => stars().map(star => star.getAttribute('aria-label') ?? star.parentElement!.querySelector('.hw-sr-only')!.textContent);
const boxes = () => $$<HTMLInputElement>('.hw-feedback-reasons input'), comment = () => $<HTMLTextAreaElement>('textarea'), send = () => $<HTMLButtonElement>('.hw-rating-feedback-comment > button');
const step = () => $('.hw-rating-feedback-comment'), thanks = () => $('.hw-feedback-success'), section = () => $('.hw-rating-feedback');
const type = (value: string) => { comment().value = value; comment().dispatchEvent(new Event('input', { bubbles: true })); };
const resetForm = async (update: () => void) => { $<HTMLFormElement>('form').reset(); await new Promise(done => setTimeout(done, 40)); update(); };

it('[RATINGFEEDBACK-01] the question is the heading of the section and the name of the stars, the description describes them, and the numbers of others are no part of the answer', () => {
  const warnings = missingTextWarnings();
  page(`<hw-rating-feedback id="rate" ${texts} description="Your answer is not published."><hw-rating-display hwRatingFeedbackSummary [value]="4.2" [showValue]="false" getValueLabel="Rated 4.2 of 5" /><span hwRatingFeedbackSummary>4.2 of 5, 1,284 votes</span><p id="own">Own</p></hw-rating-feedback>`, functions);
  const [live, heading, description, summary, group, own] = [...section().children];
  expect([section().localName, section().getAttribute('aria-labelledby')]).toEqual(['section', 'rate-title']); expect(markup(heading!)).toBe('<h2 id="rate-title">How would you rate this service?</h2>');
  expect(markup(live!)).toBe('<div role="status"></div>'); expect(markup(description!)).toBe('<p class="hw-rating-feedback-description" id="rate-description">Your answer is not published.</p>');
  expect(summary!.className).toBe('hw-rating-feedback-summary'); expect(summary!.textContent).toContain('4.2 of 5, 1,284 votes'); expect(group!.contains(summary!)).toBe(false); expect(own!.id).toBe('own');
  const fieldset = group!.querySelector('fieldset.hw-rating')!; expect(group!.localName).toBe('hw-rating'); expect(fieldset.querySelector('legend')!.textContent).toBe('How would you rate this service?'); expect(fieldset.getAttribute('aria-describedby')).toBe('rate-description');
  expect(starNames()).toEqual([1, 2, 3, 4, 5].map(value => `${value} of 5 stars`)); expect(chosen()).toEqual([]); expect(step()).toBeNull(); expect(section().hasAttribute('data-status')).toBe(false); expect(warnings).toEqual([]);
});

it('[RATINGFEEDBACK-02] the first star opens the step and keeps the focus, another star changes the reasons and keeps the comment, and only the button sends', () => {
  const { state, update } = page(`<hw-rating-feedback ${texts} [getReasons]="getReasons" [max]="4" (valueChange)="values.push($event)" (feedback)="sent.push($event)" />`, { ...functions, values: [] as Value[], sent: [] as Value[] });
  const press = (element: HTMLElement) => { element.click(); update(); };
  expect(stars()).toHaveLength(4); stars()[1]!.focus(); press(stars()[1]!); expect(document.activeElement).toBe(stars()[1]);
  expect(state.values).toEqual([{ rating: 2, comment: '', reasons: [] }]); expect([...step().children].map(part => part.className || part.localName)).toEqual(['hw-field hw-feedback-reasons', 'hw-textarea', 'hw-button']); expect(boxes().map(box => box.value)).toEqual(['slow', 'unclear']);
  press(boxes()[1]!); press(boxes()[0]!); type('Two days'); update(); expect(state.values.at(-1)).toEqual({ rating: 2, comment: 'Two days', reasons: ['slow', 'unclear'] });
  press(stars()[2]!); expect(state.values.at(-1)).toEqual({ rating: 3, comment: 'Two days', reasons: ['slow'] }); expect(boxes().map(box => [box.value, box.checked])).toEqual([['quick', false], ['slow', true]]); expect(comment().value).toBe('Two days');
  press(stars()[3]!); expect(state.values.at(-1)).toEqual({ rating: 4, comment: 'Two days', reasons: [] }); expect($('.hw-feedback-reasons')).toBeNull();
  press(stars()[3]!); expect(state.values).toHaveLength(6); expect(state.sent).toEqual([]);
  press(send()); expect(state.sent).toEqual([{ rating: 4, comment: 'Two days', reasons: [] }]); expect(section().dataset['status']).toBe('success');
});

it('[RATINGFEEDBACK-03] on its way nothing changes and nothing counts twice; the thanks replace the question, the stars and the step, and the numbers of others stay', () => {
  const value = { rating: 3, comment: 'Fine', reasons: ['quick'] };
  const { state, update } = page(`<button id="other">Other</button><hw-rating-feedback ${texts} [getReasons]="getReasons" description="Not published" [value]="value" [status]="status" (valueChange)="values.push($event)" (feedback)="sent.push($event)"><span hwRatingFeedbackSummary>4.2 of 5</span></hw-rating-feedback>`, { ...functions, value, status: 'idle' as Status, values: [] as Value[], sent: [] as Value[] });
  expect(chosen()).toEqual(['3']); send().click(); update(); expect(state.sent).toEqual([value]); send().focus(); const button = send();
  update({ status: 'loading' }); expect(send()).toBe(button); expect(document.activeElement).toBe(button); expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]);
  expect($('.hw-rating').getAttribute('data-hw-readonly')).toBe('true'); expect(comment().readOnly).toBe(true); for (const control of [stars()[0]!, boxes()[1]!, button]) { control.click(); update(); }
  expect(chosen()).toEqual(['3']); expect(boxes().map(box => box.checked)).toEqual([true, false]); expect(state.values).toEqual([]); expect(state.sent).toHaveLength(1);
  update({ status: 'error' }); expect(markup(send().nextElementSibling!)).toBe('<p class="hw-error" role="alert">Your answer did not arrive.</p>'); expect(document.activeElement).toBe(send());
  update({ status: 'success' }); expect(section().firstElementChild).toBe(thanks()); expect(document.activeElement).toBe(thanks()); expect([...section().children].map(part => part.className)).toEqual(['hw-feedback-success', '', 'hw-rating-feedback-summary']); expect(section().hasAttribute('aria-labelledby')).toBe(false);
  // The next answer starts at the star that was chosen, where Tab would go too.
  update({ status: 'idle' }); expect(document.activeElement).toBe(stars()[2]); expect(comment().value).toBe('Fine');
  $('#other').focus(); update({ status: 'success' }); expect(document.activeElement).toBe($('#other')); expect($('[role=status]').contains(thanks())).toBe(true);
});

it('[RATINGFEEDBACK-04] a form reset brings the answer of the start back, reports it once and takes the thanks away', async () => {
  const start = { rating: 2, comment: 'Start', reasons: ['slow'] };
  const { state, update } = page(`<form><hw-rating-feedback ${texts} [getReasons]="getReasons" name="stars" [value]="start" (valueChange)="values.push($event)" /></form>`, { ...functions, start, values: [] as Value[] });
  await new Promise(done => setTimeout(done)); stars()[4]!.click(); update(); type('Other'); update(); expect(new FormData($('form')).get('stars')).toBe('5'); state.values.length = 0; await resetForm(update);
  expect(state.values).toEqual([start]); expect(chosen()).toEqual(['2']); expect(comment().value).toBe('Start'); expect(boxes().map(box => box.checked)).toEqual([true, false]);
  send().click(); update(); expect(thanks()).not.toBeNull(); state.values.length = 0; await resetForm(update); expect(thanks()).toBeNull(); expect(chosen()).toEqual(['2']); expect(state.values).toEqual([]);
  // Stars and comment that came back with the question hold no start of their own, so the reset still brings the one of the component.
  stars()[3]!.click(); update(); type('New'); update(); state.values.length = 0; await resetForm(update); expect(state.values).toEqual([start]); expect(chosen()).toEqual(['2']); expect(comment().value).toBe('Start');
});

it('[RATINGFEEDBACK-05] disabled closes every control', () => {
  page(`<hw-rating-feedback ${texts} [value]="{rating: 4, comment: ''}" disabled />`, functions); expect(chosen()).toEqual(['4']); expect([$<HTMLFieldSetElement>('.hw-rating').disabled, comment().disabled, send().disabled]).toEqual([true, true, true]);
});

it('[NAME-02] an aria-label of the application names the section, and the level of the heading is that of the page', () => {
  page(`<hw-rating-feedback ${texts} aria-label="Your opinion" [headingLevel]="3" />`, functions); expect([section().getAttribute('aria-label'), section().hasAttribute('aria-labelledby'), $('hw-rating-feedback').hasAttribute('aria-label')]).toEqual(['Your opinion', false, false]); expect($('h3').textContent).toBe('How would you rate this service?');
});

it('[TEXT-01] each missing text is reported once under the name of the component, and the common ones come from the page as well', () => {
  const warnings = missingTextWarnings(), named = () => warnings.map(warning => /^Hawiyah: ([\w-]+) requires "(\w+)"/.exec(warning)!.slice(1).join('.')).sort();
  const { update } = page(`<hw-rating-feedback label="" successMessage="" [getReasons]="getReasons" [value]="{rating: 1, comment: ''}" />`, functions); update();
  expect(named()).toEqual(['commentLabel', 'getRatingLabel', 'label', 'reasonsLabel', 'submitLabel'].map(name => `hw-rating-feedback.${name}`)); expect($('h2')).toBeNull(); expect($('legend')).toBeNull();
  TestBed.resetTestingModule(); document.body.replaceChildren(); warnings.length = 0; TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: { getRatingLabel: '{value} of {max}', commentLabel: 'More', submitLabel: 'Go' } })] });
  page(`<hw-rating-feedback label="Rate" successMessage="Thanks" [value]="{rating: 1, comment: ''}" />`); expect(warnings).toEqual([]); expect(starNames()[0]).toBe('1 of 5'); expect(send().textContent).toBe('Go');
});
