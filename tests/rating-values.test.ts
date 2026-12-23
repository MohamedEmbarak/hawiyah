import { afterEach, expect, it, vi } from 'vitest';
import { normalizeRatingMax, normalizeRatingStep, normalizeRatingValue, observeRatingPointer } from '../packages/core/src/rating';

afterEach(() => document.body.replaceChildren());

it('bounds rating capacity and recovers from nonfinite data without allocating unbounded stars', () => {
  expect(normalizeRatingMax()).toBe(5);
  for (const value of [NaN, Infinity, -Infinity]) expect(normalizeRatingMax(value)).toBe(5);
  expect(normalizeRatingMax(-10)).toBe(1);
  expect(normalizeRatingMax(4.9)).toBe(4);
  expect(normalizeRatingMax(500000)).toBe(20);
});
it('preserves fractional scores while rejecting invalid and out-of-range values', () => {
  expect(normalizeRatingValue(3.5, 5)).toBe(3.5);
  expect(normalizeRatingValue(0.25, 5)).toBe(.25);
  expect(normalizeRatingValue(7, 5)).toBe(5);
  expect(normalizeRatingValue(-2, 5)).toBe(0);
  for (const value of [NaN, Infinity, -Infinity]) expect(normalizeRatingValue(value, 5)).toBe(0);
});
it('[rating-half] rounds an answer down to a whole or a half star, and knows no other step', () => {
  expect([3.9, 3.5, 0.4, 7, -2, NaN].map(value => normalizeRatingStep(value, 5))).toEqual([3, 3, 0, 5, 0, 0]);
  expect([3.9, 3.5, 3.49, 0.4, 0.5, 7, NaN].map(value => normalizeRatingStep(value, 5, 0.5))).toEqual([3.5, 3.5, 3, 0, 0.5, 5, 0]);
  expect([0.1, 0, NaN, 2].map(step => normalizeRatingStep(3.9, 5, step))).toEqual([3, 3, 3, 3]);
});
it('[rating-text] follows the star under a mouse, once for each, and neither a finger nor a fixed rating', () => {
  document.body.innerHTML = '<fieldset><legend>Service</legend>' + [1, 2].map(value => `<label><input type="radio" value="${value}"><span></span></label>`).join('') + '<p>Hint</p></fieldset>';
  const root = document.querySelector('fieldset')!, [first, second] = root.querySelectorAll('span'), inputs = [...root.querySelectorAll('input')], report = vi.fn<(value?: number) => void>(), observer = observeRatingPointer(root, report);
  const over = (target: Element, pointerType = 'mouse') => target.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType })), calls = () => report.mock.calls.splice(0).map(([value]) => value);
  over(first!); over(inputs[0]!); over(second!); expect(calls()).toEqual([1, 2]); over(root.querySelector('p')!); over(root); expect(calls()).toEqual([undefined]);
  over(first!, 'pen'); root.dispatchEvent(new PointerEvent('pointerleave')); expect(calls()).toEqual([1, undefined]); over(second!, 'touch'); expect(calls()).toEqual([]);
  inputs[1]!.setAttribute('aria-disabled', 'true'); over(second!); inputs[0]!.disabled = true; over(first!); expect(calls()).toEqual([]); inputs[0]!.disabled = false; observer.destroy(); over(first!); expect(calls()).toEqual([]);
});
