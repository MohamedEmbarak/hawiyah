/** The part of a step that progress is computed from. An explicit `status` wins over the position, as in Stepper. A step
 * with the status `error` is not complete, and it stays the current one at the place of the reader. */
export interface StepProgressItem { value: string; status?: 'complete' | 'current' | 'upcoming' | 'error' }
/** What a step shows. A step can have an error and be the current one at the same time. */
export interface StepState { status: NonNullable<StepProgressItem['status']>; current: boolean }
export interface StepProgressState<Item> {
  /** Zero-based current step; -1 before the first step, the number of steps once all are complete. When the statuses
   * mark no step as current, the last complete step before the first open one. */
  index: number;
  /** One-based place of `index`, 0 to `total`. */
  position: number;
  total: number;
  /** Every step is done. `position` is the same at the last step. */
  complete: boolean;
  /** 0 to 100, the step at `index` included. */
  progress: number;
  /** The step that Stepper shows as current; undefined when there is none. */
  current?: Item;
  /** The step before the current one; undefined on the first step and without a current one. */
  previous?: Item;
  /** The step after `index`; undefined on the last step. */
  next?: Item;
}

/** Progress in percent at the zero-based step `index` of `total`, the step itself included.
 * Clamped to 0..100; 0 when there are no steps. */
export function getStepProgress(index: number, total: number): number {
  const progress = total > 0 ? (index + 1) / total * 100 : 0;
  return Number.isNaN(progress) ? 0 : Math.min(100, Math.max(0, progress));
}

/** The state of each step for the `items`, `current` and `activeIndex` that Stepper takes: its own `status`, else its place.
 * `activeIndex` overrides `current`; an index outside -1..items.length means not started. */
export function getStepStates(items: readonly StepProgressItem[], current?: string, activeIndex?: number): StepState[] {
  const requested = activeIndex ?? items.findIndex(item => item.value === current);
  const active = Number.isInteger(requested) && requested >= -1 && requested <= items.length ? requested : -1;
  return items.map((item, index) => {
    const status = item.status ?? (index === active ? 'current' : index < active ? 'complete' : 'upcoming');
    return { status, current: status === 'current' || (status === 'error' && index === active) };
  });
}

/** What a compact progress view shows for the same `items`, `current` and `activeIndex` that Stepper takes. */
export function getStepProgressState<Item extends StepProgressItem>(items: readonly Item[], current?: string, activeIndex?: number): StepProgressState<Item> {
  const states = getStepStates(items, current, activeIndex), total = items.length;
  const shown = states.findIndex(state => state.current), open = states.findIndex(({ status }) => status !== 'complete');
  const index = shown >= 0 ? shown : open >= 0 ? open - 1 : total || -1;
  return { index, position: Math.min(index + 1, total), total, complete: index === total, progress: getStepProgress(index, total), current: items[shown], previous: items[shown - 1], next: items[index + 1] };
}

/** What the name of a step is: a link when the step has an address, a button when the application listens, else plain text.
 * The reader goes back to a step, so an upcoming one needs `selectable: true` as well, and `selectable: false` takes any out. */
export function getStepControl({ href, selectable }: { href?: string | null; selectable?: boolean }, status: StepState['status'], listens: boolean): 'link' | 'button' | undefined {
  if (selectable === false || (status === 'upcoming' && !selectable)) return undefined;
  return href ? 'link' : listens ? 'button' : undefined;
}

/** Whether a click on the name of a step is reported: the reader is not there yet, and a link opens here, not in another tab. */
export function isStepChosen(event: { button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }, control: 'link' | 'button', current: boolean): boolean {
  return !current && (control === 'button' || (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey));
}
