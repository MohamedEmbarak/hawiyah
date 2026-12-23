import { createCleanup } from './cleanup.js';
import { isDisabled } from './focus.js';

/** Rating widgets share a finite, bounded star count across native adapters. */
export function normalizeRatingMax(max = 5): number {
  return Number.isFinite(max) ? Math.max(1, Math.min(20, Math.floor(max))) : 5;
}

/** Preserve fractional aggregate scores; an answer is rounded down to its step, see normalizeRatingStep. */
export function normalizeRatingValue(value: number, max: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(normalizeRatingMax(max), value)) : 0;
}

/** The answer that a rating shows for a value: the last choice that does not lie above it, a whole star or with the step 0.5
 * a half one. */
export function normalizeRatingStep(value: number, max: number, step: number = 1): number {
  const size = step === 0.5 ? step : 1;
  return Math.floor(normalizeRatingValue(value, max) / size) * size;
}

/** Reports the value of the star under the pointer, and undefined when none is, for the word beside the stars. A finger chooses
 * a star and points at none, and a rating that cannot be changed keeps the word for its value. */
export function observeRatingPointer(root: HTMLElement, report: (value: number | undefined) => void): { destroy(): void } {
  const scope = createCleanup(); let reported: number | undefined;
  const point = (value?: number) => { if (value !== reported) { reported = value; report(value); } };
  scope.listen(root, 'pointerover', event => {
    const radio = (event as PointerEvent).pointerType === 'touch' ? undefined : (event.target as Element).closest('label')?.querySelector<HTMLInputElement>('input[type="radio"]');
    point(radio && !isDisabled(radio) ? Number(radio.value) : undefined);
  });
  scope.listen(root, 'pointerleave', () => point());
  return scope;
}
