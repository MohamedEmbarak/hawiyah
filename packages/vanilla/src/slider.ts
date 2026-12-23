import { formatNumber, observeFormReset } from '@hawiyah/core';
import { bindSlider, createCleanup, getRangeOrigin, getRangeProgress, getSliderScale, isDisabled } from '@hawiyah/core/internal';
import { emit, focusOn, remember, text } from './dom.js';
import { bindSettings } from './provider.js';
import { bindMarks, bindReadOnly, bindValueOutputs, writeValueText } from './slider-parts.js';
import type { ValueController } from './value-controller.js';

/** The scale is that of the input: its `min`, `max` and `step`. */
export interface SliderOptions {
  /** Called with each value that the reader chooses, also while the thumb moves, and after a form reset that changed it (also as hw:change detail {value}). */
  onValueChange?: (value: number) => void;
  /** Called once when the reader has finished a change: at the release of the pointer, and after each key (detail {commit}). */
  onCommit?: (value: number) => void;
  /** Text of the value, for its output and for aria-valuetext. Without it a value on a mark is read by the label of the mark. */
  formatValue?: (value: number) => string;
  /** Optional locale (data-hw-locale) for the number in the output when formatValue is not given. */
  locale?: string;
  /** The value at which the filled part begins (data-hw-origin), such as 0 on a scale from -10 to 10. Without it that is `min`. */
  origin?: number;
  /** Only the values of the marks can be chosen (data-hw-snap-to-marks="true"). */
  snapToMarks?: boolean;
}
export interface SliderController extends ValueController<number> {
  /** Writes the value without a notification. */
  setValue(value: number): void;
}
/** The root is the native input. Its marks stand after it, and its value in each `output.hw-slider-value` whose `for` names it. */
export function createSlider(input: HTMLInputElement, options: SliderOptions = {}): SliderController {
  if (input.localName !== 'input' || input.type !== 'range') throw new Error('Hawiyah: createSlider requires a native input of the type range.');
  const scope = createCleanup();
  bindSettings(scope, input, 'Slider', () => render());
  remember(scope, input, ['aria-valuetext', 'style']);
  const { marks, show } = bindMarks(scope, 'Slider', input), print = bindValueOutputs(scope, input);
  const scale = () => getSliderScale({ min: input.min, max: input.max, step: input.getAttribute('step') ?? undefined, marks, snapToMarks: options.snapToMarks ?? input.dataset.hwSnapToMarks === 'true' });
  const stops = scale();
  if (stops.stops) { remember(scope, input, ['min', 'max', 'step']); if (!input.min) input.min = String(stops.min); if (!input.max) input.max = String(stops.max); input.step = 'any'; }
  const read = () => { input.value = String(scale().nearest(input.valueAsNumber)); return input.valueAsNumber; };
  let value = read();
  const render = () => {
    const current = scale(), { min, max } = current, place = getRangeProgress(value, min, max), origin = options.origin ?? (input.dataset.hwOrigin ? Number(input.dataset.hwOrigin) : undefined);
    input.style.setProperty('--hw-slider-value', String(place));
    if (origin === undefined) input.style.removeProperty('--hw-slider-origin'); else input.style.setProperty('--hw-slider-origin', String(getRangeOrigin(origin, min, max)));
    writeValueText(input, value, options.formatValue, marks); show(current, origin ?? min, value);
    const locale = text(input, 'locale', options.locale);
    print(options.formatValue ? options.formatValue(value) : locale ? formatNumber(value, { locale }) : String(value), place);
  };
  const change = (next: number) => {
    if (next === value) return;
    value = next; render(); emit<'Slider'>(input, { value }); options.onValueChange?.(value);
  };
  const slider = bindSlider<number>(input, { stops: () => scale().stops, onFinish(from) { if (from !== value) { emit<'Slider'>(input, { commit: value }); options.onCommit?.(value); } } });
  scope.add(() => slider.destroy());
  bindReadOnly(scope, input, [input], () => input.dataset.hwReadonly === 'true' || input.readOnly, () => undefined);
  scope.listen(input, 'input', () => {
    if (input.getAttribute('aria-readonly') === 'true' || isDisabled(input)) { input.value = String(value); return; }
    slider.step(value); change(read());
  });
  const reset = observeFormReset(input, () => { if (!scope.destroyed) change(read()); }); scope.add(() => reset.destroy());
  const Observer = input.ownerDocument.defaultView?.MutationObserver;
  // The browser limits the value to a scale that the application writes later, and says nothing.
  if (Observer) { const observer = new Observer(() => { value = read(); render(); }); observer.observe(input, { attributes: true, attributeFilter: ['min', 'max', 'step', 'data-hw-origin'] }); scope.add(() => observer.disconnect()); }
  render();
  return {
    get value() { return value; },
    setValue(next) { if (scope.destroyed) return; input.value = String(next); value = read(); render(); },
    focus: focusOn(scope, () => input),
    destroy: () => scope.destroy(),
  };
}
