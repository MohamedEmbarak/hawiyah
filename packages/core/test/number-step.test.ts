import { afterEach, describe, expect, it } from 'vitest';
import { isNumberStepLimit, stepNumberInput } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); });
const field = (attributes: string) => {
  document.body.innerHTML = `<form><fieldset><input type="number" ${attributes}></fieldset></form>`;
  const input = document.querySelector('input')!, events: string[] = [];
  for (const type of ['input', 'change']) document.querySelector('form')!.addEventListener(type, () => events.push(`${type}:${input.value}`));
  return { input, events };
};

describe('isNumberStepLimit', () => {
  it('[nf-step-limit] is a limit at a bound, past it, and where the next allowed value would pass it', () => {
    expect(isNumberStepLimit(5, 'up', { max: 5 })).toBe(true); expect(isNumberStepLimit(6, 'up', { max: '5' })).toBe(true); expect(isNumberStepLimit(4, 'up', { max: 5 })).toBe(false);
    expect(isNumberStepLimit(1, 'down', { min: 1 })).toBe(true); expect(isNumberStepLimit(2, 'down', { min: 1 })).toBe(false);
    // 1, 4, 7, 10: there is no allowed value between 10 and the maximum of 12.
    expect(isNumberStepLimit(10, 'up', { min: 1, max: 12, step: 3 })).toBe(true); expect(isNumberStepLimit(7, 'up', { min: 1, max: 12, step: 3 })).toBe(false);
  });
  it('has no limit without a bound, and none on an empty field', () => {
    expect(isNumberStepLimit(1e9, 'up')).toBe(false); expect(isNumberStepLimit(5, 'up', { max: '' })).toBe(false); expect(isNumberStepLimit(5, 'up', { max: null })).toBe(false);
    for (const empty of [null, undefined, NaN]) expect(isNumberStepLimit(empty, 'down', { min: 0, max: 0 })).toBe(false);
  });
  it('compares decimals as written, and only the bounds for step="any"', () => {
    expect(isNumberStepLimit(0.2, 'up', { min: 0, max: 0.3, step: 0.1 })).toBe(false); expect(isNumberStepLimit(0.3, 'up', { min: 0, max: 0.3, step: 0.1 })).toBe(true);
    expect(isNumberStepLimit(0.5, 'up', { max: 1, step: 'any' })).toBe(false); expect(isNumberStepLimit(1, 'up', { max: 1, step: 'any' })).toBe(true);
  });
});

describe('stepNumberInput', () => {
  it('[nf-step-change] steps as the native input does and reports input, then change', () => {
    const { input, events } = field('value="2" step="0.5"');
    expect(stepNumberInput(input, 'up')).toBe(true); expect(input.value).toBe('2.5'); expect(stepNumberInput(input, 'down')).toBe(true); expect(input.value).toBe('2');
    expect(events).toEqual(['input:2.5', 'change:2.5', 'input:2', 'change:2']);
  });
  it('[nf-step-empty] starts from min, or from 0, within the maximum', () => {
    for (const [attributes, expected] of [['', '0'], ['min="4"', '4'], ['min="-3"', '-3'], ['max="-2"', '-2'], ['max="9"', '0']] as const) for (const direction of ['up', 'down'] as const) {
      const { input, events } = field(attributes); stepNumberInput(input, direction);
      expect(input.value, `${attributes} ${direction}`).toBe(expected); expect(events).toHaveLength(2);
    }
  });
  it('[nf-step-limit] changes and reports nothing at a limit', () => {
    const { input, events } = field('value="5" max="5"');
    expect(stepNumberInput(input, 'up')).toBe(false); expect(input.value).toBe('5'); expect(events).toEqual([]);
  });
  it('[nf-step-unavailable] does nothing on a disabled, inherited-disabled or read-only input', () => {
    for (const attributes of ['disabled', 'readonly', 'aria-disabled="true"']) { const { input, events } = field(`value="1" ${attributes}`); expect(stepNumberInput(input, 'up'), attributes).toBe(false); expect(input.value).toBe('1'); expect(events).toEqual([]); }
    const { input } = field('value="1"'); document.querySelector('fieldset')!.disabled = true; expect(stepNumberInput(input, 'up')).toBe(false); expect(input.value).toBe('1');
  });
  it('moves step="any" by 1 and stays inside the bounds', () => {
    const { input } = field('value="0.5" step="any" max="2"');
    stepNumberInput(input, 'up'); expect(input.value).toBe('1.5'); stepNumberInput(input, 'up'); expect(input.value).toBe('2'); expect(stepNumberInput(input, 'up')).toBe(false);
  });
});
