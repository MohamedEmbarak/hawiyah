import { afterEach, expect, it } from 'vitest';
import { setCheckboxGroupValidity } from '../src/checkbox-group.js';

afterEach(() => document.body.replaceChildren());
function boxes(html: string): HTMLInputElement[] { document.body.innerHTML = `<form><fieldset>${html}</fieldset></form>`; return [...document.querySelectorAll('input')]; }
const messages = (inputs: HTMLInputElement[]) => inputs.map(input => input.validity.customError ? input.validationMessage : '');

it('[cg-core-first] the first enabled checkbox holds the message while none is checked, and nobody once one is', () => {
  const inputs = boxes('<input type="checkbox" disabled><input type="checkbox"><input type="checkbox">'); const form = document.querySelector('form')!;
  setCheckboxGroupValidity(inputs, 'Choose one'); expect(messages(inputs)).toEqual(['', 'Choose one', '']); expect(form.checkValidity()).toBe(false);
  inputs[2]!.checked = true; setCheckboxGroupValidity(inputs, 'Choose one'); expect(messages(inputs)).toEqual(['', '', '']); expect(form.checkValidity()).toBe(true);
});
it('[cg-core-disabled] a checked checkbox that is disabled does not meet the rule, because it is not submitted', () => {
  const inputs = boxes('<input type="checkbox" checked disabled><input type="checkbox">');
  setCheckboxGroupValidity(inputs, 'Choose one'); expect(messages(inputs)).toEqual(['', 'Choose one']);
});
it('[cg-core-moves] the message moves with the first enabled checkbox', () => {
  const inputs = boxes('<input type="checkbox"><input type="checkbox">'); setCheckboxGroupValidity(inputs, 'Choose one');
  inputs[0]!.disabled = true; setCheckboxGroupValidity(inputs, 'Choose one'); expect(messages(inputs)).toEqual(['', 'Choose one']);
  inputs[1]!.disabled = true; setCheckboxGroupValidity(inputs, 'Choose one'); expect(messages(inputs)).toEqual(['', '']);
});
it('[cg-core-outer] a disabled fieldset around the group blocks nothing, and the rule holds as soon as it is enabled', () => {
  const inputs = boxes('<input type="checkbox" disabled><input type="checkbox"><input type="checkbox">'), form = document.querySelector('form')!, fieldset = document.querySelector('fieldset')!;
  fieldset.disabled = true; setCheckboxGroupValidity(inputs, 'Choose one'); expect(form.checkValidity()).toBe(true); fieldset.disabled = false; expect(form.checkValidity()).toBe(false); expect(messages(inputs)).toEqual(['', 'Choose one', '']);
  inputs[2]!.checked = true; fieldset.disabled = true; setCheckboxGroupValidity(inputs, 'Choose one'); fieldset.disabled = false; expect(form.checkValidity()).toBe(true);
});
it('[cg-core-lift] an empty message lifts the rule', () => {
  const inputs = boxes('<input type="checkbox">'); setCheckboxGroupValidity(inputs, 'Choose one'); setCheckboxGroupValidity(inputs, ''); expect(messages(inputs)).toEqual(['']);
});
it('[cg-core-server] leaves a DOM without constraint validation alone', () => {
  const input = { checked: false } as HTMLInputElement; expect(() => setCheckboxGroupValidity([input], 'Choose one')).not.toThrow(); expect(input).toEqual({ checked: false });
});
