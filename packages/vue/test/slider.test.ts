// Slider and RangeSlider: the filled track, the ends of the scale, the shown value, the marks, the finished change and the
// start value. packages/react/react.slider.test.tsx says the same for React.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue';
import type { VNode } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { RangeSlider, Slider, type SliderMark } from '../src/index.js';
import { rangeSliderText } from './texts.js';

const ends: Array<() => void> = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(view: () => VNode) {
  const host = document.createElement('div'), current = shallowRef(view), app = createApp(defineComponent(() => () => current.value())); document.body.append(host); app.mount(host); ends.push(() => app.unmount());
  return { host, inputs: () => [...host.querySelectorAll<HTMLInputElement>('input')], render: async (next: () => VNode) => { current.value = next; await nextTick(); } };
}
/** The browser moves the thumb: the value, then the event. `change` ends the movement. */
const send = async (input: HTMLInputElement, type: string) => { input.dispatchEvent(new Event(type, { bubbles: true })); await nextTick(); await nextTick(); };
const press = async (input: HTMLInputElement, key?: string) => { input.dispatchEvent(key ? new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }) : new MouseEvent('pointerdown', { bubbles: true, cancelable: true })); await nextTick(); await nextTick(); };
async function drag(input: HTMLInputElement, ...values: number[]) { await press(input); for (const value of values) { input.valueAsNumber = value; await send(input, 'input'); } }
const reset = async (host: HTMLElement) => { host.querySelector('form')!.reset(); await Promise.resolve(); await nextTick(); await nextTick(); };
const place = (element: Element, name = '--hw-slider-value') => (element as HTMLElement).style.getPropertyValue(name);
const parts = (element: Element) => [...element.children].map(child => `${child.localName}.${child.className.replaceAll(' ', '.')}`);
const marks: SliderMark[] = [{ value: 0, label: 'Village' }, { value: 25 }, { value: 50, label: 'Town' }, { value: 100, label: 'City' }];
const range = { ...rangeSliderText, label: 'Price' };

describe('the ends of the scale', () => {
  it('[SLIDER-LIMITS-01] stand below the track and are read after the hint and before the error', async () => {
    const { host, inputs, render } = mount(() => h(Slider, { id: 's', label: 'Volume', hint: 'Hint', error: 'Error', minLabel: 'Quiet', maxLabel: 'Loud', 'aria-describedby': 'own' }));
    expect(parts(host.firstElementChild!)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'p.hw-hint', 'p.hw-error']);
    expect(host.querySelector('.hw-slider-limits')!.innerHTML).toBe('<span class="hw-slider-min" id="s-min">Quiet</span><span class="hw-slider-max" id="s-max">Loud</span>');
    expect(inputs()[0]!.getAttribute('aria-describedby')).toBe('own s-hint s-min s-max s-error');
    await render(() => h(Slider, { id: 's', label: 'Volume', maxLabel: 'Loud' })); expect(host.querySelector('.hw-slider-limits')!.children).toHaveLength(1); expect(inputs()[0]!.getAttribute('aria-describedby')).toBe('s-max');
    await render(() => h(Slider, { id: 's', label: 'Volume' })); expect(host.querySelector('.hw-slider-limits')).toBeNull(); expect(inputs()[0]!.hasAttribute('aria-describedby')).toBe(false);
  });
  it('[SLIDER-LIMITS-01] describe both thumbs of a range, whose hint and error stay with the group', () => {
    const { host, inputs } = mount(() => h(RangeSlider, { ...range, hint: 'Hint', error: 'Error', minLabel: '0', maxLabel: '100 or more' }));
    const [min, max] = [...host.querySelectorAll('.hw-slider-limits > span')]; expect([min!.textContent, max!.textContent]).toEqual(['0', '100 or more']);
    expect(inputs().map(input => input.getAttribute('aria-describedby'))).toEqual([`${min!.id} ${max!.id}`, `${min!.id} ${max!.id}`]); expect(host.querySelector('fieldset')!.getAttribute('aria-describedby')).toBe(`${host.querySelector('.hw-hint')!.id} ${host.querySelector('.hw-error')!.id}`);
  });
  it('[SLIDER-LIMITS-01] keep the frame of the field around a slider that has no label of its own', () => {
    const { host } = mount(() => h('div', [h(Slider, { 'aria-label': 'Volume', maxLabel: 'Loud' }), h(Slider, { 'aria-label': 'Volume', showValue: true }), h(Slider, { 'aria-label': 'Volume' })]));
    expect(parts(host.firstElementChild!)).toEqual(['div.hw-field', 'div.hw-field', 'input.hw-slider']); expect((host.firstElementChild!.children[1] as HTMLElement).dataset.valuePlacement).toBe('label');
  });
});

describe('the filled track', () => {
  it('[SLIDER-TRACK-03] follows the value, and begins at the origin', async () => {
    const { inputs, render } = mount(() => h(Slider, { label: 'Change', min: -10, max: 10, defaultValue: 5, origin: 0, style: 'margin: 4px' })); const [input] = inputs();
    expect([place(input!), place(input!, '--hw-slider-origin'), input!.style.margin]).toEqual(['0.75', '0.5', '4px']); await drag(input!, -10); expect(place(input!)).toBe('0');
    await render(() => h(Slider, { label: 'Change', min: -10, max: 10, defaultValue: 5 })); expect(place(input!, '--hw-slider-origin')).toBe('');
  });
  it('[SLIDER-TRACK-03] is in the markup of the server and stays after hydration', async () => {
    const Page = defineComponent({ render: () => h('div', [h(Slider, { label: 'Volume', defaultValue: 25 }), h(RangeSlider, { ...range, defaultValue: [20, 60] })]) });
    const host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp(Page));
    expect(host.innerHTML).toContain('--hw-slider-value:0.25'); expect(host.innerHTML).toContain('--hw-range-start:0.2;--hw-range-end:0.6'); const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = createSSRApp(Page); app.mount(host); ends.push(() => app.unmount()); await nextTick(); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect(place(host.querySelector('input')!)).toBe('0.25');
  });
});

describe('the start value', () => {
  it('[SLIDER-START-02] is the middle of the scale on a step, comes back with a reset and is not reported', async () => {
    const change = vi.fn(), { host, inputs } = mount(() => h('form', [h(Slider, { label: 'Volume', name: 'volume', min: 0, max: 10, step: 3, 'onUpdate:modelValue': change, onCommit: change })])); const [input] = inputs();
    expect(input!.value).toBe('6'); expect(change).not.toHaveBeenCalled(); await drag(input!, 9); await send(input!, 'change'); change.mockClear();
    await reset(host); expect(new FormData(host.querySelector('form')!).get('volume')).toBe('6'); expect(change.mock.calls).toEqual([[6]]);
  });
  it('[SLIDER-START-02] a range without one is the whole scale', () => { const { inputs } = mount(() => h(RangeSlider, { ...range, min: 5, max: 20 })); expect(inputs().map(input => input.value)).toEqual(['5', '20']); });
});

describe('the finished change', () => {
  it('[SLIDER-COMMIT-02] is reported once, after the values on the way', async () => {
    const calls: string[] = [], { inputs } = mount(() => h(Slider, { label: 'Volume', defaultValue: 10, 'onUpdate:modelValue': (value: number) => calls.push(`value ${value}`), onCommit: (value: number) => calls.push(`commit ${value}`) })); const [input] = inputs();
    await drag(input!, 20, 30); await send(input!, 'change'); expect(calls).toEqual(['value 20', 'value 30', 'commit 30']);
    // The browser sends no change for a movement that ends where it began, and the next press starts anew.
    calls.length = 0; await drag(input!, 40, 30); await drag(input!, 31); await send(input!, 'change'); expect(calls.at(-1)).toBe('commit 31');
  });
  it('[SLIDER-COMMIT-02] is not reported for a reset, a value of the application, a refused one and a read-only slider', async () => {
    const commit = vi.fn(), view = (value: number, more = {}) => () => h('form', [h(Slider, { label: 'Volume', modelValue: value, defaultValue: 10, onCommit: commit, ...more })]), { host, inputs, render } = mount(view(10)); const [input] = inputs();
    await render(view(50)); await send(input!, 'change'); await reset(host); await drag(input!, 70); await send(input!, 'change'); expect(input!.value).toBe('50');
    await render(view(50, { readonly: true })); await drag(input!, 70); await send(input!, 'change'); expect(input!.value).toBe('50'); expect(commit).not.toHaveBeenCalled();
  });
  it('[SLIDER-COMMIT-02] a range reports the pair as it was limited', async () => {
    const commit = vi.fn(), { inputs } = mount(() => h(RangeSlider, { ...range, defaultValue: [20, 60], onCommit: commit })); const [lower, upper] = inputs();
    await drag(lower!, 80); expect([lower!.value, upper!.value]).toEqual(['60', '60']); await send(lower!, 'change'); expect(commit.mock.calls).toEqual([[[60, 60]]]);
  });
});

describe('the shown value', () => {
  it('[SLIDER-VALUE-01] stands beside the label or over the thumb, and is no live region', async () => {
    const { host, render } = mount(() => h(Slider, { id: 's', label: 'Volume', defaultValue: 25, showValue: true, formatValue: (value: number) => `${value} %`, hint: 'Hint', minLabel: '0', maxLabel: '100' })), field = host.firstElementChild as HTMLElement, output = host.querySelector('output')!;
    expect(field.dataset.valuePlacement).toBe('label'); expect(parts(field)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'output.hw-slider-value', 'p.hw-hint']);
    expect([output.textContent, output.getAttribute('for'), output.getAttribute('aria-live'), place(output)]).toEqual(['25 %', 's', 'off', '0.25']);
    await render(() => h(Slider, { id: 's', label: 'Volume', defaultValue: 25, showValue: true, valuePlacement: 'thumb' })); expect(field.dataset.valuePlacement).toBe('thumb'); await render(() => h(Slider, { id: 's', label: 'Volume', valuePlacement: 'thumb' })); expect(field.hasAttribute('data-value-placement')).toBe(false); expect(host.querySelector('output')).toBeNull();
  });
  it('[SLIDER-VALUE-02] of a range stands beside the label of each thumb', () => {
    const { host, inputs } = mount(() => h(RangeSlider, { ...range, defaultValue: [20, 60], showValue: true, formatValue: (value: number) => `${value} SAR`, getRangeLabel: '{lower} to {upper}' })), outputs = [...host.querySelectorAll('.hw-range-slider-labels output')];
    expect(outputs.map(output => [output.className, output.textContent, output.getAttribute('for'), output.getAttribute('aria-live')])).toEqual(inputs().map((input, index) => ['hw-slider-value', ['20 SAR', '60 SAR'][index], input.id, 'off']));
    expect(host.querySelector('.hw-range-slider-value')!.getAttribute('aria-live')).toBe('off'); expect(inputs().map(input => input.labels![0]!.textContent)).toEqual(['Minimum', 'Maximum']);
  });
});

describe('the marks', () => {
  it('[SLIDER-MARKS-04] stand below the track, hidden from assistive technology, and show how far the fill reaches', async () => {
    const { host, inputs } = mount(() => h(Slider, { label: 'Place', marks, defaultValue: 30 })), list = host.querySelector('.hw-slider-marks')!;
    expect(list.getAttribute('aria-hidden')).toBe('true'); expect(list.previousElementSibling).toBe(inputs()[0]);
    const shown = () => [...list.children].map(mark => [place(mark, '--hw-slider-mark'), (mark as HTMLElement).dataset.active, mark.textContent]); expect(shown()).toEqual([['0', 'true', 'Village'], ['0.25', 'true', ''], ['0.5', undefined, 'Town'], ['1', undefined, 'City']]);
    await drag(inputs()[0]!, 60); expect(shown()[2]).toEqual(['0.5', 'true', 'Town']); expect(inputs()[0]!.value).toBe('60'); expect(warn).not.toHaveBeenCalled();
  });
  it('[SLIDER-MARKS-02] a mark outside the scale is left out with a warning', () => { const { host } = mount(() => h(Slider, { label: 'Place', marks, max: 60 })); expect(host.querySelectorAll('.hw-slider-mark')).toHaveLength(3); expect(warn).toHaveBeenCalledTimes(1); });
  it('[SLIDER-MARKS-05] with snapToMarks only their values are possible, and a mark is read by its label', async () => {
    const change = vi.fn(), commit = vi.fn(), { inputs, render } = mount(() => h(Slider, { label: 'Place', marks: marks.slice(1), snapToMarks: true, 'onUpdate:modelValue': change, onCommit: commit })); const [input] = inputs();
    expect([input!.min, input!.max, input!.step, input!.value, input!.getAttribute('aria-valuetext')]).toEqual(['25', '100', 'any', '50', 'Town']);
    await drag(input!, 60, 90); expect(input!.value).toBe('100'); await send(input!, 'change'); expect([change.mock.calls, commit.mock.calls]).toEqual([[[100]], [[100]]]); expect(input!.getAttribute('aria-valuetext')).toBe('City');
    await press(input!, 'ArrowLeft'); await press(input!, 'ArrowLeft'); await press(input!, 'ArrowLeft'); expect(input!.value).toBe('25'); expect(commit.mock.calls).toEqual([[100], [50], [25]]); expect(input!.hasAttribute('aria-valuetext')).toBe(false);
    await render(() => h(Slider, { label: 'Place', marks: marks.slice(1), snapToMarks: true, formatValue: (value: number) => `${value} km` })); expect(input!.getAttribute('aria-valuetext')).toBe('25 km');
  });
  it('[SLIDER-MARKS-05] a refused mark is not committed, and both thumbs of a range stop at marks', async () => {
    const commit = vi.fn(), { host, inputs, render } = mount(() => h(Slider, { label: 'Place', marks, snapToMarks: true, modelValue: 50, onCommit: commit })); await press(inputs()[0]!, 'End'); expect(inputs()[0]!.value).toBe('50'); expect(commit).not.toHaveBeenCalled();
    await render(() => h(RangeSlider, { ...range, marks, snapToMarks: true, defaultValue: [0, 50], onCommit: commit })); const [lower, upper] = inputs();
    await drag(lower!, 30); await press(upper!, 'ArrowRight'); expect([lower!.value, upper!.value]).toEqual(['25', '100']); expect(commit.mock.calls).toEqual([[[25, 100]]]); expect([...host.querySelectorAll('.hw-slider-mark')].map(mark => (mark as HTMLElement).dataset.active)).toEqual([undefined, 'true', 'true', 'true']);
  });
});

describe('two thumbs on one track', () => {
  it('[RANGE-TRACK-06] share one box, and each has the whole scale', () => {
    const { host, inputs } = mount(() => h(RangeSlider, { ...range, id: 'own', min: 10, max: 110, step: 5, defaultValue: [30, 70], readonly: true })), fieldset = host.querySelector('fieldset')!, track = host.querySelector<HTMLElement>('.hw-range-slider-track')!;
    expect(parts(fieldset)).toEqual(['legend.hw-label', 'div.hw-range-slider-labels', 'div.hw-range-slider-track']); expect(inputs().map(input => [input.parentElement, input.className, input.min, input.max, input.step, input.value])).toEqual([[track, 'hw-slider', '10', '110', '5', '30'], [track, 'hw-slider', '10', '110', '5', '70']]);
    expect([track.dataset.joined, track.dataset.equal, track.dataset.readonly, place(track, '--hw-range-start'), place(track, '--hw-range-end')]).toEqual(['true', undefined, 'true', '0.2', '0.6']); expect(fieldset.id).toBe('own');
    const plain = mount(() => h(RangeSlider, range)); expect(plain.inputs().map(input => input.hasAttribute('step'))).toEqual([false, false]);
  });
  it('[RANGE-TRACK-07] a thumb stops at the other one in the same event, and two at one value are marked', async () => {
    const change = vi.fn(), { host, inputs } = mount(() => h(RangeSlider, { ...range, defaultValue: [20, 60], 'onUpdate:modelValue': change })); const [lower, upper] = inputs(), track = host.querySelector<HTMLElement>('.hw-range-slider-track')!;
    lower!.valueAsNumber = 90; lower!.dispatchEvent(new Event('input', { bubbles: true })); expect(lower!.value).toBe('60'); await nextTick(); expect(track.dataset.equal).toBe('true'); await drag(upper!, 80); expect(track.dataset.equal).toBeUndefined(); expect(change.mock.calls).toEqual([[[60, 60]], [[60, 80]]]);
  });
  it('[RANGE-TRACK-08] a press on the track moves the nearer thumb', async () => {
    const commit = vi.fn(), { host, inputs } = mount(() => h(RangeSlider, { ...range, defaultValue: [20, 60], onCommit: commit })), track = host.querySelector<HTMLElement>('.hw-range-slider-track')!; vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 420 } as DOMRect);
    const point = async (target: EventTarget, type: string) => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX: 370 })); await nextTick(); await nextTick(); }; await point(track, 'pointerdown'); expect(inputs().map(input => input.value)).toEqual(['20', '90']); expect(document.activeElement).toBe(inputs()[1]); await point(document, 'pointerup'); expect(commit.mock.calls).toEqual([[[20, 90]]]);
  });
  it('[RANGE-DISTANCE-03] a thumb stops at the distance, and a pair of the application that is closer is shown as it is', async () => {
    const change = vi.fn(), { inputs } = mount(() => h(RangeSlider, { ...range, minDistance: 20, defaultValue: [50, 60], 'onUpdate:modelValue': change })); const [lower, upper] = inputs(); expect([lower!.value, upper!.value]).toEqual(['50', '60']);
    await drag(upper!, 61); await drag(lower!, 65); expect([lower!.value, upper!.value]).toEqual(['50', '70']); expect(change.mock.calls).toEqual([[[50, 70]]]);
  });
});
