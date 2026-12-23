import type { SliderMark } from '@hawiyah/core';
import { getSliderMarks } from '@hawiyah/core/internal';
import type { CleanupScope, SliderScale } from '@hawiyah/core/internal';
import { remember, writeOptional } from './dom.js';

/** The marks that the application wrote after the input or the track: each `.hw-slider-mark` has its value in `data-hw-value`,
 * and its text, if any, in a `.hw-slider-mark-label`. */
export function bindMarks(scope: CleanupScope, component: string, control: Element) {
  let list = control.nextElementSibling;
  while (list && !list.matches('.hw-slider-marks')) list = list.nextElementSibling;
  const items = [...list?.querySelectorAll<HTMLElement>('.hw-slider-mark[data-hw-value]') ?? []].map(element => ({ element, value: Number(element.dataset.hwValue), label: element.textContent?.trim() || undefined }));
  for (const { element } of items) remember(scope, element, ['hidden', 'data-active', 'style']);
  return {
    marks: items as readonly SliderMark[],
    /** Puts each mark in its place, hides one outside the scale, and shows which ones stand in the filled part. */
    show(scale: SliderScale, from: number, to: number) {
      const placed = new Map(items.length ? getSliderMarks(component, items, scale, from, to).map(mark => [mark.value, mark]) : []);
      for (const { element, value } of items) {
        const mark = placed.get(value); element.hidden = !mark;
        if (mark) element.style.setProperty('--hw-slider-mark', String(mark.place));
        writeOptional(element, 'data-active', mark?.active ? 'true' : undefined);
      }
    },
  };
}

/** The outputs of the value of one input: each `.hw-slider-value` whose `for` names it. */
export function bindValueOutputs(scope: CleanupScope, input: HTMLInputElement) {
  const outputs = [...(input.getRootNode() as ParentNode).querySelectorAll<HTMLOutputElement>('output.hw-slider-value')].filter(output => output.htmlFor.contains(input.id));
  for (const output of outputs) bindOutput(scope, output);
  return (text: string, place?: number) => { for (const output of outputs) { output.textContent = text; if (place !== undefined) output.style.setProperty('--hw-slider-value', String(place)); } };
}
/** An output of a slider is quiet: assistive technology reads the thumb already, and would say each step twice. */
export function bindOutput(scope: CleanupScope, output: HTMLOutputElement): void {
  const text = output.textContent;
  remember(scope, output, ['aria-live', 'style']); scope.add(() => { output.textContent = text; });
  if (!output.hasAttribute('aria-live')) output.setAttribute('aria-live', 'off');
}

/** Keeps `aria-readonly` of the inputs as the application writes the state on the root, also right before a key or a press. */
export function bindReadOnly(scope: CleanupScope, root: HTMLElement, inputs: readonly HTMLInputElement[], isReadOnly: () => boolean, render: () => void): void {
  let written = false;
  for (const input of inputs) remember(scope, input, ['aria-readonly']);
  const authored = inputs.map(input => input.getAttribute('aria-readonly') ?? undefined);
  const update = () => {
    const fixed = isReadOnly(); if (fixed === written) return;
    written = fixed; inputs.forEach((input, index) => writeOptional(input, 'aria-readonly', fixed ? 'true' : authored[index])); render();
  };
  for (const type of ['keydown', 'pointerdown', 'input']) scope.listen(root, type, update, true);
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(update); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly', 'readonly'] }); scope.add(() => observer.disconnect()); }
  update();
}

/** The text of a value for `aria-valuetext`: that of the application, else the label of the mark on which it stands. Where
 * neither can be, an authored one stays. */
export function writeValueText(input: HTMLInputElement, value: number, formatValue: ((value: number) => string) | undefined, marks: readonly SliderMark[]): void {
  if (formatValue || marks.length) writeOptional(input, 'aria-valuetext', formatValue ? formatValue(value) : marks.find(mark => mark.value === value)?.label);
}
