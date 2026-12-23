// @vitest-environment jsdom
// createSlider and createRangeSlider: the filled track, the marks, the outputs, the finished change and the state that the
// application writes. packages/core/test/slider.test.ts has the arithmetic and the pointer on the track of two thumbs.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatNumber, resetTextWarnings } from '@hawiyah/core';
import { createRangeSlider, createSlider, enhance, getController } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const mount = (markup: string) => { document.body.innerHTML = `<form>${markup}</form>`; return { form: document.querySelector('form')!, field: document.querySelector<HTMLElement>('form > :first-child')!, inputs: [...document.querySelectorAll<HTMLInputElement>('input')] }; };
const mark = (value: number, label = '') => `<span class="hw-slider-mark" data-hw-value="${value}">${label && `<span class="hw-slider-mark-label">${label}</span>`}</span>`;
const marks = `<div class="hw-slider-marks" aria-hidden="true">${mark(0, 'Village')}${mark(25)}${mark(50, 'Town')}${mark(100, 'City')}</div>`;
const slider = (attributes = '', after = '') => `<div class="hw-field"><label class="hw-label" for="s">Volume</label><input class="hw-slider" type="range" id="s" name="volume" data-hw="slider" ${attributes}>${after}<output class="hw-slider-value" for="s"></output></div>`;
const range = (attributes = '', after = '', values = ['value="20"', 'value="60"']) => `<fieldset class="hw-field hw-range-slider" data-hw="range-slider" ${attributes}><legend class="hw-label">Price</legend><div class="hw-range-slider-labels"><span><label class="hw-label" for="low">From</label><output class="hw-slider-value" for="low"></output></span><span><label class="hw-label" for="high">To</label><output class="hw-slider-value" for="high"></output></span></div><div class="hw-range-slider-track"><input class="hw-slider" type="range" id="low" name="low" data-hw-lower ${values[0]}><input class="hw-slider" type="range" id="high" name="high" data-hw-upper ${values[1]}></div>${after}</fieldset>`;
const send = (input: HTMLInputElement, type: string) => input.dispatchEvent(new Event(type, { bubbles: true }));
const press = (input: HTMLInputElement, key?: string) => { const event = key ? new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }) : new MouseEvent('pointerdown', { bubbles: true, cancelable: true }); input.dispatchEvent(event); return event.defaultPrevented; };
/** The browser moves the thumb: the values on the way, and `finish` at the release. */
const drag = (input: HTMLInputElement, ...values: number[]) => { press(input); for (const value of values) { input.valueAsNumber = value; send(input, 'input'); } };
const finish = (input: HTMLInputElement) => send(input, 'change');
const settle = () => new Promise(resolve => setTimeout(resolve));
const styleOf = (element: Element, name = '--hw-slider-value') => (element as HTMLElement).style.getPropertyValue(name);
/** Every hw:change of the page, in order. */
const heard = () => { const details: unknown[] = []; document.querySelector('form')!.addEventListener('hw:change', event => details.push(event.detail)); return details; };

describe('createSlider', () => {
  it('[SLIDER-TRACK-04] fills the track up to the value, writes its output and gives the markup back', () => {
    const { form, inputs: [input] } = mount(slider('min="0" max="200" value="50" style="margin: 4px"')); const before = form.innerHTML, controller = createSlider(input!), output = document.querySelector('output')!;
    expect([controller.value, styleOf(input!), styleOf(output), output.textContent, output.getAttribute('aria-live'), input!.hasAttribute('aria-valuetext')]).toEqual([50, '0.25', '0.25', '50', 'off', false]);
    drag(input!, 100); expect([controller.value, styleOf(input!), output.textContent]).toEqual([100, '0.5', '100']); controller.setValue(150); expect([input!.value, styleOf(input!), output.textContent]).toEqual(['150', '0.75', '150']);
    controller.destroy(); expect(form.innerHTML).toBe(before); controller.setValue(10); expect(input!.value).toBe('150');
  });
  it('[SLIDER-TRACK-04] begins the filled part at an origin, from the markup or the option, and follows a scale that changes', async () => {
    const { inputs: [input] } = mount(slider('min="-10" max="10" value="5" data-hw-origin="0"')), controller = createSlider(input!); expect([styleOf(input!), styleOf(input!, '--hw-slider-origin')]).toEqual(['0.75', '0.5']);
    input!.max = '30'; await settle(); expect([styleOf(input!), styleOf(input!, '--hw-slider-origin')]).toEqual(['0.375', '0.25']); input!.removeAttribute('data-hw-origin'); await settle(); expect(styleOf(input!, '--hw-slider-origin')).toBe('');
    input!.max = '0'; await settle(); expect(controller.value).toBe(0); controller.destroy(); const own = createSlider(input!, { origin: -5 }); expect(styleOf(input!, '--hw-slider-origin')).toBe('0.5'); own.destroy();
  });
  it('[SLIDER-VALUE-03] prints the value with formatValue, else for the locale, else as it is, and reads only the first one', () => {
    const attributes = 'max="5000" value="1000"', texts = (markup: string, options = {}) => { const { inputs: [input] } = mount(markup), controller = createSlider(input!, options), result = [document.querySelector('output')!.textContent, input!.getAttribute('aria-valuetext')]; controller.destroy(); return result; };
    expect(texts(slider(attributes), { formatValue: (value: number) => `${value} SAR`, locale: 'ar-SA' })).toEqual(['1000 SAR', '1000 SAR']); expect(texts(slider(`${attributes} data-hw-locale="ar-SA"`))).toEqual([formatNumber(1000, { locale: 'ar-SA' }), null]); expect(texts(slider(`${attributes} aria-valuetext="A thousand"`))).toEqual(['1000', 'A thousand']);
  });

  it('[SLIDER-COMMIT-03] reports each value and once the finished change, in the option and in hw:change', () => {
    const calls: string[] = [], { inputs: [input] } = mount(slider('value="10"')), details = heard(), controller = createSlider(input!, { onValueChange: value => calls.push(`value ${value}`), onCommit: value => calls.push(`commit ${value}`) });
    drag(input!, 20, 30); finish(input!); expect(calls).toEqual(['value 20', 'value 30', 'commit 30']); expect(details).toEqual([{ value: 20 }, { value: 30 }, { commit: 30 }]);
    calls.length = 0; drag(input!, 40, 30); finish(input!); expect(calls).toEqual(['value 40', 'value 30']); controller.destroy();
  });
  it('[SLIDER-COMMIT-03] reports a reset once as a value and never as a finished change, and nothing for setValue', async () => {
    const change = vi.fn(), commit = vi.fn(), { form, inputs: [input] } = mount(slider('value="10"')), controller = createSlider(input!, { onValueChange: change, onCommit: commit });
    controller.setValue(70); finish(input!); expect(change).not.toHaveBeenCalled(); form.reset(); await settle(); expect([input!.value, controller.value, styleOf(input!)]).toEqual(['10', 10, '0.1']); expect(change.mock.calls).toEqual([[10]]); form.reset(); await settle(); expect(change).toHaveBeenCalledTimes(1); expect(commit).not.toHaveBeenCalled(); controller.destroy();
  });
  it('[SLIDER-READONLY-02] stays where it is while it is read-only, and at once when the application writes that', async () => {
    const change = vi.fn(), { inputs: [input] } = mount(slider('value="10" data-hw-readonly="true"')), controller = createSlider(input!, { onValueChange: change, onCommit: change });
    expect(input!.getAttribute('aria-readonly')).toBe('true'); expect([press(input!), press(input!, 'ArrowRight'), press(input!, 'Tab')]).toEqual([true, true, false]); drag(input!, 60); finish(input!); expect(input!.value).toBe('10');
    input!.dataset.hwReadonly = 'false'; expect(press(input!, 'ArrowRight')).toBe(false); expect(input!.hasAttribute('aria-readonly')).toBe(false); expect(change).not.toHaveBeenCalled();
    input!.setAttribute('readonly', ''); await settle(); expect(input!.getAttribute('aria-readonly')).toBe('true'); controller.destroy(); expect(input!.hasAttribute('aria-readonly')).toBe(false);
  });

  it('[SLIDER-MARKS-06] places the authored marks, hides one outside the scale with a warning and reads the label of a mark', () => {
    const { form, inputs: [input] } = mount(slider('max="60" value="50"', marks)), before = form.innerHTML, controller = createSlider(input!), shown = () => [...document.querySelectorAll<HTMLElement>('.hw-slider-mark')].map(item => [item.hidden, styleOf(item, '--hw-slider-mark').slice(0, 5), item.dataset.active]);
    expect(shown()).toEqual([[false, '0', 'true'], [false, '0.416', 'true'], [false, '0.833', 'true'], [true, '', undefined]]); expect(warn).toHaveBeenCalledTimes(1); expect(input!.getAttribute('aria-valuetext')).toBe('Town');
    drag(input!, 30); expect(shown()[2]).toEqual([false, '0.833', undefined]); expect([input!.value, input!.step, input!.hasAttribute('aria-valuetext')]).toEqual(['30', '', false]); controller.destroy(); expect(form.innerHTML).toBe(before);
  });
  it('[SLIDER-MARKS-06] stops only at marks with data-hw-snap-to-marks, also with the keys', () => {
    const commit = vi.fn(), { form, inputs: [input] } = mount(slider('data-hw-snap-to-marks="true"', marks)), before = form.innerHTML, controller = createSlider(input!, { onCommit: commit }); expect([controller.value, input!.min, input!.max, input!.step]).toEqual([50, '0', '100', 'any']);
    drag(input!, 60, 80); finish(input!); expect(press(input!, 'ArrowLeft')).toBe(true); expect(press(input!, 'Home')).toBe(true); expect(commit.mock.calls).toEqual([[100], [50], [0]]); controller.setValue(30); expect(input!.value).toBe('25'); controller.destroy(); expect(form.innerHTML).toBe(before);
  });
  it('[SLIDER-TRACK-04] is started by enhance, and needs a range input', () => {
    const { inputs: [input] } = mount(slider('value="30"')), stop = enhance(); expect(getController(input!, 'slider')!.value).toBe(30); stop(); input!.type = 'number'; expect(() => createSlider(input!)).toThrow('native input of the type range');
  });
});

describe('createRangeSlider', () => {
  it('[RANGE-TRACK-06] lays both thumbs on one track with the whole scale each, and gives the markup back', () => {
    const { form, field, inputs } = mount(range('data-hw-range-label="{lower} to {upper}"', '<output class="hw-range-slider-value" data-hw-range-output></output>')), before = form.innerHTML, controller = createRangeSlider(field), track = field.querySelector<HTMLElement>('.hw-range-slider-track')!;
    expect([track.dataset.joined, track.dataset.equal, track.dataset.readonly, styleOf(track, '--hw-range-start'), styleOf(track, '--hw-range-end')]).toEqual(['true', undefined, undefined, '0.2', '0.6']); expect(inputs.map(input => [input.min, input.max])).toEqual([['0', '100'], ['0', '100']]);
    expect([...field.querySelectorAll('output')].map(output => [output.textContent, output.getAttribute('aria-live')])).toEqual([['20', 'off'], ['60', 'off'], ['20 to 60', 'off']]);
    drag(inputs[0]!, 90); expect([controller.value, inputs[0]!.value, track.dataset.equal]).toEqual([[60, 60], '60', 'true']); controller.setValue([10, 30]); expect([inputs.map(input => input.value), track.dataset.equal, styleOf(track, '--hw-range-end')]).toEqual([['10', '30'], undefined, '0.3']);
    field.dataset.hwReadonly = 'true'; press(inputs[0]!); expect(track.dataset.readonly).toBe('true'); field.removeAttribute('data-hw-readonly'); controller.destroy(); expect(form.innerHTML).toBe(before); expect(warn).not.toHaveBeenCalled();
  });
  it('[RANGE-TRACK-09] says in development that the two inputs need one track, and works without it', () => {
    const { field, inputs } = mount(range().replace('hw-range-slider-track', 'other')), change = vi.fn(), controller = createRangeSlider(field, { onCommit: change }); expect(warn.mock.calls.map(call => String(call[0]))).toEqual([expect.stringContaining('.hw-range-slider-track')]);
    drag(inputs[1]!, 10); finish(inputs[1]!); expect(controller.value).toEqual([20, 20]); expect(change.mock.calls).toEqual([[[20, 20]]]); expect(field.querySelector('[data-joined]')).toBeNull(); controller.destroy();
  });
  it('[SLIDER-START-02] two inputs without a value are the whole scale, after a reset too', async () => {
    const { form, field, inputs } = mount(range('', '', Array(2).fill('min="10" max="20" type="range"')).replaceAll('hw-slider" type="range"', 'hw-slider"')), change = vi.fn(), controller = createRangeSlider(field, { onValueChange: change }); expect(controller.value).toEqual([10, 20]);
    drag(inputs[0]!, 18); form.reset(); await settle(); expect(inputs.map(input => input.value)).toEqual(['10', '20']); expect(change.mock.calls).toEqual([[[18, 20]], [[10, 20]]]); controller.destroy();
  });
  it('[SLIDER-COMMIT-03] reports the pair once when a change is finished, by pointer, key and track', () => {
    const commit = vi.fn(), { field, inputs } = mount(range()), details = heard(), controller = createRangeSlider(field, { onCommit: commit }), track = field.querySelector<HTMLElement>('.hw-range-slider-track')!; vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 420 } as DOMRect);
    drag(inputs[0]!, 30, 40); finish(inputs[0]!); const point = (target: EventTarget, type: string) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX: 370 })); point(track, 'pointerdown'); point(document, 'pointerup');
    expect(commit.mock.calls).toEqual([[[40, 60]], [[40, 90]]]); expect(details).toEqual([{ value: [30, 60] }, { value: [40, 60] }, { commit: [40, 60] }, { value: [40, 90] }, { commit: [40, 90] }]); controller.destroy();
  });
  it('[RANGE-DISTANCE-03] keeps the distance of data-hw-min-distance, and stops at marks', () => {
    const { field, inputs } = mount(range('data-hw-min-distance="30"')), near = createRangeSlider(field); drag(inputs[0]!, 50); expect(near.value).toEqual([30, 60]); near.setValue([50, 60]); expect(near.value).toEqual([50, 60]); near.destroy();
    const { field: marked, inputs: [lower, upper] } = mount(range('data-hw-snap-to-marks="true"', marks)), controller = createRangeSlider(marked); expect(controller.value).toEqual([25, 50]); press(upper!, 'ArrowRight'); drag(lower!, 10); expect(controller.value).toEqual([0, 100]); expect([...marked.querySelectorAll<HTMLElement>('.hw-slider-mark')].map(item => item.dataset.active)).toEqual(['true', 'true', 'true', 'true']); expect(upper!.getAttribute('aria-valuetext')).toBe('City'); controller.destroy();
  });
});
