import { formatNumber, observeFormReset, sameValue } from '@hawiyah/core';
import { clampRange, createCleanup, getGroupControl, isDisabled, requireText } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, readOnly, remember, required, templated, text } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

/** The thumbs are named in markup (label or aria-label). */
export interface RangeSliderOptions {
  min?: number; max?: number; onValueChange?: (value: [number, number]) => void;
  /** Optional locale (data-hw-locale) for the numbers of the range label when formatValue is not given. */
  locale?: string;
  /** Text of one thumb's value, written as its aria-valuetext. Without it the inputs have no aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Visible text of a [data-hw-range-output] element (data-hw-range-label="{lower} – {upper}"). Required when the output is present. */
  getRangeLabel?: string | ((lower: number, upper: number) => string);
}
export type RangeSliderController = ValueController<[number, number]>;
export function createRangeSlider(root: HTMLElement, options: RangeSliderOptions = {}): RangeSliderController {
  const lower = required<HTMLInputElement>(root, '[data-hw-lower]');
  const upper = required<HTMLInputElement>(root, '[data-hw-upper]');
  const scope = createCleanup();
  bindSettings(scope, root, 'RangeSlider', () => render());
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const min = options.min ?? Math.max(Number(lower.min || 0), Number(upper.min || 0));
  const max = options.max ?? Math.min(Number(lower.max || 100), Number(upper.max || 100));
  let value = clampRange([lower.valueAsNumber, upper.valueAsNumber], min, max, 'lower');
  for (const input of [lower, upper]) { const original = input.value; scope.add(() => { input.value = original; }); remember(scope, input, ['min', 'max', 'aria-valuetext', 'aria-readonly']); input.min = String(min); input.max = String(max); }
  const readonlyState = () => { for (const input of [lower, upper]) { if (readOnly(root)) input.setAttribute('aria-readonly', 'true'); else input.removeAttribute('aria-readonly'); } };
  const output = root.querySelector<HTMLOutputElement>('[data-hw-range-output]');
  const originalText = output?.textContent; if (output) scope.add(() => { output.textContent = originalText ?? ''; });
  const shown = (number: number) => { const locale = text(root, 'locale', options.locale); return options.formatValue ? options.formatValue(number) : locale ? formatNumber(number, { locale }) : String(number); };
  const rangeLabel = templated(root, 'getRangeLabel', options.getRangeLabel, (low: number, high: number) => ({ lower: shown(low), upper: shown(high) }));
  const render = () => {
    lower.max = String(value[1]);
    upper.min = String(value[0]);
    lower.value = String(value[0]);
    upper.value = String(value[1]);
    [lower, upper].forEach((input, index) => { if (options.formatValue) input.setAttribute('aria-valuetext', options.formatValue(value[index]!)); });
    if (output) { const label = rangeLabel(value[0], value[1]); output.textContent = requireText('RangeSlider', 'getRangeLabel', label, 'a [data-hw-range-output] element is present') ? label! : ''; }
  };
  const update = (changed: 'lower' | 'upper') => {
    if (readOnly(root) || isDisabled(changed === 'lower' ? lower : upper)) { render(); return; }
    value = clampRange([lower.valueAsNumber, upper.valueAsNumber], min, max, changed); render(); emit<'RangeSlider'>(root, { value: [...value] }); options.onValueChange?.([...value]);
  };
  for (const [input, changed] of [[lower, 'lower'], [upper, 'upper']] as const) {
    scope.listen(input, 'input', () => update(changed));
    scope.listen(input, 'keydown', event => {
      // Block value changes, while leaving Tab, Escape and browser shortcuts native.
      if (readOnly(root) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes((event as KeyboardEvent).key)) event.preventDefault();
    });
    scope.listen(input, 'pointerdown', event => { if (readOnly(root)) event.preventDefault(); });
  }
  const reset = observeFormReset(lower, () => {
    if (scope.destroyed) return;
    const previous = value;
    // Reset against the full range before reapplying the bounds between handles.
    // Otherwise the previous upper value could truncate the lower default.
    lower.max = String(max);
    upper.min = String(min);
    lower.value = lower.defaultValue;
    upper.value = upper.defaultValue;
    value = clampRange([lower.valueAsNumber, upper.valueAsNumber], min, max, 'lower');
    render();
    if (!sameValue(previous, value)) { emit<'RangeSlider'>(root, { value: [...value] }); options.onValueChange?.([...value]); }
  });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(readonlyState); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  readonlyState(); render(); return { get value(): [number, number] { return [...value]; }, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
