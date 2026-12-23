// What Slider and RangeSlider share: the scale, where a value stands on the track, the marks, the finished change, and the
// pointer on a track with two thumbs. The arithmetic runs on a server too.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import type { CleanupScope } from './cleanup.js';
import { getDirection } from './direction.js';
import type { Direction } from './direction.js';
import { isDisabled } from './focus.js';
import { sendInputEvent } from './input-event.js';
import { places } from './number-step.js';
import { clampRange } from './range.js';
import { warnInDevelopment } from './text.js';

/** A mark on the track of a slider: a value of its scale and, when it has one, the text below it. */
export interface SliderMark { value: number; label?: string }

/** Where a value stands between the ends of the scale: 0 at `min`, 1 at `max`, and 0 on a scale without a length. */
export function getRangeProgress(value: number, min: number, max: number): number {
  const share = (value - min) / (max - min);
  return max > min && Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 0;
}

/** Where the filled part begins. An origin at an end of the scale, and none, lies outside, so that the fill reaches the end
 * of the track and not only the middle of a thumb that stands there. */
export function getRangeOrigin(origin: number | undefined, min: number, max: number): number {
  const place = getRangeProgress(origin ?? min, min, max);
  return place <= 0 ? -1 : place >= 1 ? 2 : place;
}

/** The value on a step from `min` that `round` finds. Whole numbers of the smallest decimal place in use, because 0.35 / 0.1
 * is a little less than 3.5. */
function onStep(value: number, min: number, step: number, round: (steps: number) => number): number {
  const scale = 10 ** Math.min(12, Math.max(places(value), places(min), places(step))), whole = (number: number) => Math.round(number * scale);
  return (whole(min) + round((whole(value) - whole(min)) / whole(step)) * whole(step)) / scale;
}
/** The size of a step as the browser reads the attribute, and undefined for 'any'. */
function stepSize(step: number | string | undefined): number | undefined {
  if (typeof step === 'string' && step.trim().toLowerCase() === 'any') return undefined;
  const size = Number(step);
  return size > 0 && Number.isFinite(size) ? size : 1;
}

/** The value of a slider that was given none, as the browser finds it: the middle of the scale, on the nearest step from
 * `min`. Of two equally near ones it is the higher one, and never one past `max`. */
export function getRangeMidpoint(min: number, max: number, step?: number | string): number {
  if (!(max > min)) return min;
  const middle = min + (max - min) / 2, size = stepSize(step);
  return size === undefined ? middle : Math.min(onStep(middle, min, size, Math.round), onStep(max, min, size, Math.floor));
}

/** The mark that is nearest to a value, the higher one of two equally near ones. Without marks it is the value itself. */
export function nearestMark(value: number, marks: readonly SliderMark[]): number {
  let nearest: number | undefined;
  for (const { value: mark } of marks) {
    const gain = nearest === undefined ? 1 : Math.abs(nearest - value) - Math.abs(mark - value);
    if (gain > 0 || (gain === 0 && mark > value)) nearest = mark;
  }
  return nearest ?? value;
}

export interface SliderScaleOptions {
  min?: number | string; max?: number | string; step?: number | string;
  marks?: readonly SliderMark[];
  /** Only the values of the marks are possible. */
  snapToMarks?: boolean;
}
export interface SliderScale {
  min: number; max: number;
  /** For the attribute `step`: undefined when none was given, and 'any' when the marks take its place. */
  step: number | string | undefined;
  /** The marks at which the slider stops, when it stops only there. */
  stops?: readonly SliderMark[];
  /** The value of a slider that was given none. */
  start: number;
  /** The value of the scale for one that the browser offers. */
  nearest(value: number): number;
  /** The last value of the scale that does not lie above the given one, and the first one that does not lie below it. */
  below(value: number): number; above(value: number): number;
}
/** The scale of a slider. `min` and `max` are 0 and 100 when they are not given, and the outer marks for `snapToMarks`. */
export function getSliderScale({ min: from, max: to, step, marks = [], snapToMarks }: SliderScaleOptions): SliderScale {
  const snaps = snapToMarks && marks.length > 0, all = marks.map(mark => mark.value), size = stepSize(step);
  const end = (given: number | string | undefined, mark: (...values: number[]) => number, none: number) => given === undefined || given === '' || !Number.isFinite(Number(given)) ? snaps ? mark(...all) : none : Number(given);
  const min = end(from, Math.min, 0), max = end(to, Math.max, 100), inside = snaps ? marks.filter(({ value }) => value >= min && value <= max) : [];
  const stops = inside.length ? inside : undefined, values = inside.map(mark => mark.value).sort((a, b) => a - b);
  const rounded = (value: number, round: (steps: number) => number) => size === undefined ? value : onStep(value, min, size, round);
  return stops
    ? { min, max, step: 'any', stops, start: nearestMark(min + (max - min) / 2, stops), nearest: value => nearestMark(value, stops), below: value => values.filter(mark => mark <= value).at(-1) ?? min, above: value => values.find(mark => mark >= value) ?? max }
    : { min, max, step, start: getRangeMidpoint(min, max, step), nearest: value => value, below: value => rounded(value, Math.floor), above: value => rounded(value, Math.ceil) };
}

export type RangeThumb = 'lower' | 'upper';
/** The two values after the reader has moved one thumb: it stops at `minDistance` from the other one, on a value of the scale,
 * and never pushes it. Where the other one leaves no room, the distance gives way. */
export function moveRangeThumb(values: readonly [number, number], thumb: RangeThumb, wanted: number, scale: SliderScale, minDistance = 0): [number, number] {
  const { min, max } = scale, held = clampRange(values, min, max, 'lower'), distance = Math.max(0, minDistance), value = scale.nearest(wanted);
  if (distance > max - min) {
    warnInDevelopment(`RangeSlider\u0000minDistance\u0000${distance}`, `Hawiyah: minDistance (${distance}) of RangeSlider is larger than the scale from ${min} to ${max}, so only the whole scale can be chosen.`);
    return [min, max];
  }
  return thumb === 'lower' ? clampRange([Math.min(value, scale.below(held[1] - distance)), held[1]], min, max, 'lower') : clampRange([held[0], Math.max(value, scale.above(held[0] + distance))], min, max, 'upper');
}

/** A mark as it is drawn: its place between 0 and 1, and whether it stands in the filled part. */
export interface PlacedMark extends SliderMark { place: number; active: boolean }
/** The marks inside the scale, in the order of their values. `from` and `to` are the ends of the filled part. */
export function getSliderMarks(component: string, marks: readonly SliderMark[], { min, max }: { min: number; max: number }, from: number, to: number): PlacedMark[] {
  const isInside = ({ value }: SliderMark) => value >= min && value <= max, outside = marks.filter(mark => !isInside(mark)).map(mark => mark.value);
  if (outside.length) warnInDevelopment(`${component}\u0000marks\u0000${outside.join()}`, `Hawiyah: ${component} leaves out the marks at ${outside.join(', ')}, because they lie outside min (${min}) and max (${max}).`);
  return marks.filter(isInside).sort((a, b) => a.value - b.value).map(mark => ({ ...mark, place: getRangeProgress(mark.value, min, max), active: mark.value >= Math.min(from, to) && mark.value <= Math.max(from, to) }));
}

/** The keys that move the thumb of a range input. */
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];
/** The mark that a key leads to, in the direction in which the browser moves the thumb. Past the last mark it is the value
 * itself, and undefined for a key that moves no thumb. */
export function getMarkForKey(key: string, value: number, marks: readonly SliderMark[], direction: Direction): number | undefined {
  if (!KEYS.includes(key)) return undefined;
  const values = marks.map(mark => mark.value).sort((a, b) => a - b);
  if (key === 'Home') return values[0] ?? value;
  if (key === 'End') return values.at(-1) ?? value;
  const higher = key === 'ArrowUp' || key === 'PageUp' || key === (direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
  return (higher ? values.find(mark => mark > value) : values.filter(mark => mark < value).at(-1)) ?? value;
}
/** The size of a thumb in rem, as slider.css draws it. */
const THUMB = 1.25;
/** Below this distance in pixels a finger has not decided yet between the slider and the page, which it may want to scroll. */
const FINGER_REST = 4;
/**
 * The pointer on a track with two thumbs. The two inputs lie over each other and take no pointer, only their thumbs do, which
 * the browser moves. Every other press comes here: it moves the nearer thumb to the pointer, gives it the focus and follows
 * the pointer until it lets go. Two thumbs at one value take no pointer either. A movement towards `min` then takes the lower
 * one and a movement towards `max` the upper one, so they can always be separated. A finger that scrolls the page changes
 * nothing. The input sends the events that it sends for a thumb which the browser moves, and its listener decides on the value.
 *
 * It needs `touch-action: pan-y` on the track, and inputs that both have the whole scale as `min` and `max`.
 */
function bindRangeTrack(track: HTMLElement, lower: HTMLInputElement, upper: HTMLInputElement): { destroy(): void } {
  const scope = createCleanup(), view = getView(track), document = track.ownerDocument;
  if (!view) return scope;
  let press: CleanupScope | undefined;
  scope.add(() => press?.destroy());
  // The track itself takes no focus: without this a press on it would take the focus away from the thumb.
  scope.listen(track, 'mousedown', event => { if (event.target === track) event.preventDefault(); });
  scope.listen(track, 'pointerdown', event => {
    const down = event as PointerEvent;
    if (down.target !== track || down.button !== 0 || !down.isPrimary) return;
    const min = Number(lower.min || 0), max = Number(lower.max || 100), at = (input: HTMLInputElement) => getRangeProgress(input.valueAsNumber, min, max);
    const size = THUMB * (Number.parseFloat(view.getComputedStyle(document.documentElement).fontSize) || 16), box = track.getBoundingClientRect(), length = Math.max(1, box.width - size), rtl = getDirection(track) === 'rtl';
    const placeOf = (x: number) => { const share = (x - box.left - size / 2) / length; return rtl ? 1 - share : share; };
    const pressed = placeOf(down.clientX), toLower = Math.abs(pressed - at(lower)), toUpper = Math.abs(pressed - at(upper)), together = at(lower) === at(upper);
    const nearer = toLower < toUpper || (toLower === toUpper && pressed < at(lower)) ? lower : upper;
    if (isDisabled(nearer) || nearer.getAttribute('aria-readonly') === 'true') return;
    // Over a thumb the press holds it where it was taken, and of two thumbs at one place the movement says which one.
    const offset = pressed - at(nearer), held = Math.abs(offset) * length <= size / 2, before = [lower, upper].map(input => input.valueAsNumber);
    let thumb: HTMLInputElement | undefined, moved = down.pointerType === 'mouse';
    const take = (input: HTMLInputElement) => { if (thumb !== input) { thumb = input; input.focus({ preventScroll: true }); } };
    const move = (input: HTMLInputElement, value: number) => { input.valueAsNumber = value; sendInputEvent(input, 'input'); };
    // The browser finds the step, as it does for a thumb that it moves itself.
    const scale = lower.cloneNode() as HTMLInputElement;
    const follow = (x: number) => {
      const place = placeOf(x);
      if (!together || !held) take(nearer);
      else if (lower.valueAsNumber === upper.valueAsNumber && place !== pressed) take(place < pressed ? lower : upper);
      scale.valueAsNumber = min + Math.min(1, Math.max(0, held ? place - offset : place)) * (max - min);
      if (thumb && scale.valueAsNumber !== thumb.valueAsNumber) move(thumb, scale.valueAsNumber);
    };
    press?.destroy();
    const current = press = createCleanup();
    const end = () => { current.destroy(); [lower, upper].forEach((input, index) => { if (input.valueAsNumber !== before[index]) sendInputEvent(input, 'change'); }); };
    const listen = (type: string, handler: (event: PointerEvent) => void) => current.listen(document, type, event => { if ((event as PointerEvent).pointerId === down.pointerId) handler(event as PointerEvent); }, true);
    listen('pointermove', ({ clientX, clientY }) => {
      const across = Math.abs(clientX - down.clientX), along = Math.abs(clientY - down.clientY);
      if (!moved && Math.max(across, along) < FINGER_REST) return;
      if (!moved && along > across) { current.destroy(); return; }
      moved = true; follow(clientX);
    });
    listen('pointerup', ({ clientX }) => { follow(clientX); if (!thumb) take(at(upper) >= 1 ? lower : upper); end(); });
    // The browser has taken the finger to scroll the page.
    listen('pointercancel', () => { [lower, upper].forEach((input, index) => { if (input.valueAsNumber !== before[index]) move(input, before[index]!); }); end(); });
    if (moved) follow(down.clientX);
    try { track.setPointerCapture(down.pointerId); } catch { /* The pointer has gone already. */ }
  });
  return scope;
}

export interface SliderBinding<T> {
  /** Before each value that the reader sets, with the one held until then. */
  step(held: T): void;
  destroy(): void;
}
/**
 * What the reader does with a slider, beside the `input` events that the adapter hears itself. `element` is the input, or the
 * track that holds the lower and the upper one. An input with `aria-readonly="true"` stays where it is. With `stops` the keys
 * go from mark to mark. `onFinish` is called when a change of the reader is finished, at the release of the pointer and after
 * each key, with the value held before it; the adapter reports the one it shows then, when it is another. The browser says so
 * with `change`, but WebKit sends none when a script has moved the thumb in between, to a mark or away from the other thumb:
 * the end of the gesture counts then.
 */
export function bindSlider<T>(element: HTMLElement, { stops, onFinish }: { stops(): readonly SliderMark[] | undefined; onFinish(from: T): void }): SliderBinding<T> {
  const scope = createCleanup(), document = element.ownerDocument; let start: { value: T } | undefined, press: CleanupScope | undefined;
  scope.add(() => press?.destroy());
  const finish = () => { const from = start; start = undefined; if (from && !scope.destroyed) onFinish(from.value); };
  // After the event has run through, and with it the `change` of the browser.
  const ends = () => { press?.destroy(); getView(element)?.setTimeout(finish); };
  const isReadOnly = (event: Event) => (event.target as Element).getAttribute('aria-readonly') === 'true';
  // A new press or key begins a new change: the browser reports none that has ended where it began.
  scope.listen(element, 'pointerdown', event => {
    start = undefined; press?.destroy(); press = createCleanup(); press.listen(document, 'pointerup', ends, true);
    if (isReadOnly(event)) event.preventDefault();
  });
  // A finger whose pointer the browser has taken for its own slider still ends here.
  scope.listen(element, 'touchend', ends, { passive: true });
  scope.listen(element, 'keydown', event => {
    start = undefined;
    const { key, ctrlKey, altKey, metaKey } = event as KeyboardEvent, input = event.target as HTMLInputElement, marks = stops();
    // Alt with an arrow is the way back of the browser.
    if (altKey || metaKey || !KEYS.includes(key)) return;
    if (isReadOnly(event)) { event.preventDefault(); return; }
    if (!marks || ctrlKey || isDisabled(input)) { ends(); return; }
    event.preventDefault();
    const value = getMarkForKey(key, input.valueAsNumber, marks, getDirection(input))!;
    if (value !== input.valueAsNumber) { input.valueAsNumber = value; sendInputEvent(input, 'input'); sendInputEvent(input, 'change'); }
  });
  scope.listen(element, 'change', finish);
  const [lower, upper] = element.querySelectorAll<HTMLInputElement>('input[type="range"]');
  if (lower && upper) { const track = bindRangeTrack(element, lower, upper); scope.add(() => track.destroy()); }
  return { step(held) { start ??= { value: held }; }, destroy: () => scope.destroy() };
}
