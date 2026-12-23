import { expect, it } from 'vitest';
import { keepReasons, sameAnswer } from '../src/internal.js';

const offered = [{ value: 'quick' }, { value: 'slow' }, { value: 'clear' }];

it('[ANSWER-01] another answer keeps the chosen reasons that it offers too, in the order of its list', () => {
  expect(keepReasons(offered, ['slow', 'old', 'quick'])).toEqual(['quick', 'slow']);
  expect([keepReasons(offered, undefined), keepReasons(undefined, ['slow']), keepReasons([], ['slow'])]).toEqual([[], [], []]);
});

it('[ANSWER-02] two answers are the same by what they say: no list of reasons is an empty one, and the order of the names says nothing', () => {
  const answer = { rating: 2, comment: 'Slow', reasons: ['slow'] };
  expect(sameAnswer(answer, { reasons: ['slow'], comment: 'Slow', rating: 2 })).toBe(true); expect(sameAnswer<object>({ helpful: null, comment: '' }, { helpful: null, comment: '', reasons: [] })).toBe(true);
  for (const other of [{ ...answer, rating: 3 }, { ...answer, comment: '' }, { ...answer, reasons: ['slow', 'clear'] }, { ...answer, reasons: [] }, { rating: 2, comment: 'Slow' }]) expect(sameAnswer<object>(answer, other), JSON.stringify(other)).toBe(false);
});
