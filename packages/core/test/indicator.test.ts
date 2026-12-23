// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkIndicatorLabel, getIndicatorText } from '../src/indicator.js';
import { resetTextWarnings } from '../src/text.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

it('[INDICATOR-01] the mark shows the number, the maximum with a plus sign above it, a text in place of the number, and a dot as the empty text', () => {
  expect([1, 99, 100, 2500].map(count => getIndicatorText({ count }))).toEqual(['1', '99', '99+', '99+']);
  expect(getIndicatorText({ count: 10, max: 9 })).toBe('9+'); expect(getIndicatorText({ count: 3, content: '٣' })).toBe('٣'); expect(getIndicatorText({ content: 'New' })).toBe('New');
  expect(getIndicatorText({ dot: true })).toBe(''); expect(getIndicatorText({ dot: true, count: 3 })).toBe('');
});

it('[INDICATOR-02] zero, no number and a number that is none show nothing, unless the application asks for zero', () => {
  for (const nothing of [{}, { count: 0 }, { count: null }, { count: -1 }, { count: Number.NaN }, { content: '' }, { count: 0, content: '٠' }, { count: 0, dot: true }]) expect(getIndicatorText(nothing), JSON.stringify(nothing)).toBeUndefined();
  expect([getIndicatorText({ count: 0, showZero: true }), getIndicatorText({ count: 0, showZero: true, content: '٠' }), getIndicatorText({ count: -1, showZero: true })]).toEqual(['0', '٠', undefined]);
});

it('[INDICATOR-03] a dot without words is reported once, but not where the name of a control says what it means', () => {
  document.body.innerHTML = '<a href="/messages"><i></i></a><i><button>Messages, 3 new</button></i><div role="tab"><i></i></div>';
  for (const mark of document.querySelectorAll('i')) checkIndicatorLabel('Indicator', mark);
  expect(warn).not.toHaveBeenCalled();
  document.body.innerHTML = '<i><b>SA</b></i>'; for (let time = 0; time < 2; time++) checkIndicatorLabel('Indicator', document.querySelector('i')!);
  expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toContain('Indicator requires "label" when dot is true and stands on no button or link');
});
