import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';

const feedback = sheet('feedback.css');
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
