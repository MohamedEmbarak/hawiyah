import { formatNumber, observeFormReset, sameValue } from '@hawiyah/core';
import { bindSlider, clampRange, createCleanup, getGroupControl, getRangeMidpoint, getRangeProgress, getSliderScale, isDisabled, moveRangeThumb, requireText, warnInDevelopment } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, readOnly, remember, required, templated, text, writeOptional } from './dom.js';
import { bindSettings } from './provider.js';
import { bindMarks, bindOutput, bindReadOnly, bindValueOutputs, writeValueText } from './slider-parts.js';
import type { ValueController } from './value-controller.js';

/** The thumbs are named in markup (label or aria-label). */
export interface RangeSliderOptions {
  min?: number; max?: number; onValueChange?: (value: [number, number]) => void;
  /** Called once when the reader has finished a change: at the release of the pointer, and after each key (also as hw:change detail {commit}). */
  onCommit?: (value: [number, number]) => void;
  /** Optional locale (data-hw-locale) for the numbers of the range label when formatValue is not given. */
  locale?: string;
  /** Text of one thumb's value, for its output and its aria-valuetext. Without it a value on a mark is read by the label of the mark. */
  formatValue?: (value: number) => string;
  /** Visible text of a [data-hw-range-output] element (data-hw-range-label="{lower} – {upper}"). Required when the output is present. */
  getRangeLabel?: string | ((lower: number, upper: number) => string);
  /** The smallest distance between the two values (data-hw-min-distance), in the unit of the value. A thumb stops there and never pushes the other one. */
  minDistance?: number;
  /** Only the values of the marks can be chosen (data-hw-snap-to-marks="true"). */
  snapToMarks?: boolean;
}
export interface RangeSliderController extends ValueController<[number, number]> {
  /** Writes both values without a notification. */
  setValue(value: readonly [number, number]): void;
}
export function createRangeSlider(root: HTMLElement, options: RangeSliderOptions = {}): RangeSliderController {
  const lower = required<HTMLInputElement>(root, '[data-hw-lower]');
  const upper = required<HTMLInputElement>(root, '[data-hw-upper]');
  const inputs = [lower, upper] as const, box = lower.closest<HTMLElement>('.hw-range-slider-track'), track = box?.contains(upper) ? box : undefined;
  if (!track) warnInDevelopment('RangeSlider\u0000track', 'Hawiyah: RangeSlider draws one track when its two inputs stand in one .hw-range-slider-track. Without it each of them keeps its own.');
  const scope = createCleanup();
  bindSettings(scope, root, 'RangeSlider', () => render());
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const { marks, show } = bindMarks(scope, 'RangeSlider', track ?? upper);
  const end = (given: number | undefined, attribute: 'min' | 'max', none: number, inner: (...ends: number[]) => number) => given ?? (lower[attribute] || upper[attribute] ? inner(Number(lower[attribute] || none), Number(upper[attribute] || none)) : undefined);
  const scale = getSliderScale({ min: end(options.min, 'min', 0, Math.max), max: end(options.max, 'max', 100, Math.min), step: lower.getAttribute('step') ?? undefined, marks, snapToMarks: options.snapToMarks ?? root.dataset.hwSnapToMarks === 'true' });
  const { min, max } = scale, distance = () => options.minDistance ?? Number(root.dataset.hwMinDistance || 0);
  for (const input of inputs) {
    const original = input.value; scope.add(() => { input.value = original; }); remember(scope, input, ['min', 'max', 'step', 'aria-valuetext']);
    input.min = String(min); input.max = String(max); if (scale.stops) input.step = 'any';
  }
  // Two inputs without a value attribute both stand in the middle, where the browser puts them. The range is then the whole scale.
  const read = () => { const [low, high] = inputs.map((input, index) => scale.nearest(input.defaultValue || input.valueAsNumber !== getRangeMidpoint(min, max, scale.step) ? input.valueAsNumber : index ? max : min)); return clampRange([low!, high!], min, max, 'lower'); };
  let value = read();
  const prints = inputs.map(input => bindValueOutputs(scope, input)), output = root.querySelector<HTMLOutputElement>('[data-hw-range-output]');
  if (output) bindOutput(scope, output);
  if (track) { remember(scope, track, ['data-joined', 'data-equal', 'data-readonly', 'style']); track.dataset.joined = 'true'; }
  const shown = (number: number) => { const locale = text(root, 'locale', options.locale); return options.formatValue ? options.formatValue(number) : locale ? formatNumber(number, { locale }) : String(number); };
  const rangeLabel = templated(root, 'getRangeLabel', options.getRangeLabel, (low: number, high: number) => ({ lower: shown(low), upper: shown(high) }));
  const render = () => {
    inputs.forEach((input, index) => { const own = value[index]!; input.value = String(own); writeValueText(input, own, options.formatValue, marks); prints[index]!(shown(own)); });
    show(scale, ...value);
    if (track) {
      ['--hw-range-start', '--hw-range-end'].forEach((name, index) => track.style.setProperty(name, String(getRangeProgress(value[index]!, min, max))));
      writeOptional(track, 'data-equal', value[0] === value[1] ? 'true' : undefined); writeOptional(track, 'data-readonly', readOnly(root) ? 'true' : undefined);
    }
    if (output) { const label = rangeLabel(value[0], value[1]); output.textContent = requireText('RangeSlider', 'getRangeLabel', label, 'a [data-hw-range-output] element is present') ? label! : ''; }
  };
  const change = (next: [number, number]) => {
    if (sameValue(next, value)) { render(); return; }
    value = next; render(); emit<'RangeSlider'>(root, { value: [...value] }); options.onValueChange?.([...value]);
  };
  const sliders = (track ? [track] : inputs).map(element => bindSlider<[number, number]>(element, { stops: () => scale.stops, onFinish(from) { if (!sameValue(from, value)) { emit<'RangeSlider'>(root, { commit: [...value] }); options.onCommit?.([...value]); } } }));
  for (const slider of sliders) scope.add(() => slider.destroy());
  bindReadOnly(scope, root, inputs, () => readOnly(root), () => render());
  inputs.forEach((input, index) => scope.listen(input, 'input', () => {
    if (readOnly(root) || isDisabled(input)) { render(); return; }
    for (const slider of sliders) slider.step(value);
    change(moveRangeThumb(value, index ? 'upper' : 'lower', input.valueAsNumber, scale, distance()));
  }));
  const reset = observeFormReset(lower, () => { if (!scope.destroyed) change(read()); });
  scope.add(() => reset.destroy());
  render();
  return {
    get value(): [number, number] { return [...value]; },
    setValue(next) { if (scope.destroyed) return; value = clampRange([scale.nearest(next[0]), scale.nearest(next[1])], min, max, 'lower'); render(); mark.refresh(); },
    focus: focusOn(scope, () => getGroupControl(root)),
    destroy: () => scope.destroy(),
  };
}
