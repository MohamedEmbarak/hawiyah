/** The part of a step that progress is computed from. An explicit `status` wins over the position, as in Stepper. */
export interface StepProgressItem { value: string; status?: 'complete' | 'current' | 'upcoming' }
export interface StepProgressState<Item> {
  /** Zero-based current step; -1 before the first step, the number of steps once all are complete. When the statuses
   * mark no step as current, the last complete step before the first open one. */
  index: number;
  /** One-based place of `index`, 0 to `total`. */
  position: number;
  total: number;
  /** 0 to 100, the step at `index` included. */
  progress: number;
  /** The step that Stepper shows as current; undefined when there is none. */
  current?: Item;
  /** The step after `index`; undefined on the last step. */
  next?: Item;
}

/** Progress in percent at the zero-based step `index` of `total`, the step itself included.
 * Clamped to 0..100; 0 when there are no steps. */
export function getStepProgress(index: number, total: number): number {
  const progress = total > 0 ? (index + 1) / total * 100 : 0;
  return Number.isNaN(progress) ? 0 : Math.min(100, Math.max(0, progress));
}

/** What a compact progress view shows for the same `items`, `current` and `activeIndex` that Stepper takes.
 * `activeIndex` overrides `current`; an index outside -1..items.length means not started. */
export function getStepProgressState<Item extends StepProgressItem>(items: readonly Item[], current?: string, activeIndex?: number): StepProgressState<Item> {
  const total = items.length;
  const requested = activeIndex ?? items.findIndex(item => item.value === current);
  const active = Number.isInteger(requested) && requested >= -1 && requested <= total ? requested : -1;
  const statuses = items.map((item, index) => item.status ?? (index === active ? 'current' : index < active ? 'complete' : 'upcoming'));
  const shown = statuses.indexOf('current'), open = statuses.findIndex(status => status !== 'complete');
  const index = shown >= 0 ? shown : open >= 0 ? open - 1 : total || -1;
  return { index, position: Math.min(index + 1, total), total, progress: getStepProgress(index, total), current: items[shown], next: items[index + 1] };
}
