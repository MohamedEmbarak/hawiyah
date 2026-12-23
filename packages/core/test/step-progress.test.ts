// @vitest-environment node
import { expect, it } from 'vitest';
import { getStepProgress } from '@hawiyah/core';
import { getStepControl, getStepProgressState, getStepStates, isStepChosen } from '@hawiyah/core/internal';

it('[sp-percentage] includes the current step, is clamped to 0..100 and is 0 without steps', () => {
  expect([getStepProgress(0, 4), getStepProgress(1, 4), getStepProgress(3, 4)]).toEqual([25, 50, 100]);
  expect([getStepProgress(-1, 4), getStepProgress(-5, 4), getStepProgress(4, 4), getStepProgress(9, 4)]).toEqual([0, 0, 100, 100]);
  expect([getStepProgress(0, 0), getStepProgress(3, 0), getStepProgress(NaN, 4), getStepProgress(1, NaN)]).toEqual([0, 0, 0, 0]);
});

const steps = [{ value: 'details' }, { value: 'files' }, { value: 'review' }, { value: 'send' }];
it('[sp-state] resolves the current and the following step from current or activeIndex', () => {
  expect(getStepProgressState(steps, 'files')).toEqual({ index: 1, position: 2, total: 4, complete: false, progress: 50, current: steps[1], previous: steps[0], next: steps[2] });
  expect(getStepProgressState(steps, 'files', 3)).toEqual({ index: 3, position: 4, total: 4, complete: false, progress: 100, current: steps[3], previous: steps[2], next: undefined });
  for (const state of [getStepProgressState(steps), getStepProgressState(steps, 'unknown'), getStepProgressState(steps, undefined, 1.5)]) expect(state).toEqual({ index: -1, position: 0, total: 4, complete: false, progress: 0, current: undefined, previous: undefined, next: steps[0] });
  expect(getStepProgressState(steps, undefined, 4)).toEqual({ index: 4, position: 4, total: 4, complete: true, progress: 100, current: undefined, previous: undefined, next: undefined });
  expect(getStepProgressState([], 'details')).toEqual({ index: -1, position: 0, total: 0, complete: false, progress: 0, current: undefined, previous: undefined, next: undefined });
});

it('[sp-status] an explicit status wins over the position, as it does in Stepper', () => {
  const marked = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'current' }, { value: 'c' }] as const;
  expect(getStepProgressState(marked, 'c')).toMatchObject({ index: 1, position: 2, current: marked[1], previous: marked[0], next: marked[2] });
  const done = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'complete' }] as const;
  expect(getStepProgressState(done, 'b')).toMatchObject({ index: 2, position: 2, complete: true, progress: 100, current: undefined });
});

it('[sp-status] without a current step the place is the last step before the first open one, and no step is called current', () => {
  const between = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'complete' }, { value: 'c', status: 'upcoming' }] as const;
  expect(getStepProgressState(between)).toEqual({ index: 1, position: 2, total: 3, complete: false, progress: getStepProgress(1, 3), current: undefined, previous: undefined, next: between[2] });
  const passed = [{ value: 'a' }, { value: 'b', status: 'complete' }, { value: 'c' }] as const;
  expect(getStepProgressState(passed, 'b')).toMatchObject({ position: 2, current: undefined, next: passed[2] });
  const gap = [{ value: 'a', status: 'complete' }, { value: 'b', status: 'upcoming' }, { value: 'c', status: 'complete' }] as const;
  expect(getStepProgressState(gap)).toMatchObject({ position: 1, current: undefined, next: gap[1] });
});

it('[stepper-error] a step with an error stays the current one at the place of the reader, and is not complete anywhere else', () => {
  const wrong = [{ value: 'a' }, { value: 'b', status: 'error' }, { value: 'c' }] as const, place = (current?: string) => getStepStates(wrong, current).map(({ status, current }) => current ? `${status} current` : status);
  expect(place('b')).toEqual(['complete', 'error current', 'upcoming']); expect(place('c')).toEqual(['complete', 'error', 'current current']); expect(place()).toEqual(['upcoming', 'error', 'upcoming']);
  expect(getStepProgressState(wrong, 'b')).toMatchObject({ index: 1, position: 2, current: wrong[1], previous: wrong[0], next: wrong[2] });
  // Nothing is current: the reader stands before the step that needs attention.
  expect(getStepProgressState([{ value: 'a', status: 'complete' }, wrong[1], { value: 'c', status: 'complete' }])).toMatchObject({ index: 0, position: 1, complete: false, current: undefined, next: wrong[1] });
});

it('[stepper-controls] what the name of a step is follows from its state, its address and the listener', () => {
  const forms = (step: { href?: string; selectable?: boolean }, listens: boolean) => (['complete', 'current', 'error', 'upcoming'] as const).map(status => getStepControl(step, status, listens));
  expect(forms({}, false)).toEqual([undefined, undefined, undefined, undefined]); expect(forms({}, true)).toEqual(['button', 'button', 'button', undefined]); expect(forms({ selectable: true }, true)).toEqual(['button', 'button', 'button', 'button']);
  expect(forms({ href: '/a' }, true)).toEqual(['link', 'link', 'link', undefined]); expect(forms({ href: '/a', selectable: true }, false)).toEqual(['link', 'link', 'link', 'link']); expect(forms({ href: '/a', selectable: false }, true)).toEqual([undefined, undefined, undefined, undefined]);
});

it('[stepper-select] the current step is never reported, a button always, and a link where it opens here', () => {
  const click = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  expect([isStepChosen(click, 'link', false), isStepChosen(click, 'button', false), isStepChosen({ ...click, ctrlKey: true }, 'button', false)]).toEqual([true, true, true]);
  expect([isStepChosen(click, 'link', true), isStepChosen(click, 'button', true), isStepChosen({ ...click, button: 1 }, 'link', false), isStepChosen({ ...click, shiftKey: true }, 'link', false)]).toEqual([false, false, false, false]);
});
