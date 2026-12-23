import { afterEach, expect, it, vi } from 'vitest';
import { createRating, enhance } from '../src/index.js';
afterEach(() => document.body.replaceChildren());
function mount(readonly = false) {
  document.body.innerHTML = `<form><fieldset class="hw-rating" data-hw="rating" data-hw-readonly="${readonly}"><legend>Rating</legend>${[1,2,3,4,5].map(value => `<label><input type="radio" name="rating" value="${value}" ${value === 3 ? 'checked' : ''} required><span aria-hidden="true"></span></label>`).join('')}</fieldset></form>`;
  return { form: document.querySelector('form')!, fieldset: document.querySelector('fieldset')!, inputs: [...document.querySelectorAll('input')] };
}
it('keeps one native form value, reset state and change callbacks', async () => {
  const { form, fieldset, inputs } = mount(); const changed = vi.fn(); const controller = createRating(fieldset, { onValueChange: changed });
  inputs[4]!.click(); expect(controller.value).toBe(5); expect(changed).toHaveBeenLastCalledWith(5);
  expect(new FormData(form).getAll('rating')).toEqual(['5']);
  form.reset(); await Promise.resolve(); expect(controller.value).toBe(3); expect(new FormData(form).getAll('rating')).toEqual(['3']);
  fieldset.disabled = true; inputs[0]!.click(); expect(controller.value).toBe(3); expect(new FormData(form).getAll('rating')).toEqual([]);
  controller.destroy();
});
it('enhances readonly without removing focus or trapping Tab and restores markup on cleanup', () => {
  const { form, fieldset, inputs } = mount(true); const before = fieldset.outerHTML; const cleanup = enhance(fieldset);
  inputs[2]!.focus(); expect(document.activeElement).toBe(inputs[2]); inputs[4]!.click();
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ']) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); inputs[2]!.dispatchEvent(event); expect(event.defaultPrevented).toBe(true);
  }
  const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }); inputs[2]!.dispatchEvent(tab); expect(tab.defaultPrevented).toBe(false);
  expect(new FormData(form).getAll('rating')).toEqual(['3']); cleanup(); expect(fieldset.outerHTML).toBe(before);
});

const over = (target: Element, pointerType = 'mouse') => target.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType }));
function mountHalves(attributes = '') {
  document.body.innerHTML = `<form><fieldset class="hw-field hw-rating" data-hw="rating" ${attributes}><legend>Rating</legend>${[1, 2].map(star => `<span class="hw-rating-item">${[star - 0.5, star].map((value, index) => `<label data-half="${index ? 'end' : 'start'}"><input type="radio" name="rating" value="${value}" aria-label="${value} of 2" ${value === 1.5 ? 'checked' : ''}><span aria-hidden="true"></span></label>`).join('')}</span>`).join('')}<span class="hw-rating-text" aria-hidden="true">Before</span></fieldset></form>`;
  const root = document.querySelector('fieldset')!; return { form: document.querySelector('form')!, root, inputs: [...root.querySelectorAll('input')], word: root.querySelector('.hw-rating-text')! };
}
it('[rating-half] reads half stars from the markup', () => {
  const { form, root, inputs } = mountHalves(), changed = vi.fn(), controller = createRating(root, { onValueChange: changed });
  expect(controller.value).toBe(1.5); inputs[3]!.click(); inputs[0]!.click(); expect(changed.mock.calls).toEqual([[2], [0.5]]); expect(new FormData(form).getAll('rating')).toEqual(['0.5']); controller.destroy();
});
it('[rating-text] writes the word for the star under the pointer, else for the answer, from the option or the markup', async () => {
  const { form, root, inputs, word } = mountHalves('data-hw-value-messages=\'["Bad", "Poor", "Good", "Excellent"]\''), before = root.outerHTML, stop = enhance(form);
  expect(word.textContent).toBe('Good'); over(inputs[0]!); expect(word.textContent).toBe('Bad'); over(inputs[3]!); expect(word.textContent).toBe('Excellent'); over(inputs[1]!, 'touch'); expect(word.textContent).toBe('Good');
  over(inputs[3]!); root.dispatchEvent(new PointerEvent('pointerleave')); expect(word.textContent).toBe('Good');
  inputs[1]!.click(); expect(word.textContent).toBe('Poor'); form.reset(); await Promise.resolve(); expect(word.textContent).toBe('Good');
  over(inputs[3]!); root.dataset.hwReadonly = 'true'; await Promise.resolve(); expect(word.textContent).toBe('Good'); delete root.dataset.hwReadonly; stop(); expect(root.outerHTML).toBe(before);
  const controller = createRating(root, { getValueMessage: (value, max) => `${value} of ${max}` }); expect(word.textContent).toBe('1.5 of 2'); controller.destroy(); expect(word.textContent).toBe('Before');
});
it('[rating-text] is empty without an answer, and says what is wrong with the markup', () => {
  const { root, inputs, word } = mountHalves(), warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  inputs[2]!.checked = false; const controller = createRating(root, { getValueMessage: String }); expect(word.textContent).toBe(''); controller.destroy();
  root.dataset.hwValueMessages = '["Bad", "Poor"]'; createRating(root).destroy(); expect(warn.mock.calls.flat().join()).toContain('2 words for 4 radios'); warn.mockRestore();
  word.remove(); expect(() => createRating(root, { getValueMessage: String })).toThrow('.hw-rating-text');
});
