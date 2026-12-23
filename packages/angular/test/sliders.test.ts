import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { FormControl } from '@angular/forms';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const percent = (value: number) => `${value} percent`;
const range = (lower: number, upper: number) => `${lower} to ${upper}`;
const type = (input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
const press = (input: HTMLInputElement, key?: string) => { input.dispatchEvent(key ? new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }) : new MouseEvent('pointerdown', { bubbles: true, cancelable: true })); };
/** The browser moves the thumb: the values on the way, and `finish` at the release. */
const drag = (input: HTMLInputElement, ...values: number[]) => { press(input); for (const value of values) type(input, String(value)); };
const finish = (input: HTMLInputElement) => { input.dispatchEvent(new Event('change', { bubbles: true })); };
const styleOf = (element: Element, name = '--hw-slider-value') => (element as HTMLElement).style.getPropertyValue(name);
const parts = (element: Element) => [...element.children].map(child => `${child.localName}.${child.className.replaceAll(' ', '.')}`);
const inputsOf = (root: Element) => [...root.querySelectorAll<HTMLInputElement>('input[type="range"]')];
const marks = [{ value: 0, label: 'Village' }, { value: 25 }, { value: 50, label: 'Town' }, { value: 100, label: 'City' }];

describe('hw-slider value text', () => {
  it('[FMT-03][choices-6] by default there is no output element and no aria-valuetext', () => {
    const { root } = page(`<hw-slider label="Volume" [value]="30" />`);
    expect(root.querySelector('output')).toBeNull(); expect(root.querySelector('input')!.hasAttribute('aria-valuetext')).toBe(false);
  });

  it('[FMT-01] showValue without a formatter: output.hw-slider-value shows the value as it is, and the input has no aria-valuetext', () => {
    const { root, fixture } = page(`<hw-slider controlId="volume" label="Volume" showValue [value]="30" hint="Hint" />`);
    const output = root.querySelector('output')!, input = root.querySelector('input')!;
    expect(output.className).toBe('hw-slider-value'); expect(output.getAttribute('for')).toBe('volume'); expect(output.textContent).toBe('30'); expect(input.hasAttribute('aria-valuetext')).toBe(false);
    expect([...root.querySelector('.hw-field')!.children].map(child => child.localName)).toEqual(['label', 'input', 'output', 'p']);
    type(input, '55'); fixture.detectChanges(); expect(output.textContent).toBe('55');
  });

  it('[FMT-02] formatValue gives the output and aria-valuetext their text, and both follow the value', () => {
    const { root, fixture, update } = page(`<hw-slider label="Volume" showValue [formatValue]="percent" [value]="value" /><hw-slider label="Quiet" [formatValue]="percent" [value]="value" />`, { percent, value: 30 });
    const [shown, quiet] = [...root.querySelectorAll('hw-slider')];
    expect(shown!.querySelector('output')!.textContent).toBe('30 percent'); expect(shown!.querySelector('input')!.getAttribute('aria-valuetext')).toBe('30 percent');
    expect(quiet!.querySelector('output')).toBeNull(); expect(quiet!.querySelector('input')!.getAttribute('aria-valuetext')).toBe('30 percent');
    type(shown!.querySelector('input')!, '55'); fixture.detectChanges(); expect(shown!.querySelector('output')!.textContent).toBe('55 percent'); expect(shown!.querySelector('input')!.getAttribute('aria-valuetext')).toBe('55 percent');
    update({ value: 80 }); expect(quiet!.querySelector('input')!.getAttribute('aria-valuetext')).toBe('80 percent');
  });
});

describe('hw-range-slider structure and value text', () => {
  it('[RANGE-SLIDER-01][choices-9] the fieldset holds the legend, the row of the two labels, the track with the two inputs, the output, the hint and the error', () => {
    const { root } = page(`<hw-range-slider controlId="price" label="Price" lowerLabel="Minimum" upperLabel="Maximum" [getRangeLabel]="range" [value]="[20, 60]" hint="Hint" error="Error" />`, { range });
    const fieldset = root.querySelector('fieldset.hw-field.hw-range-slider')!;
    expect([...fieldset.children].map(child => `${child.localName}${child.className ? `.${child.className}` : ''}`)).toEqual(['legend.hw-label', 'div.hw-range-slider-labels', 'div.hw-range-slider-track', 'output.hw-range-slider-value', 'p.hw-hint', 'p.hw-error']);
    const inputs = [...fieldset.querySelectorAll<HTMLInputElement>('.hw-range-slider-track > input.hw-slider')];
    expect(inputs.map(input => [input.id, input.required, ...[...input.labels!].map(label => [label.className, label.textContent])])).toEqual([['price-lower', false, ['hw-label', 'Minimum']], ['price-upper', false, ['hw-label', 'Maximum']]]);
    expect(fieldset.querySelector('output')!.getAttribute('for')).toBe('price-lower price-upper'); expect(fieldset.getAttribute('aria-describedby')).toBe('price-hint price-error');
  });

  it('[FMT-02] formatValue gives each thumb its aria-valuetext; without it the inputs have none', () => {
    const { root } = page(`<hw-range-slider lowerLabel="Minimum" upperLabel="Maximum" [formatValue]="percent" [value]="[20, 60]" /><hw-range-slider lowerLabel="Minimum" upperLabel="Maximum" [value]="[20, 60]" readOnly />`, { percent });
    const [formatted, plain] = [...root.querySelectorAll('hw-range-slider')];
    expect([...formatted!.querySelectorAll('input')].map(input => input.getAttribute('aria-valuetext'))).toEqual(['20 percent', '60 percent']);
    expect([...plain!.querySelectorAll('input')].map(input => input.getAttribute('aria-valuetext'))).toEqual([null, null]); expect([...plain!.querySelectorAll('input')].map(input => input.getAttribute('aria-readonly'))).toEqual(['true', 'true']);
  });

  it('[RANGE-SLIDER-03][choices-8] `name` submits both thumbs in lower, upper order, lowerName and upperName override it, `form` reaches both inputs and the fieldset has neither', () => {
    const { root } = page(`<form id="outside"></form><form id="inside"><hw-range-slider label="Shared" lowerLabel="Minimum" upperLabel="Maximum" name="price" [value]="[10, 90]" /><hw-range-slider label="Split" lowerLabel="Minimum" upperLabel="Maximum" name="ignored" lowerName="from" upperName="to" [value]="[1, 2]" /></form><hw-range-slider label="External" lowerLabel="Minimum" upperLabel="Maximum" name="external" form="outside" [value]="[3, 4]" />`);
    const outside = root.querySelector<HTMLFormElement>('#outside')!, inside = root.querySelector<HTMLFormElement>('#inside')!; const data = new FormData(inside);
    expect(data.getAll('price')).toEqual(['10', '90']); expect([data.get('from'), data.get('to'), data.get('ignored')]).toEqual(['1', '2', null]);
    expect(new FormData(outside).getAll('external')).toEqual(['3', '4']);
    for (const fieldset of root.querySelectorAll('fieldset')) { expect(fieldset.hasAttribute('name')).toBe(false); expect(fieldset.hasAttribute('form')).toBe(false); }
  });

  it('[FMT-04][R16] without getRangeLabel no output and no separator is rendered; with it the output shows its result and follows the thumbs', () => {
    const { root, fixture } = page(`<hw-range-slider lowerLabel="Minimum" upperLabel="Maximum" [value]="[20, 60]" /><hw-range-slider lowerLabel="Minimum" upperLabel="Maximum" [getRangeLabel]="range" [value]="[20, 60]" />`, { range });
    const [plain, labelled] = [...root.querySelectorAll('hw-range-slider')];
    expect(plain!.querySelector('output')).toBeNull(); expect(plain!.textContent).toBe('MinimumMaximum');
    const output = labelled!.querySelector('output')!; expect(output.textContent).toBe('20 to 60');
    type(labelled!.querySelectorAll('input')[0]!, '35'); fixture.detectChanges(); expect(output.textContent).toBe('35 to 60');
  });
});

// packages/react/react.slider.test.tsx and packages/vue/test/slider.test.ts say the same for their adapter.
describe('the parts of a slider', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('[SLIDER-LIMITS-01] the ends of the scale stand below the track and are read after the hint and before the error', () => {
    const { root, update } = page(`<hw-slider controlId="s" label="Volume" [hint]="more ? 'Hint' : ''" [error]="more ? 'Error' : ''" [minLabel]="more ? 'Quiet' : ''" [maxLabel]="end" [aria-describedby]="more ? 'own' : null" />`, { more: true, end: 'Loud' }), field = root.querySelector('.hw-field')!, input = inputsOf(root)[0]!;
    expect(parts(field)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'p.hw-hint', 'p.hw-error']);
    expect([...root.querySelectorAll('.hw-slider-limits > span')].map(end => [end.className, end.id, end.textContent])).toEqual([['hw-slider-min', 's-min', 'Quiet'], ['hw-slider-max', 's-max', 'Loud']]);
    expect(input.getAttribute('aria-describedby')).toBe('own s-hint s-min s-max s-error');
    update({ more: false }); expect(root.querySelector('.hw-slider-limits')!.children).toHaveLength(1); expect(input.getAttribute('aria-describedby')).toBe('s-max');
    update({ end: '' }); expect(root.querySelector('.hw-slider-limits')).toBeNull(); expect(input.hasAttribute('aria-describedby')).toBe(false);
  });
  it('[SLIDER-LIMITS-01] they describe both thumbs of a range, whose hint and error stay with the group', () => {
    const { root } = page(`<hw-range-slider controlId="p" label="Price" lowerLabel="From" upperLabel="To" hint="Hint" error="Error" minLabel="0" maxLabel="100 or more" />`);
    expect(inputsOf(root).map(input => input.getAttribute('aria-describedby'))).toEqual(['p-min p-max', 'p-min p-max']); expect(root.querySelector('fieldset')!.getAttribute('aria-describedby')).toBe('p-hint p-error'); expect(root.querySelector('.hw-slider-limits')!.textContent).toBe('0100 or more');
  });

  it('[SLIDER-TRACK-03] the filled part follows the value, and begins at the origin', () => {
    const { root, fixture, update } = page(`<hw-slider label="Change" [min]="-10" [max]="10" [value]="5" [origin]="origin" />`, { origin: 0 as number | undefined }), input = inputsOf(root)[0]!;
    expect([styleOf(input), styleOf(input, '--hw-slider-origin')]).toEqual(['0.75', '0.5']); drag(input, -10); fixture.detectChanges(); expect(styleOf(input)).toBe('0'); update({ origin: undefined }); expect(styleOf(input, '--hw-slider-origin')).toBe('');
  });
  it('[SLIDER-SCALE-01] a value outside 0 to 100 is shown on a longer scale, and comes back when a shorter scale grows again', () => {
    const { root, update } = page(`<hw-slider label="Volume" [value]="150" [max]="max" />`, { max: 200 }), input = inputsOf(root)[0]!; expect(input.value).toBe('150');
    // A browser limits the value as soon as the scale is shorter. jsdom does it when the value is set.
    update({ max: 120 }); input.value = '150'; expect(input.value).toBe('120'); update({ max: 200 }); expect(input.value).toBe('150');
  });

  it('[SLIDER-START-02] without a value a slider starts in the middle of its scale on a step, comes back to it with a reset and does not report it', async () => {
    const changed = vi.fn(), { root, fixture } = page(`<form><hw-slider label="Volume" name="volume" [min]="0" [max]="10" [step]="3" (valueChange)="changed($event)" (committed)="changed($event)" /></form>`, { changed }), input = inputsOf(root)[0]!, form = root.querySelector('form')!;
    expect(input.value).toBe('6'); expect(changed).not.toHaveBeenCalled(); drag(input, 9); finish(input); changed.mockClear();
    form.reset(); await Promise.resolve(); await Promise.resolve(); fixture.detectChanges(); expect(new FormData(form).get('volume')).toBe('6'); expect(changed.mock.calls).toEqual([[6]]);
  });
  it('[SLIDER-START-02] it is shown for null in Angular Forms too, and a range without a value is the whole scale', () => {
    const control = new FormControl<number | null>(null), { root } = page(`<hw-slider label="Volume" [max]="40" [formControl]="control" /><hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [min]="5" [max]="20" />`, { control });
    expect(inputsOf(root).map(input => input.value)).toEqual(['20', '5', '20']); expect(control.value).toBeNull(); control.setValue(10); expect(control.value).toBe(10);
  });

  it('[SLIDER-COMMIT-02] a finished change is reported once, after the values on the way', () => {
    const calls: string[] = [], { root } = page(`<hw-slider label="Volume" [value]="10" (valueChange)="calls.push('value ' + $event)" (committed)="calls.push('commit ' + $event)" />`, { calls }), input = inputsOf(root)[0]!;
    drag(input, 20, 30); finish(input); expect(calls).toEqual(['value 20', 'value 30', 'commit 30']);
    // The browser sends no change for a movement that ends where it began, and the next press starts anew.
    calls.length = 0; drag(input, 40, 30); drag(input, 31); finish(input); expect(calls.at(-1)).toBe('commit 31');
  });
  it('[SLIDER-COMMIT-02] it is not reported for a reset, a value of the application, a movement back to the first value and a read-only slider', async () => {
    const committed = vi.fn(), { root, update } = page(`<form><hw-slider label="Volume" [value]="value" [readOnly]="fixed" (committed)="committed($event)" /></form>`, { committed, value: 10, fixed: false }), input = inputsOf(root)[0]!;
    update({ value: 50 }); finish(input); drag(input, 60, 50); finish(input); root.querySelector('form')!.reset(); await Promise.resolve(); await Promise.resolve();
    update({ fixed: true }); drag(input, 70); finish(input); expect(input.value).toBe('10'); expect(committed).not.toHaveBeenCalled();
  });
  it('[SLIDER-COMMIT-02] a range reports the pair as it was limited', () => {
    const committed = vi.fn(), { root } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [value]="[20, 60]" (committed)="committed($event)" />`, { committed }), [lower, upper] = inputsOf(root);
    drag(lower!, 80); expect([lower!.value, upper!.value]).toEqual(['60', '60']); finish(lower!); expect(committed.mock.calls).toEqual([[[60, 60]]]);
  });

  it('[SLIDER-VALUE-01] the shown value stands beside the label or over the thumb, and is no live region', () => {
    const { root, update } = page(`<hw-slider controlId="s" label="Volume" [value]="25" [showValue]="shown" [valuePlacement]="placement" [formatValue]="percent" hint="Hint" minLabel="0" maxLabel="100" />`, { percent, shown: true, placement: 'label' }), field = root.querySelector<HTMLElement>('.hw-field')!, output = root.querySelector('output')!;
    expect(field.dataset.valuePlacement).toBe('label'); expect(parts(field)).toEqual(['label.hw-label', 'input.hw-slider', 'div.hw-slider-limits', 'output.hw-slider-value', 'p.hw-hint']);
    expect([output.textContent, output.getAttribute('for'), output.getAttribute('aria-live'), styleOf(output)]).toEqual(['25 percent', 's', 'off', '0.25']);
    update({ placement: 'thumb' }); expect(field.dataset.valuePlacement).toBe('thumb'); update({ shown: false }); expect(field.hasAttribute('data-value-placement')).toBe(false); expect(root.querySelector('output')).toBeNull();
  });
  it('[SLIDER-VALUE-02] of a range it stands beside the label of each thumb', () => {
    const { root } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [value]="[20, 60]" showValue [formatValue]="percent" getRangeLabel="{lower} to {upper}" />`, { percent }), outputs = [...root.querySelectorAll('.hw-range-slider-labels output')];
    expect(outputs.map(output => [output.className, output.textContent, output.getAttribute('for'), output.getAttribute('aria-live')])).toEqual(inputsOf(root).map((input, index) => ['hw-slider-value', ['20 percent', '60 percent'][index], input.id, 'off']));
    expect(root.querySelector('.hw-range-slider-value')!.getAttribute('aria-live')).toBe('off'); expect(inputsOf(root).map(input => input.labels![0]!.textContent)).toEqual(['From', 'To']);
  });

  it('[SLIDER-MARKS-04] the marks stand below the track, hidden from assistive technology, and show how far the fill reaches', () => {
    const { root, fixture } = page(`<hw-slider label="Place" [marks]="marks" [value]="30" />`, { marks }), list = root.querySelector('.hw-slider-marks')!, input = inputsOf(root)[0]!;
    expect(list.getAttribute('aria-hidden')).toBe('true'); expect(list.previousElementSibling).toBe(input);
    const shown = () => [...list.children].map(mark => [styleOf(mark, '--hw-slider-mark'), (mark as HTMLElement).dataset.active, mark.textContent]); expect(shown()).toEqual([['0', 'true', 'Village'], ['0.25', 'true', ''], ['0.5', undefined, 'Town'], ['1', undefined, 'City']]);
    drag(input, 60); fixture.detectChanges(); expect(shown()[2]).toEqual(['0.5', 'true', 'Town']); expect(input.value).toBe('60'); expect(warn).not.toHaveBeenCalled();
  });
  it('[SLIDER-MARKS-02] a mark outside the scale is left out with a warning', () => { const { root } = page(`<hw-slider label="Place" [marks]="marks" [max]="60" />`, { marks }); expect(root.querySelectorAll('.hw-slider-mark')).toHaveLength(3); expect(warn).toHaveBeenCalledTimes(1); });
  it('[SLIDER-MARKS-05] with snapToMarks only their values are possible, and a mark is read by its label', () => {
    const changed = vi.fn(), committed = vi.fn(), { root, fixture, update } = page(`<hw-slider label="Place" [marks]="marks" snapToMarks [formatValue]="format" (valueChange)="changed($event)" (committed)="committed($event)" />`, { marks: marks.slice(1), changed, committed, format: undefined as ((value: number) => string) | undefined }), input = inputsOf(root)[0]!, read = () => { fixture.detectChanges(); return input.getAttribute('aria-valuetext'); };
    expect([input.min, input.max, input.step, input.value, read()]).toEqual(['25', '100', 'any', '50', 'Town']);
    drag(input, 60, 90); expect(input.value).toBe('100'); finish(input); expect([changed.mock.calls, committed.mock.calls]).toEqual([[[100]], [[100]]]); expect(read()).toBe('City');
    press(input, 'ArrowLeft'); press(input, 'ArrowLeft'); press(input, 'ArrowLeft'); expect(input.value).toBe('25'); expect(committed.mock.calls).toEqual([[100], [50], [25]]); expect(read()).toBeNull();
    update({ format: value => `${value} km` }); expect(read()).toBe('25 km');
  });
  it('[SLIDER-MARKS-05] both thumbs of a range stop at marks', () => {
    const committed = vi.fn(), { root, fixture } = page(`<hw-range-slider label="Size" lowerLabel="From" upperLabel="To" [marks]="marks" snapToMarks [value]="[0, 50]" (committed)="committed($event)" />`, { marks, committed }), [lower, upper] = inputsOf(root);
    drag(lower!, 30); press(upper!, 'ArrowRight'); fixture.detectChanges(); expect([lower!.value, upper!.value]).toEqual(['25', '100']); expect(committed.mock.calls).toEqual([[[25, 100]]]); expect([...root.querySelectorAll<HTMLElement>('.hw-slider-mark')].map(mark => mark.dataset.active)).toEqual([undefined, 'true', 'true', 'true']);
  });

  it('[RANGE-TRACK-06] two thumbs share one track, and each has the whole scale', () => {
    const { root } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [min]="10" [max]="110" [step]="5" [value]="[30, 70]" readOnly /><hw-range-slider label="Plain" lowerLabel="From" upperLabel="To" />`), track = root.querySelector<HTMLElement>('.hw-range-slider-track')!, [lower, upper, ...plain] = inputsOf(root);
    expect([lower!, upper!].map(input => [input.parentElement, input.min, input.max, input.step, input.value])).toEqual([[track, '10', '110', '5', '30'], [track, '10', '110', '5', '70']]); expect(plain.map(input => input.hasAttribute('step'))).toEqual([false, false]);
    expect([track.dataset.joined, track.dataset.equal, track.dataset.readonly, styleOf(track, '--hw-range-start'), styleOf(track, '--hw-range-end')]).toEqual(['true', undefined, 'true', '0.2', '0.6']);
  });
  it('[RANGE-TRACK-07] a thumb stops at the other one in the same event, and two at one value are marked', () => {
    const changed = vi.fn(), { root, fixture } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [value]="[20, 60]" (valueChange)="changed($event)" />`, { changed }), [lower, upper] = inputsOf(root), track = root.querySelector<HTMLElement>('.hw-range-slider-track')!;
    type(lower!, '90'); expect(lower!.value).toBe('60'); fixture.detectChanges(); expect(track.dataset.equal).toBe('true'); drag(upper!, 80); fixture.detectChanges(); expect(track.dataset.equal).toBeUndefined(); expect(changed.mock.calls).toEqual([[[60, 60]], [[60, 80]]]);
  });
  it('[RANGE-TRACK-08] a press on the track moves the nearer thumb', () => {
    const committed = vi.fn(), { root } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [value]="[20, 60]" (committed)="committed($event)" />`, { committed }), [lower, upper] = inputsOf(root), track = root.querySelector<HTMLElement>('.hw-range-slider-track')!; vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 420 } as DOMRect);
    const point = (target: EventTarget, name: string) => target.dispatchEvent(new PointerEvent(name, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX: 370 })); point(track, 'pointerdown'); expect([lower!.value, upper!.value]).toEqual(['20', '90']); expect(document.activeElement).toBe(upper); point(document, 'pointerup'); expect(committed.mock.calls).toEqual([[[20, 90]]]);
  });
  it('[RANGE-DISTANCE-03] a thumb stops at the distance, and a pair of the application that is closer is shown as it is', () => {
    const changed = vi.fn(), { root } = page(`<hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [minDistance]="20" [value]="[50, 60]" (valueChange)="changed($event)" />`, { changed }), [lower, upper] = inputsOf(root); expect([lower!.value, upper!.value]).toEqual(['50', '60']);
    drag(upper!, 61); drag(lower!, 65); expect([lower!.value, upper!.value]).toEqual(['50', '70']); expect(changed.mock.calls).toEqual([[[50, 70]]]);
  });
});
