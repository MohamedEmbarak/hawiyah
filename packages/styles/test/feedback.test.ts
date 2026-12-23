import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';
import { palette } from './look';

const feedback = sheet('feedback.css');
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const narrow = palette('dga', 'light', ['(max-width: 39.999rem)']), forced = palette('dga', 'light', ['(forced-colors: active)']);
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
afterEach(() => { document.body.replaceChildren(); });

it('[feedback-step] the step after the answer has its own rule, and hidden wins without the guard of foundations.css', () => {
  const step = (hidden: string) => show(`<div class="hw-feedback"><p>Was this page helpful?</p><div class="hw-feedback-comment" ${hidden}><textarea></textarea></div></div>`, '.hw-feedback-comment');
  expect(cascade(feedback, step(''), 'display')).toBe('grid');
  expect(cascade(feedback, step('hidden'), 'display')).toBe('none');
});
it('[feedback-step] gives no display to what the application writes into the component', () => {
  expect(cascade(feedback, show('<div class="hw-feedback"><div id="own" hidden>1,284 answers</div></div>', '#own'), 'display')).toBeUndefined();
});

const answer = (pressed: boolean, more = '') => show(`<div class="hw-feedback"><p>Was this page helpful?</p><div class="hw-feedback-actions"><button class="hw-button" data-variant="secondary" data-size="md" aria-pressed="${pressed}" ${more}>Yes</button></div><div class="hw-feedback-comment"><button class="hw-button" data-variant="primary" data-size="md">Send</button></div><div role="status"></div></div>`, '.hw-feedback-actions > button');

it.each(palettes)('[FEEDBACK-14] $name: the chosen answer has the fill, the text and the edge of a pressed button and no outline', ({ style, ratio, token, distance }) => {
  const chosen = answer(true), [fill, text, edge] = ['background-color', 'color', 'border-color'].map(property => style(chosen, property));
  expect([fill, text, edge]).toEqual(['color-primary-subtle', 'color-primary-text', 'color-primary'].map(token)); expect(style(chosen, 'outline-style')).toBe('');
  expect(ratio(text!, fill)).toBeGreaterThanOrEqual(4.5); expect(ratio(edge!, token('color-canvas'))).toBeGreaterThanOrEqual(3);
  for (const state of ['data-is="hover"', 'data-is="active hover"']) { const pointed = answer(true, state); expect(style(pointed, 'background-color'), state).toBe(token('color-primary-subtle-hover')); expect(ratio(style(pointed, 'color'), style(pointed, 'background-color')), state).toBeGreaterThanOrEqual(4.5); }
  // Focus adds its ring to the look of the chosen answer, and an answer that cannot be changed still shows which one it is.
  const focused = answer(true, 'data-is="focus-visible"'); expect(style(focused, 'outline-style')).toBe('solid'); expect(style(focused, 'border-color')).toBe(edge);
  for (const off of ['disabled', 'aria-disabled="true"']) { const fills = [true, false].map(pressed => style(answer(pressed, off), 'background-color')); expect(distance(fills[0]!, fills[1]!), off).toBeGreaterThan(3.9); expect(style(answer(true, off), 'border-color'), off).toBe(token('color-border')); }
});
it('[FEEDBACK-14] forced colours fill the chosen answer with the selection colours, and mark it by a line while it cannot be changed', () => {
  const chosen = answer(true); expect(['background-color', 'color', 'border-color'].map(property => forced.style(chosen, property))).toEqual(['Highlight', 'HighlightText', 'Highlight']);
  expect(forced.style(answer(false), 'background-color')).not.toBe('Highlight');
  const off = answer(true, 'aria-disabled="true"'); expect(forced.style(off, 'outline-color')).toBe('GrayText'); expect(forced.style(answer(false, 'aria-disabled="true"'), 'outline-style')).toBe('');
  expect(forced.style(answer(true, 'aria-disabled="true" data-is="focus-visible"'), 'outline-color')).toBe('Highlight');
});
it('[FEEDBACK-14] the question is as large as the labels below it, the button that sends keeps its width from 40rem on and the silent status takes no room', () => {
  const [wide] = palettes, question = () => show(answer(true).closest('.hw-feedback')!.outerHTML, 'p'), send = () => show(answer(true).closest('.hw-feedback')!.outerHTML, '.hw-feedback-comment > button'), status = (text: string) => show(`<div class="hw-feedback"><div role="status">${text}</div></div>`, '[role=status]');
  expect([wide!.style(question(), 'font-size'), wide!.style(question(), 'font-weight')]).toEqual([wide!.token('text-md'), wide!.token('weight-semibold')]);
  expect(wide!.style(send(), 'justify-self')).toBe('start'); expect(narrow.style(send(), 'justify-self')).toBe('stretch');
  expect(wide!.style(status(''), 'position')).toBe('absolute'); expect(wide!.style(status('Thank you'), 'position')).toBe('');
});
