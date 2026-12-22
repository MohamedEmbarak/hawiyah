import { expect, it } from 'vitest';
import { setCheckboxGroupValidity, setOwnValidity } from '../src/internal.js';

const input = (type = 'text') => Object.assign(document.createElement('input'), { type });

it('[OWN-VALIDITY-01] an empty message lifts the rule of the component, and no validity of the application', () => {
  const field = input();
  setOwnValidity(field, 'Enter a valid date.'); expect(field.validationMessage).toBe('Enter a valid date.');
  setOwnValidity(field, ''); expect(field.validity.valid).toBe(true);
  field.setCustomValidity('Already used.'); setOwnValidity(field, ''); setOwnValidity(field, ''); expect(field.validationMessage).toBe('Already used.');
  setOwnValidity(field, 'Enter a valid date.'); setOwnValidity(field, ''); expect(field.validity.valid).toBe(true);
});

it('[OWN-VALIDITY-02] a control that is not validated is cleared too, and a DOM without constraint validation is left alone', () => {
  const field = input(); setOwnValidity(field, 'Enter a valid date.'); field.disabled = true; setOwnValidity(field, ''); field.disabled = false; expect(field.validity.valid).toBe(true);
  expect(() => { setOwnValidity(undefined, 'x'); setOwnValidity(null, ''); setOwnValidity({} as HTMLInputElement, 'x'); }).not.toThrow();
});

it('[OWN-VALIDITY-03] a checkbox group keeps the validity that the application has set on one of its inputs', () => {
  const boxes = [input('checkbox'), input('checkbox')]; boxes[1]!.setCustomValidity('Not available in your region.');
  setCheckboxGroupValidity(boxes, 'Choose one.'); setCheckboxGroupValidity(boxes, '');
  expect(boxes.map(box => box.validationMessage)).toEqual(['', 'Not available in your region.']);
});
