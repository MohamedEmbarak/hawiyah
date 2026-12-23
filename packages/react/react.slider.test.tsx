// Slider and RangeSlider: the filled track, the ends of the scale, the shown value, the marks, the finished change and the
// start value. packages/vue/test/slider.test.ts and packages/angular/test/sliders.test.ts say the same for their adapter,
// tests/host/slider.spec.ts and tests/host/range-slider.spec.ts show it in the browsers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { RangeSlider, Slider, type SliderMark } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(async () => { for (const root of roots.splice(0)) await act(async () => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); roots.push(root);
  await act(async () => root.render(node));
  return { host, inputs: () => [...host.querySelectorAll<HTMLInputElement>('input')], render: (next: ReactNode) => act(async () => root.render(next)) };
}
/** The browser moves the thumb: the value, then the event. `change` ends the movement. */
const send = (input: HTMLInputElement, type: string) => act(async () => { input.dispatchEvent(new Event(type, { bubbles: true })); });
const press = (input: HTMLInputElement, key?: string) => act(async () => { input.dispatchEvent(key ? new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }) : new MouseEvent('pointerdown', { bubbles: true, cancelable: true })); });
async function drag(input: HTMLInputElement, ...values: number[]) { await press(input); for (const value of values) { input.valueAsNumber = value; await send(input, 'input'); } }
const place = (element: Element, name = '--hw-slider-value') => (element as HTMLElement).style.getPropertyValue(name);
const parts = (element: Element) => [...element.children].map(child => `${child.localName}.${child.className.replaceAll(' ', '.')}`);
const marks: SliderMark[] = [{ value: 0, label: 'Village' }, { value: 25 }, { value: 50, label: 'Town' }, { value: 100, label: 'City' }];

describe('the ends of the scale', () => {
  it('[SLIDER-LIMITS-01] stand below the track and are read after the hint and before the error', async () => {
    const { host, inputs, render } = await mount(<Slider id="s" label="Volume" hint="Hint" error="Error" minLabel="Quiet" maxLabel="Loud" aria-describedby="own" />);
    expect(parts(host.firstElementChild!)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'p.hw-hint', 'p.hw-error']);
    expect(host.querySelector('.hw-slider-limits')!.innerHTML).toBe('<span class="hw-slider-min" id="s-min">Quiet</span><span class="hw-slider-max" id="s-max">Loud</span>');
    expect(inputs()[0]!.getAttribute('aria-describedby')).toBe('own s-hint s-min s-max s-error');
    await render(<Slider id="s" label="Volume" maxLabel="Loud" />); expect(host.querySelector('.hw-slider-limits')!.children).toHaveLength(1); expect(inputs()[0]!.getAttribute('aria-describedby')).toBe('s-max');
    await render(<Slider id="s" label="Volume" />); expect(host.querySelector('.hw-slider-limits')).toBeNull(); expect(inputs()[0]!.hasAttribute('aria-describedby')).toBe(false);
  });
  it('[SLIDER-LIMITS-01] describe both thumbs of a range, whose hint and error stay with the group', async () => {
    const { host, inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" hint="Hint" error="Error" minLabel="0" maxLabel="100 or more" />);
    const [min, max] = [...host.querySelectorAll('.hw-slider-limits > span')]; expect([min!.textContent, max!.textContent]).toEqual(['0', '100 or more']);
    expect(inputs().map(input => input.getAttribute('aria-describedby'))).toEqual([`${min!.id} ${max!.id}`, `${min!.id} ${max!.id}`]); expect(host.querySelector('fieldset')!.getAttribute('aria-describedby')).toBe(`${host.querySelector('.hw-hint')!.id} ${host.querySelector('.hw-error')!.id}`);
  });
});

describe('the filled track', () => {
  it('[SLIDER-TRACK-03] follows the value, and begins at the origin', async () => {
    const { inputs, render } = await mount(<Slider label="Change" min={-10} max={10} defaultValue={5} origin={0} style={{ margin: 4 }} />); const [input] = inputs();
    expect([place(input!), place(input!, '--hw-slider-origin'), input!.style.margin]).toEqual(['0.75', '0.5', '4px']); await drag(input!, -10); expect(place(input!)).toBe('0');
    await render(<Slider label="Change" min={-10} max={10} defaultValue={5} />); expect(place(input!, '--hw-slider-origin')).toBe('');
  });
  it('[SLIDER-TRACK-03] is in the markup of the server and stays after hydration', async () => {
    const node = <><Slider label="Volume" defaultValue={25} /><RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[20, 60]} /></>;
    const host = document.createElement('div'); document.body.append(host); host.innerHTML = renderToString(node);
    expect(host.innerHTML).toContain('--hw-slider-value:0.25'); expect(host.innerHTML).toContain('--hw-range-start:0.2;--hw-range-end:0.6'); const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => { roots.push(hydrateRoot(host, node)); }); expect(error).not.toHaveBeenCalled(); expect(place(host.querySelector('input')!)).toBe('0.25');
  });
});

describe('the start value', () => {
  it('[SLIDER-START-02] is the middle of the scale on a step, comes back with a reset and is not reported', async () => {
    const change = vi.fn(), { host, inputs } = await mount(<form><Slider label="Volume" name="volume" min={0} max={10} step={3} onValueChange={change} onCommit={change} /></form>); const [input] = inputs();
    expect(input!.value).toBe('6'); expect(change).not.toHaveBeenCalled(); await drag(input!, 9); await send(input!, 'change'); change.mockClear();
    await act(async () => { host.querySelector('form')!.reset(); }); expect(new FormData(host.querySelector('form')!).get('volume')).toBe('6'); expect(change.mock.calls).toEqual([[6]]);
  });
  it('[SLIDER-START-02] a range without one is the whole scale', async () => { const { inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" min={5} max={20} />); expect(inputs().map(input => input.value)).toEqual(['5', '20']); });
});

describe('the finished change', () => {
  it('[SLIDER-COMMIT-02] is reported once, after the values on the way', async () => {
    const calls: string[] = [], { inputs } = await mount(<Slider label="Volume" defaultValue={10} onValueChange={value => calls.push(`value ${value}`)} onCommit={value => calls.push(`commit ${value}`)} />); const [input] = inputs();
    await drag(input!, 20, 30); await send(input!, 'change'); expect(calls).toEqual(['value 20', 'value 30', 'commit 30']);
    // The browser sends no change for a movement that ends where it began, and the next press starts anew.
    calls.length = 0; await drag(input!, 40, 30); await drag(input!, 31); await send(input!, 'change'); expect(calls.at(-1)).toBe('commit 31');
  });
  it('[SLIDER-COMMIT-02] is not reported for a reset, a value of the application, a refused one and a read-only slider', async () => {
    const commit = vi.fn(), view = (value: number | undefined, more = {}) => <form><Slider label="Volume" value={value} defaultValue={10} onCommit={commit} {...more} /></form>, { host, inputs, render } = await mount(view(10)); const [input] = inputs();
    await render(view(50)); await send(input!, 'change'); await act(async () => { host.querySelector('form')!.reset(); }); await drag(input!, 70); await send(input!, 'change'); expect(input!.value).toBe('50');
    await render(view(50, { readOnly: true })); await drag(input!, 70); await send(input!, 'change'); expect(input!.value).toBe('50'); expect(commit).not.toHaveBeenCalled();
  });
  it('[SLIDER-COMMIT-02] a range reports the pair as it was limited', async () => {
    const commit = vi.fn(), { inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[20, 60]} onCommit={commit} />); const [lower, upper] = inputs();
    await drag(lower!, 80); expect([lower!.value, upper!.value]).toEqual(['60', '60']); await send(lower!, 'change'); expect(commit.mock.calls).toEqual([[[60, 60]]]);
  });
});

describe('the shown value', () => {
  it('[SLIDER-VALUE-01] stands beside the label or over the thumb, and is no live region', async () => {
    const { host, render } = await mount(<Slider id="s" label="Volume" defaultValue={25} showValue formatValue={value => `${value} %`} hint="Hint" minLabel="0" maxLabel="100" />), field = host.firstElementChild as HTMLElement, output = host.querySelector('output')!;
    expect(field.dataset.valuePlacement).toBe('label'); expect(parts(field)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'output.hw-slider-value', 'p.hw-hint']);
    expect([output.textContent, output.getAttribute('for'), output.getAttribute('aria-live'), place(output)]).toEqual(['25 %', 's', 'off', '0.25']);
    await render(<Slider id="s" label="Volume" defaultValue={25} showValue valuePlacement="thumb" />); expect(field.dataset.valuePlacement).toBe('thumb'); await render(<Slider id="s" label="Volume" valuePlacement="thumb" />); expect(field.hasAttribute('data-value-placement')).toBe(false); expect(host.querySelector('output')).toBeNull();
  });
  it('[SLIDER-VALUE-02] of a range stands beside the label of each thumb', async () => {
    const { host, inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[20, 60]} showValue formatValue={value => `${value} SAR`} getRangeLabel="{lower} to {upper}" />), outputs = [...host.querySelectorAll('.hw-range-slider-labels output')];
    expect(outputs.map(output => [output.className, output.textContent, output.getAttribute('for'), output.getAttribute('aria-live')])).toEqual(inputs().map((input, index) => ['hw-slider-value', ['20 SAR', '60 SAR'][index], input.id, 'off']));
    expect(host.querySelector('.hw-range-slider-value')!.getAttribute('aria-live')).toBe('off'); expect(inputs().map(input => input.labels![0]!.textContent)).toEqual(['From', 'To']);
  });
});

describe('the marks', () => {
  it('[SLIDER-MARKS-04] stand below the track, hidden from assistive technology, and show how far the fill reaches', async () => {
    const { host, inputs } = await mount(<Slider label="Place" marks={marks} defaultValue={30} />), list = host.querySelector('.hw-slider-marks')!;
    expect(list.getAttribute('aria-hidden')).toBe('true'); expect(list.previousElementSibling).toBe(inputs()[0]);
    const shown = () => [...list.children].map(mark => [place(mark, '--hw-slider-mark'), (mark as HTMLElement).dataset.active, mark.textContent]); expect(shown()).toEqual([['0', 'true', 'Village'], ['0.25', 'true', ''], ['0.5', undefined, 'Town'], ['1', undefined, 'City']]);
    await drag(inputs()[0]!, 60); expect(shown()[2]).toEqual(['0.5', 'true', 'Town']); expect(inputs()[0]!.value).toBe('60'); expect(warn).not.toHaveBeenCalled();
  });
  it('[SLIDER-MARKS-02] a mark outside the scale is left out with a warning', async () => { const { host } = await mount(<Slider label="Place" marks={marks} max={60} />); expect(host.querySelectorAll('.hw-slider-mark')).toHaveLength(3); expect(warn).toHaveBeenCalledTimes(1); });
  it('[SLIDER-MARKS-05] with snapToMarks only their values are possible, and a mark is read by its label', async () => {
    const change = vi.fn(), commit = vi.fn(), { inputs, render } = await mount(<Slider label="Place" marks={marks.slice(1)} snapToMarks onValueChange={change} onCommit={commit} />); const [input] = inputs();
    expect([input!.min, input!.max, input!.step, input!.value, input!.getAttribute('aria-valuetext')]).toEqual(['25', '100', 'any', '50', 'Town']);
    await drag(input!, 60, 90); expect(input!.value).toBe('100'); await send(input!, 'change'); expect([change.mock.calls, commit.mock.calls]).toEqual([[[100]], [[100]]]); expect(input!.getAttribute('aria-valuetext')).toBe('City');
    await press(input!, 'ArrowLeft'); await press(input!, 'ArrowLeft'); await press(input!, 'ArrowLeft'); expect(input!.value).toBe('25'); expect(commit.mock.calls).toEqual([[100], [50], [25]]); expect(input!.hasAttribute('aria-valuetext')).toBe(false);
    await render(<Slider label="Place" marks={marks.slice(1)} snapToMarks formatValue={value => `${value} km`} />); expect(input!.getAttribute('aria-valuetext')).toBe('25 km');
  });
  it('[SLIDER-MARKS-05] a refused mark is not committed, and both thumbs of a range stop at marks', async () => {
    const commit = vi.fn(), { host, inputs, render } = await mount(<Slider label="Place" marks={marks} snapToMarks value={50} onCommit={commit} />); await press(inputs()[0]!, 'End'); expect(inputs()[0]!.value).toBe('50'); expect(commit).not.toHaveBeenCalled();
    await render(<RangeSlider label="Size" lowerLabel="From" upperLabel="To" marks={marks} snapToMarks defaultValue={[0, 50]} onCommit={commit} />); const [lower, upper] = inputs();
    await drag(lower!, 30); await press(upper!, 'ArrowRight'); expect([lower!.value, upper!.value]).toEqual(['25', '100']); expect(commit.mock.calls).toEqual([[[25, 100]]]); expect([...host.querySelectorAll('.hw-slider-mark')].map(mark => (mark as HTMLElement).dataset.active)).toEqual([undefined, 'true', 'true', 'true']);
  });
});

describe('two thumbs on one track', () => {
  it('[RANGE-TRACK-06] share one box, and each has the whole scale', async () => {
    const { host, inputs } = await mount(<RangeSlider id="own" label="Price" lowerLabel="From" upperLabel="To" min={10} max={110} step={5} defaultValue={[30, 70]} readOnly />), fieldset = host.querySelector('fieldset')!, track = host.querySelector<HTMLElement>('.hw-range-slider-track')!;
    expect(parts(fieldset)).toEqual(['legend.hw-label', 'div.hw-range-slider-labels', 'div.hw-range-slider-track']); expect(inputs().map(input => [input.parentElement, input.className, input.min, input.max, input.step, input.value])).toEqual([[track, 'hw-slider', '10', '110', '5', '30'], [track, 'hw-slider', '10', '110', '5', '70']]);
    expect([track.dataset.joined, track.dataset.equal, track.dataset.readonly, place(track, '--hw-range-start'), place(track, '--hw-range-end')]).toEqual(['true', undefined, 'true', '0.2', '0.6']); expect(fieldset.id).toBe('own');
    expect(inputs().map(input => input.hasAttribute('step'))).toEqual([true, true]); const plain = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" />); expect(plain.inputs().map(input => input.hasAttribute('step'))).toEqual([false, false]);
  });
  it('[RANGE-TRACK-07] a thumb stops at the other one in the same event, and two at one value are marked', async () => {
    const change = vi.fn(), { host, inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[20, 60]} onValueChange={change} />); const [lower, upper] = inputs(), track = host.querySelector<HTMLElement>('.hw-range-slider-track')!;
    await act(async () => { lower!.valueAsNumber = 90; lower!.dispatchEvent(new Event('input', { bubbles: true })); expect(lower!.value).toBe('60'); }); expect(track.dataset.equal).toBe('true'); await drag(upper!, 80); expect(track.dataset.equal).toBeUndefined(); expect(change.mock.calls).toEqual([[[60, 60]], [[60, 80]]]);
  });
  it('[RANGE-TRACK-08] a press on the track moves the nearer thumb', async () => {
    const commit = vi.fn(), { host, inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[20, 60]} onCommit={commit} />), track = host.querySelector<HTMLElement>('.hw-range-slider-track')!; vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 420 } as DOMRect);
    const point = (target: EventTarget, type: string) => act(async () => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX: 370 })); }); await point(track, 'pointerdown'); expect(inputs().map(input => input.value)).toEqual(['20', '90']); expect(document.activeElement).toBe(inputs()[1]); await point(document, 'pointerup'); expect(commit.mock.calls).toEqual([[[20, 90]]]);
  });
  it('[RANGE-DISTANCE-03] a thumb stops at the distance, and a pair of the application that is closer is shown as it is', async () => {
    const change = vi.fn(), { inputs } = await mount(<RangeSlider label="Price" lowerLabel="From" upperLabel="To" minDistance={20} defaultValue={[50, 60]} onValueChange={change} />); const [lower, upper] = inputs(); expect([lower!.value, upper!.value]).toEqual(['50', '60']);
    await drag(upper!, 61); await drag(lower!, 65); expect([lower!.value, upper!.value]).toEqual(['50', '70']); expect(change.mock.calls).toEqual([[[50, 70]]]);
  });
});
