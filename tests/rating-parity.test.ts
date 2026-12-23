import '@angular/compiler';
import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule, platformBrowserTesting} from '@angular/platform-browser/testing';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {HwRatingComponent, HwRatingDisplayComponent} from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import {act, createElement as r} from 'react';
import {createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {createApp, createSSRApp, h, nextTick, reactive} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {afterEach, beforeAll, expect, it, vi} from 'vitest';
import { Rating as ReactRating, RatingDisplay as ReactRatingDisplay } from '../packages/react/src/rating';
import { Rating as VueRating, RatingDisplay as VueRatingDisplay } from '../packages/vue/src/rating';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const cleanup: Array<() => void | Promise<void>> = [];
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(async () => {for (const fn of cleanup.splice(0)) await fn(); TestBed.resetTestingModule(); document.body.replaceChildren();});

// The application's copy: the root name is the whole text alternative (decision D: no separate label).
const getValueLabel = (value: number, max: number) => `تقييم الخدمة: ${value} من ${max}`;
const getRatingLabel = (value: number, max: number) => `${value} من ${max}`;
async function display(adapter: string, extra: Record<string, unknown> = {}) {
  const host = document.createElement('div'); document.body.append(host);
  const state = {value: 3.5, max: 5, showValue: true, ...extra}; let sync: () => Promise<void>;
  if (adapter === 'react') {
    const root = createRoot(host); cleanup.push(async () => {await act(() => root.unmount());});
    sync = async () => {await act(() => root.render(r(ReactRatingDisplay, {...state, getValueLabel, id: 'score', className: 'consumer-score', dir: 'rtl'})));};
  } else if (adapter === 'vue') {
    const model = reactive({...state}); const app = createApp({render: () => h(VueRatingDisplay, {...model, getValueLabel, id: 'score', class: 'consumer-score', dir: 'rtl'})}); app.mount(host); cleanup.push(() => app.unmount());
    sync = async () => {Object.assign(model, state); await nextTick();};
  } else {
    const fixture = TestBed.createComponent(HwRatingDisplayComponent); host.append(fixture.nativeElement); cleanup.push(() => fixture.destroy());
    sync = async () => {fixture.componentRef.setInput('getValueLabel', getValueLabel); for (const [key, value] of Object.entries(state)) fixture.componentRef.setInput(key, value); fixture.detectChanges();};
  }
  await sync(); return {host, state, sync};
}
function expectScore(host: HTMLElement, score: number, max: number) {
  const root = host.querySelector<HTMLElement>('.hw-rating-display')!;
  expect(root.getAttribute('role')).toBe('img'); expect(root.getAttribute('aria-label')).toBe(`تقييم الخدمة: ${score} من ${max}`);
  expect(root.querySelector('.hw-rating-stars')?.getAttribute('aria-hidden')).toBe('true');
  const fills = [...root.querySelectorAll<HTMLElement>('.hw-rating-fill')]; expect(fills).toHaveLength(max);
  fills.forEach((fill, index) => expect(fill.style.getPropertyValue('--hw-rating-fill')).toBe(`${Math.min(1, Math.max(0, score - index)) * 100}%`));
  expect(root.querySelector('input, button, [tabindex]')).toBeNull();
}

async function input(adapter: string, controlled = false, extra: Record<string, unknown> = {}) {
  const host = document.createElement('form'); document.body.append(host);
  const state = {value: 3.9, max: 5, readOnly: false, disabled: false}; const changed = vi.fn(); let sync: () => Promise<void>;
  if (adapter === 'react') {
    const root = createRoot(host); cleanup.push(async () => {await act(() => root.unmount());});
    sync = async () => {await act(() => root.render(r(ReactRating, {...extra, label: 'التقييم', getRatingLabel, value: controlled ? state.value : undefined, defaultValue: state.value, max: state.max, readOnly: state.readOnly, disabled: state.disabled, name: 'score', required: true, onValueChange: changed})));};
  } else if (adapter === 'vue') {
    const model = reactive({...state}); const app = createApp({render: () => h(VueRating, {...extra, label: 'التقييم', getRatingLabel, modelValue: controlled ? model.value : undefined, defaultValue: model.value, max: model.max, readonly: model.readOnly, disabled: model.disabled, name: 'score', required: true, 'onUpdate:modelValue': changed})}); app.mount(host); cleanup.push(() => app.unmount());
    sync = async () => {Object.assign(model, state); await nextTick();};
  } else {
    const fixture = TestBed.createComponent(HwRatingComponent); host.append(fixture.nativeElement); cleanup.push(() => fixture.destroy()); fixture.componentInstance.valueChange.subscribe(changed);
    sync = async () => {fixture.componentRef.setInput('label', 'التقييم'); fixture.componentRef.setInput('getRatingLabel', getRatingLabel); fixture.componentRef.setInput('name', 'score'); fixture.componentRef.setInput('required', true); for (const [key, value] of Object.entries({...state, ...extra})) fixture.componentRef.setInput(key, value); fixture.detectChanges();};
  }
  await sync(); return {host, state, sync, changed, click: async (value: number) => {await act(async () => {host.querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click(); await nextTick();}); await sync();}};
}
const optionName = (node: HTMLInputElement) => node.getAttribute('aria-label');
function selected(host: HTMLElement) {return host.querySelector<HTMLInputElement>('input:checked')?.value ?? '';}

for (const adapter of ['react', 'vue', 'angular']) {
  it(`${adapter}: fractional aggregate display exposes one named score and decorative fill, without form controls`, async () => {
    const m = await display(adapter); expectScore(m.host, 3.5, 5); expect(m.host.querySelector('.hw-rating-score')?.textContent).toBe('3.5/5');
    m.state.value = 1.25; await m.sync(); expectScore(m.host, 1.25, 5);
    m.state.showValue = false; await m.sync(); expect(m.host.querySelector('.hw-rating-score')).toBeNull(); expectScore(m.host, 1.25, 5);
    if (adapter !== 'angular') {const root = m.host.querySelector('.hw-rating-display')!; expect(root.id).toBe('score'); expect(root.classList.contains('consumer-score')).toBe(true); expect(root.getAttribute('dir')).toBe('rtl');}
  });
  it(`${adapter}: nonfinite values and bounded maxima cannot create invalid aggregate scores`, async () => {
    const m = await display(adapter);
    for (const [value, max, expectedValue, expectedMax] of [[NaN, NaN, 0, 5], [Infinity, Infinity, 0, 5], [-Infinity, -Infinity, 0, 5], [-2, 0, 0, 1], [99, 99, 20, 20], [3.8, 3.9, 3, 3]]) {
      m.state.value = value; m.state.max = max; await m.sync(); expectScore(m.host, expectedValue, expectedMax);
    }
  });
  it(`${adapter}: integer input normalizes prefilled scores and maximum consistently without change emissions`, async () => {
    const m = await input(adapter, true); expect(selected(m.host)).toBe('3'); expect(m.host.querySelectorAll('input')).toHaveLength(5); expect(m.host.querySelector('input')?.required).toBe(true);
    for (const [value, max, expected, count] of [[NaN, NaN, '', 5], [Infinity, Infinity, '', 5], [-2, 0, '', 1], [99, 99, '20', 20], [3.8, 3.9, '3', 3]]) {
      m.state.value = value; m.state.max = max; await m.sync(); expect(selected(m.host)).toBe(expected); expect(m.host.querySelectorAll('input')).toHaveLength(count);
    }
    expect(m.changed).not.toHaveBeenCalled(); expect(new FormData(m.host).get('score')).toBe('3');
    expect([...m.host.querySelectorAll('input')].map(optionName)).toEqual(['1 من 3', '2 من 3', '3 من 3']);
  });
  it(`${adapter}: selection emits an integer and readonly or inherited disabled controls reject changes`, async () => {
    const m = await input(adapter); await m.click(4); expect(selected(m.host)).toBe('4'); expect(m.changed).toHaveBeenLastCalledWith(4);
    m.state.readOnly = true; await m.sync(); const before = selected(m.host); await m.click(2); expect(selected(m.host)).toBe(before); expect(m.changed).toHaveBeenCalledTimes(1);
    const key = new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true}); m.host.querySelector('input:checked')!.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
    m.state.readOnly = false; await m.sync(); const disabled = document.createElement('fieldset'); disabled.disabled = true; m.host.before(disabled); disabled.append(m.host);
    await m.click(1); expect(selected(m.host)).toBe(before); expect(m.changed).toHaveBeenCalledTimes(1); expect(new FormData(m.host).has('score')).toBe(false);
  });
}

for (const adapter of ['react', 'vue', 'angular']) {
  it(`[rating-markup] ${adapter}: writes the markup of the sheet, whole or in halves, with its look on the root`, async () => {
    const m = await input(adapter, false, {size: 'lg', variant: 'brand', getValueMessage: String}), root = m.host.querySelector('.hw-rating')!;
    expect([...root.attributes].filter(({name}) => /^data-/.test(name)).map(({name, value}) => [name, value]).sort()).toEqual([['data-size', 'lg'], ['data-variant', 'brand']]); expect(root.className).toBe('hw-field hw-rating');
    const tag = (node: Element): string => `${node.localName}${[...node.classList].map(name => `.${name}`).join('')}${node.hasAttribute('data-half') ? `[${node.getAttribute('data-half')}]` : ''}${node.children.length ? `(${[...node.children].map(tag).join()})` : ''}`;
    expect(tag(root)).toBe(`fieldset.hw-field.hw-rating(legend.hw-label(span.hw-required-marker),${Array(5).fill('label(input,span)').join()},span.hw-rating-text)`);
    expect([...root.querySelectorAll('label > span')].map(star => [star.getAttribute('aria-hidden'), star.textContent])).toEqual(Array(5).fill(['true', ''])); expect(root.hasAttribute('name')).toBe(false);
    const halves = await input(adapter, false, {step: 0.5});
    expect(tag(halves.host.querySelector('.hw-rating')!)).toBe(`fieldset.hw-field.hw-rating(legend.hw-label(span.hw-required-marker),${Array(5).fill('span.hw-rating-item(label[start](input,span),label[end](input,span))').join()})`);
    expect(halves.host.querySelector('.hw-rating')!.matches('[data-size], [data-variant]')).toBe(false);
  });
  it(`[rating-half] ${adapter}: ten named choices, of which one is submitted, and a score is rounded down to a half`, async () => {
    const m = await input(adapter, false, {step: 0.5}), radios = [...m.host.querySelectorAll('input')], values = Array.from({length: 10}, (_, index) => (index + 1) / 2);
    expect(radios.map(radio => [Number(radio.value), radio.name, optionName(radio)])).toEqual(values.map(value => [value, 'score', getRatingLabel(value, 5)]));
    expect(selected(m.host)).toBe('3.5'); expect(new FormData(m.host).getAll('score')).toEqual(['3.5']);
    await m.click(4); expect(new FormData(m.host).getAll('score')).toEqual(['4']); await m.click(4.5); expect(m.changed.mock.calls).toEqual([[4], [4.5]]); expect(new FormData(m.host).getAll('score')).toEqual(['4.5']);
    await act(async () => {m.host.reset(); await new Promise(resolve => queueMicrotask(resolve)); await nextTick();}); await m.sync(); expect(selected(m.host)).toBe('3.5');
  });
  it(`[rating-text] ${adapter}: a word follows the pointer, returns to the answer and is not read aloud`, async () => {
    const m = await input(adapter, false, {getValueMessage: (value: number, max: number) => `${['', 'ضعيف', 'مقبول', 'جيد', 'جيد جدًا', 'ممتاز'][value]} ${value}/${max}`}), root = m.host.querySelector('.hw-rating')!, word = m.host.querySelector('.hw-rating-text')!;
    const send = async (target: Element, type: string, pointerType = 'mouse') => {await act(async () => {target.dispatchEvent(new PointerEvent(type, {bubbles: type === 'pointerover', pointerType}));}); await m.sync();}, star = (value: number) => root.querySelector(`input[value="${value}"] + span`)!;
    expect(word.getAttribute('aria-hidden')).toBe('true'); expect(word.textContent).toBe('جيد 3/5');
    await send(star(5), 'pointerover'); expect(word.textContent).toBe('ممتاز 5/5'); await send(star(1), 'pointerover'); expect(word.textContent).toBe('ضعيف 1/5'); expect(m.changed).not.toHaveBeenCalled();
    await send(root, 'pointerleave'); expect(word.textContent).toBe('جيد 3/5'); await send(star(5), 'pointerover', 'touch'); expect(word.textContent).toBe('جيد 3/5');
    await m.click(4); expect(word.textContent).toBe('جيد جدًا 4/5'); m.state.readOnly = true; await m.sync(); await send(star(1), 'pointerover'); expect(word.textContent).toBe('جيد جدًا 4/5');
  });
  it(`[rating-text] ${adapter}: without an answer the word is empty and keeps its place`, async () => {
    const m = await input(adapter, true, {getValueMessage: String}); m.state.value = 0; await m.sync(); expect(m.host.querySelector('.hw-rating-text')!.textContent).toBe('');
  });
  it(`[rating-format] ${adapter}: the application writes the shown score, and the look stands on the root`, async () => {
    const m = await display(adapter, {formatValue: (value: number, max: number) => `${value} / ${max} نجوم`, size: 'sm', variant: 'brand'}), root = m.host.querySelector('.hw-rating-display')!;
    expect(root.querySelector('.hw-rating-score')!.textContent).toBe('3.5 / 5 نجوم'); expect([root.getAttribute('data-size'), root.getAttribute('data-variant')]).toEqual(['sm', 'brand']); expect(root.querySelector('.hw-rating-stars')!.textContent).toBe('');
  });
}

// A native reset is a value change made by the form, in the three adapters (Angular without Angular Forms).
for (const adapter of ['react', 'vue', 'angular']) it(`${adapter}: uncontrolled radio input resets to its original normalized score`, async () => {
  const m = await input(adapter); await m.click(5); expect(selected(m.host)).toBe('5'); const before = m.changed.mock.calls.length;
  await act(async () => {m.host.reset(); await new Promise(resolve => queueMicrotask(resolve)); await nextTick();}); await m.sync();
  expect(selected(m.host)).toBe('3'); expect(new FormData(m.host).get('score')).toBe('3'); expect(m.changed).toHaveBeenCalledTimes(before + 1); expect(m.changed).toHaveBeenLastCalledWith(3.9);
  await act(async () => {m.host.reset(); await new Promise(resolve => queueMicrotask(resolve)); await nextTick();}); await m.sync();
  expect(m.changed).toHaveBeenCalledTimes(before + 1);
});

it('angular: rating CVA preserves touch, reset and disabled behavior', () => {
  class Host {score = new FormControl(3); ratingLabel = getRatingLabel;}
  Component({standalone: true, imports: [ReactiveFormsModule, HwRatingComponent], template: '<hw-rating label="التقييم" name="score" [getRatingLabel]="ratingLabel" [formControl]="score" />'})(Host);
  const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); cleanup.push(() => fixture.destroy()); fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement; const control = fixture.componentInstance.score;
  host.querySelector<HTMLInputElement>('input[value="4"]')!.click(); fixture.detectChanges(); expect(control.value).toBe(4);
  host.querySelector<HTMLInputElement>('input[value="4"]')!.dispatchEvent(new Event('blur')); expect(control.touched).toBe(true);
  control.reset(); fixture.detectChanges(); expect(selected(host)).toBe(''); expect(control.value).toBeNull();
  control.disable(); fixture.detectChanges(); host.querySelector<HTMLInputElement>('input[value="2"]')!.click(); fixture.detectChanges(); expect(control.value).toBeNull(); expect(selected(host)).toBe('');
});

it('React and Vue SSR retain fractional fills and the supplied accessible Arabic score', async () => {
  const renderings = [renderToStaticMarkup(r(ReactRatingDisplay, {getValueLabel, value: 2.5})), await renderToString(createSSRApp({render: () => h(VueRatingDisplay, {getValueLabel, value: 2.5})}))];
  for (const html of renderings) {const host = document.createElement('div'); host.innerHTML = html; expectScore(host, 2.5, 5); expect(host.querySelector('.hw-rating-score')?.textContent).toBe('2.5/5');}
});

it('React and Vue render no invented score name or option names when the texts are missing', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const renderings = [renderToStaticMarkup(r(ReactRatingDisplay, {value: 2.5} as Parameters<typeof ReactRatingDisplay>[0])), await renderToString(createSSRApp({render: () => h(VueRatingDisplay, {value: 2.5})})),
      renderToStaticMarkup(r(ReactRating, {label: 'التقييم', name: 'score'} as Parameters<typeof ReactRating>[0])), await renderToString(createSSRApp({render: () => h(VueRating, {label: 'التقييم', name: 'score'})}))];
    for (const html of renderings) {
      const host = document.createElement('div'); host.innerHTML = html;
      expect(host.querySelector('.hw-rating-display')?.hasAttribute('aria-label') ?? false).toBe(false);
      expect([...host.querySelectorAll('input')].some(node => node.hasAttribute('aria-label'))).toBe(false);
      expect(host.textContent).not.toMatch(/ من /u);
    }
  } finally { warn.mockRestore(); }
});
