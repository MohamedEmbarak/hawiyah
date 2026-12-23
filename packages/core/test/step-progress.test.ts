// @vitest-environment node
import { expect, it } from 'vitest';
import { getStepProgress } from '@hawiyah/core';
import { getStepProgressState } from '@hawiyah/core/internal';

it('[sp-percentage] includes the current step, is clamped to 0..100 and is 0 without steps', () => {
  expect([getStepProgress(0, 4), getStepProgress(1, 4), getStepProgress(3, 4)]).toEqual([25, 50, 100]);
  expect([getStepProgress(-1, 4), getStepProgress(-5, 4), getStepProgress(4, 4), getStepProgress(9, 4)]).toEqual([0, 0, 100, 100]);
  expect([getStepProgress(0, 0), getStepProgress(3, 0), getStepProgress(NaN, 4), getStepProgress(1, NaN)]).toEqual([0, 0, 0, 0]);
});

const steps = [{ value: 'details' }, { value: 'files' }, { value: 'review' }, { value: 'send' }];
it('[sp-state] resolves the current and the following step from current or activeIndex', () => {
  expect(getStepProgressState(steps, 'files')).toEqual({ index: 1, position: 2, total: 4, progress: 50, current: steps[1], next: steps[2] });
  expect(getStepProgressState(steps, 'files', 3)).toEqual({ index: 3, position: 4, total: 4, progress: 100, current: steps[3], next: undefined });
  for (const state of [getStepProgressState(steps), getStepProgressState(steps, 'unknown'), getStepProgressState(steps, undefined, 1.5)]) expect(state).toEqual({ index: -1, position: 0, total: 4, progress: 0, current: undefined, next: steps[0] });
  expect(getStepProgressState(steps, undefined, 4)).toEqual({ index: 4, position: 4, total: 4, progress: 100, current: undefined, next: undefined });
  expect(getStepProgressState([], 'details')).toEqual({ index: -1, position: 0, total: 0, progress: 0, current: undefined, next: undefined });
});

it('[sp-status] an explicit status wins over the position, as it does in Stepper', () => {
  const marked = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'current' }, { value: 'c' }] as const;
  expect(getStepProgressState(marked, 'c')).toMatchObject({ index: 1, position: 2, current: marked[1], next: marked[2] });
  const done = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'complete' }] as const;
  expect(getStepProgressState(done, 'b')).toMatchObject({ index: 2, position: 2, progress: 100, current: undefined });
});

it('[sp-status] without a current step the place is the last step before the first open one, and no step is called current', () => {
  const between = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'complete' }, { value: 'c', status: 'upcoming' }] as const;
  expect(getStepProgressState(between)).toEqual({ index: 1, position: 2, total: 3, progress: getStepProgress(1, 3), current: undefined, next: between[2] });
  const passed = [{ value: 'a' }, { value: 'b', status: 'complete' }, { value: 'c' }] as const;
  expect(getStepProgressState(passed, 'b')).toMatchObject({ position: 2, current: undefined, next: passed[2] });
  const gap = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'upcoming' }, { value: 'c', status: 'complete' }] as const;
  expect(getStepProgressState(gap)).toMatchObject({ position: 1, current: undefined, next: gap[1] });
});
