import { missingTextWarnings } from './fixtures/texts';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { HwRadioGroupComponent } from '@hawiyah/angular';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { markup, page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const options = [
  { value: 'post', label: 'بالبريد', description: 'يصل خلال خمسة أيام عمل' },
  { value: 'branch', label: 'من الفرع' },
  { value: 'courier', label: 'مع مندوب', disabled: true },
];
const attributes = 'label="طريقة الاستلام" name="delivery" [options]="options"';
type State = Record<string, unknown>;
/** Helpers for the first radio group in a page. */
function helpers<T extends { root: HTMLElement; update: () => void }>(rendered: T) {
  const { root, update } = rendered;
  const group = () => root.querySelector('fieldset')!, form = () => root.querySelector('form')!;
  const radios = () => [...root.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  return {
    ...rendered, group, form, radios,
    checked: () => radios().filter(radio => radio.checked).map(radio => radio.value),
    click: async (index: number) => { radios()[index]!.click(); await Promise.resolve(); update(); },
    submit: () => { form().requestSubmit(); update(); },
    /** The reset is reported in the microtask after a scripted reset. */
    reset: async () => { form().reset(); await Promise.resolve(); await Promise.resolve(); update(); },
    submitted: () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`),
  };
}
const view = (template: string, state: State = {}) => helpers(page<State>(template, { options, ...state }));
/** The same helpers around a group bound to a form control; the shared page has no Angular Forms directives. */
function formView(control: FormControl, state: State = {}) {
  class Host { constructor() { Object.assign(this, { options, control }, state); } }
  Component({ standalone: true, imports: [ReactiveFormsModule, HwRadioGroupComponent], template: `<form ngNoForm><hw-radio-group ${attributes} [formControl]="control" (valueChange)="changed?.($event)" /></form>` })(Host);
  const fixture = TestBed.createComponent(Host), root = fixture.nativeElement as HTMLElement; document.body.append(root); fixture.detectChanges();
  const update = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
  return helpers({ root, update });
}

it('[rg-markup] renders the documented fieldset with Arabic text in a right-to-left page', () => {
  const { group, checked } = view(`<div dir="rtl"><hw-radio-group controlId="delivery" ${attributes} value="branch" required hint="اختر طريقة واحدة" error="اختر طريقة الاستلام" /></div>`);
  const input = (index: number, extra: string) => `id="delivery-${index}" name="delivery" ${extra}`;
  expect(markup(group())).toBe('<fieldset aria-describedby="delivery-hint delivery-error" aria-invalid="true" class="hw-field hw-radio-group" data-orientation="vertical" id="delivery">'
    + '<legend class="hw-label">طريقة الاستلام<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + `<label class="hw-choice" for="delivery-0"><input aria-describedby="delivery-0-description" aria-labelledby="delivery-0-label" class="hw-radio" ${input(0, 'required="" type="radio" value="post"')}></input><span id="delivery-0-label">بالبريد</span><span class="hw-choice-description" id="delivery-0-description">يصل خلال خمسة أيام عمل</span></label>`
    + `<label class="hw-choice" for="delivery-1"><input class="hw-radio" ${input(1, 'required="" type="radio" value="branch"')}></input>من الفرع</label>`
    + `<label class="hw-choice" for="delivery-2"><input class="hw-radio" disabled="" ${input(2, 'required="" type="radio" value="courier"')}></input>مع مندوب</label></div>`
    + '<p class="hw-hint" id="delivery-hint">اختر طريقة واحدة</p><p class="hw-error" id="delivery-error">اختر طريقة الاستلام</p></fieldset>');
  expect(checked()).toEqual(['branch']); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false);
});
it('[rg-orientation] writes the orientation and hides the legend visually on request', () => {
  const { group } = view(`<hw-radio-group ${attributes} orientation="horizontal" labelHidden />`);
  expect(group().dataset['orientation']).toBe('horizontal'); expect(group().firstElementChild!.className).toBe('hw-label hw-sr-only'); expect(group().firstElementChild!.textContent).toBe('طريقة الاستلام');
});
it('[rg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning', () => {
  const warnings = missingTextWarnings(); const { root } = view(`<h2 id="heading">Delivery</h2><hw-radio-group aria-label="Delivery" [options]="options" /><hw-radio-group aria-labelledby="heading" [options]="options" />`);
  const groups = [...root.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend'))).toEqual([null, null]); expect(groups[0]!.getAttribute('aria-label')).toBe('Delivery'); expect(groups[1]!.getAttribute('aria-labelledby')).toBe('heading'); expect(warnings).toEqual([]);
});
it('[rg-missing-label] a missing label renders no legend and warns once', () => {
  const warnings = missingTextWarnings(); const { root } = view('<hw-radio-group [options]="options" /><hw-radio-group [options]="options" />');
  expect(root.querySelector('legend')).toBeNull(); expect(root.querySelector('fieldset[aria-label], fieldset[aria-labelledby]')).toBeNull(); expect(warnings.map(message => message.split('.')[0])).toEqual(['Hawiyah: hw-radio-group requires "label"']);
});
it('[rg-choose] a click chooses one option and reports it once', async () => {
  const changed = vi.fn(); const { click, checked, submitted } = view(`<form><hw-radio-group ${attributes} (valueChange)="changed($event)" /></form>`, { changed });
  expect(checked()).toEqual([]); expect(submitted()).toEqual([]);
  await click(0); expect(checked()).toEqual(['post']); await click(1); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await click(1); await click(2);
  expect(changed.mock.calls).toEqual([['post'], ['branch']]);
});
it('[rg-keyboard] leaves the arrow keys and Space to the native radios, which share a generated name', () => {
  const { root, radios } = view('<hw-radio-group label="A" [options]="options" /><hw-radio-group label="B" [options]="options" />');
  const names = [...root.querySelectorAll('fieldset')].map(item => new Set([...item.querySelectorAll('input')].map(input => input.name)));
  expect(names.map(set => set.size)).toEqual([1, 1]); expect([...names[0]!][0]).toBeTruthy(); expect([...names[0]!][0]).not.toBe([...names[1]!][0]);
  for (const key of ['ArrowDown', 'ArrowLeft', ' ']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(root.querySelector('[role], [tabindex]')).toBeNull();
});
it('[rg-name-empty] an empty name is no name: the radios still form one group', () => {
  const { radios } = view('<hw-radio-group controlId="delivery" label="A" name="" [options]="options" />'); expect(radios().map(radio => radio.name)).toEqual(['delivery', 'delivery', 'delivery']);
});
it('[rg-controlled] shows the value the application writes, and the old one when a form model refuses the choice', async () => {
  const control = new FormControl('post', { nonNullable: true }); const refuse = control.valueChanges.subscribe(value => { if (value === 'branch') control.setValue('post', { emitEvent: false }); });
  const bound = view(`<hw-radio-group ${attributes} [value]="value" />`, { value: 'post' }); expect(bound.checked()).toEqual(['post']);
  bound.update({ value: 'branch' }); expect(bound.checked()).toEqual(['branch']); bound.update({ value: '' }); expect(bound.checked()).toEqual([]);
  bound.root.remove();
  const { click, checked } = formView(control); await click(1);
  expect(control.value).toBe('post'); expect(checked()).toEqual(['post']); refuse.unsubscribe();
});
it('[rg-form] the native radios carry form, required and disabled', () => {
  const { radios, form, group, submitted, update } = view(`<form id="outer"></form><hw-radio-group ${attributes} form="outer" required value="post" [disabled]="disabled" />`, { disabled: false });
  expect(radios().every(radio => radio.form === form() && radio.required)).toBe(true); expect(group().hasAttribute('form')).toBe(false); expect(submitted()).toEqual(['delivery=post']);
  update({ disabled: true }); expect(group().disabled).toBe(true); expect(radios().every(radio => radio.disabled)).toBe(true); expect(submitted()).toEqual([]);
});
it('[rg-form-model] a form of Angular Forms is sent with an empty required group: required is an error of the form model, which the application shows through error', async () => {
  const control = new FormControl(''), sent = vi.fn();
  class Host { options = options; model = new FormGroup({ delivery: control }); send() { control.markAsTouched(); sent(control.errors); } get error() { return control.touched && control.hasError('required') ? 'اختر طريقة الاستلام' : ''; } }
  Component({ standalone: true, imports: [ReactiveFormsModule, HwRadioGroupComponent], template: `<form [formGroup]="model" (ngSubmit)="send()"><hw-radio-group ${attributes} formControlName="delivery" required [error]="error" /></form>` })(Host);
  const fixture = TestBed.createComponent(Host), root = fixture.nativeElement as HTMLElement; document.body.append(root); fixture.detectChanges();
  const { group, form, submit, click } = helpers({ root, update: () => fixture.detectChanges() });
  expect(form().noValidate).toBe(true); expect(group().hasAttribute('aria-invalid')).toBe(false);
  submit(); expect(sent.mock.calls).toEqual([[{ required: true }]]); expect(root.querySelector('.hw-error')!.textContent).toBe('اختر طريقة الاستلام'); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click(1); expect(control.value).toBe('branch'); expect(control.errors).toBeNull(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-reset] a form reset restores the default and reports it once', async () => {
  const changed = vi.fn(); const { reset, click, checked, submitted } = view(`<form><hw-radio-group ${attributes} value="branch" (valueChange)="changed($event)" /></form>`, { changed });
  await reset(); expect(changed).not.toHaveBeenCalled(); expect(checked()).toEqual(['branch']);
  await click(0); changed.mockClear(); await reset();
  expect(changed.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await reset(); expect(changed).toHaveBeenCalledTimes(1);
});
it('[rg-reset-controlled] after a reset the group shows the value the form model keeps', async () => {
  const control = new FormControl('post'); const changed = vi.fn(); const { reset, checked, submitted } = formView(control, { changed });
  await reset(); expect(control.value).toBe('post'); expect(changed).not.toHaveBeenCalled(); expect(checked()).toEqual(['post']); expect(submitted()).toEqual(['delivery=post']);
});
it('[rg-invalid] a failed submission marks the fieldset until the value is valid or the form resets', async () => {
  const { group, root, submit, click, reset } = view(`<form><hw-radio-group ${attributes} required /></form>`);
  expect(group().hasAttribute('aria-invalid')).toBe(false);
  submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(root.querySelector('.hw-error')).toBeNull();
  await click(1); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); submit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await reset(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-controlled] stays invalid while the application keeps the empty value, and clears when it sets one', () => {
  const { group, submit, update } = view(`<form><hw-radio-group ${attributes} required [value]="value" /></form>`, { value: '' });
  submit(); update({ value: 'unknown' }); expect(group().getAttribute('aria-invalid')).toBe('true');
  update({ value: 'branch' }); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-disabled] a group that is disabled after a failed submission is no longer invalid', () => {
  const { group, submit, update } = view(`<form><hw-radio-group ${attributes} required [disabled]="disabled" /></form>`, { disabled: false });
  submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); update({ disabled: true }); expect(group().hasAttribute('aria-invalid')).toBe(false); update({ disabled: false }); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-describe] joins the ids of the application, the hint and the error, in that order', () => {
  const { group, root, update } = view(`<p id="note">Note</p><hw-radio-group controlId="g" ${attributes} aria-describedby="note" hint="Hint" [error]="error" />`, { error: '' });
  expect(group().getAttribute('aria-describedby')).toBe('note g-hint'); expect(group().hasAttribute('aria-invalid')).toBe(false);
  update({ error: 'Error' }); expect(group().getAttribute('aria-describedby')).toBe('note g-hint g-error'); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(root.querySelector('.hw-error')!.hasAttribute('role')).toBe(false);
});
it('[rg-readonly] a read-only group keeps its value in the form and refuses pointer and keyboard, then edits again', async () => {
  const changed = vi.fn(); const { radios, click, checked, submitted, update } = view(`<form><hw-radio-group ${attributes} value="post" [readOnly]="readOnly" (valueChange)="changed($event)" /></form>`, { readOnly: true, changed });
  expect(radios().every(radio => radio.readOnly && radio.getAttribute('aria-disabled') === 'true')).toBe(true); expect(radios()[0]!.disabled).toBe(false);
  await click(1); expect(checked()).toEqual(['post']); expect(changed).not.toHaveBeenCalled(); expect(submitted()).toEqual(['delivery=post']);
  const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(arrow); expect(arrow.defaultPrevented).toBe(true);
  update({ readOnly: false }); expect(radios()[0]!.hasAttribute('aria-disabled')).toBe(false); await click(1); expect(checked()).toEqual(['branch']); expect(changed.mock.calls).toEqual([['branch']]);
});
it('[rg-field] a surrounding hw-field gives the id, the name, the descriptions, required and the invalid state', () => {
  const { group, root, radios } = view('<hw-field controlId="city" label="City" hint="Field hint" error="Choose a city" required><hw-radio-group [options]="options" hint="Own hint" /></hw-field>');
  expect(group().id).toBe('city'); expect(group().getAttribute('aria-labelledby')).toBe('city-label'); expect(root.querySelector('legend')).toBeNull(); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(radios().every(radio => radio.required)).toBe(true);
  expect(group().getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Choose a city', 'Own hint']);
  const ids = [...root.querySelectorAll('[id]')].map(element => element.id); expect(new Set(ids).size).toBe(ids.length);
});
it('[rg-native] keeps class and id on the host and reports focus entering and leaving the group', () => {
  const seen = vi.fn(); const { root, radios } = view(`<hw-radio-group id="host" class="extra" ${attributes} (focused)="seen('focus')" (blurred)="seen('blur')" /><button>After</button>`, { seen });
  const host = root.querySelector('hw-radio-group')!; expect(host.id).toBe('host'); expect(host.className).toBe('extra');
  radios()[0]!.focus(); radios()[1]!.focus(); root.querySelector('button')!.focus(); expect(seen.mock.calls).toEqual([['focus'], ['blur']]);
});
it('[rg-cleanup] a destroyed group no longer follows the form', async () => {
  const changed = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  const { fixture, click } = view(`<hw-radio-group ${attributes} form="kept" (valueChange)="changed($event)" />`, { changed }); await click(0); fixture.destroy(); changed.mockClear();
  outer.reset(); await Promise.resolve(); await Promise.resolve(); expect(changed).not.toHaveBeenCalled();
});
