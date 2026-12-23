import { missingTextWarnings } from './fixtures/texts';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { HwCheckboxGroupComponent } from '@hawiyah/angular';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { markup, page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const options = [
  { value: 'fax', label: 'الفاكس', disabled: true },
  { value: 'mail', label: 'البريد الإلكتروني', description: 'تصل الرسالة فورًا' },
  { value: 'sms', label: 'رسالة نصية' },
  { value: 'app', label: 'التطبيق' },
];
const attributes = 'label="قنوات التواصل" name="channels" [options]="options"';
type State = Record<string, unknown>;
/** Helpers for the first checkbox group in a page. */
function helpers<T extends { root: HTMLElement; update: () => void }>(rendered: T) {
  const { root, update } = rendered;
  const group = () => root.querySelector('fieldset')!, form = () => root.querySelector('form')!;
  const boxes = () => [...root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')], box = (value: string) => boxes().find(input => input.value === value)!;
  return {
    ...rendered, group, form, boxes, box,
    checked: () => boxes().filter(input => input.checked).map(input => input.value),
    messages: () => boxes().map(input => input.validationMessage),
    click: async (value: string) => { box(value).click(); await Promise.resolve(); update(); },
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
  Component({ standalone: true, imports: [ReactiveFormsModule, HwCheckboxGroupComponent], template: `<form ngNoForm><hw-checkbox-group ${attributes} [formControl]="control" (valueChange)="changed?.($event)" /></form>` })(Host);
  const fixture = TestBed.createComponent(Host), root = fixture.nativeElement as HTMLElement; document.body.append(root); fixture.detectChanges();
  const update = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
  return helpers({ root, update });
}

it('[cg-markup] renders the documented fieldset with Arabic text in a right-to-left page', () => {
  const { group, checked } = view(`<div dir="rtl"><hw-checkbox-group controlId="channels" ${attributes} [value]="['sms', 'app']" required requiredMessage="اختر قناة واحدة على الأقل" hint="قناة واحدة على الأقل" error="اختر قناة" /></div>`);
  expect(markup(group())).toBe('<fieldset aria-describedby="channels-hint channels-error" aria-invalid="true" class="hw-field hw-checkbox-group" data-orientation="vertical" id="channels">'
    + '<legend class="hw-label">قنوات التواصل<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + '<label class="hw-choice" for="channels-0"><input class="hw-checkbox" disabled="" id="channels-0" name="channels" type="checkbox" value="fax"></input>الفاكس</label>'
    + '<label class="hw-choice" for="channels-1"><input aria-describedby="channels-1-description" aria-labelledby="channels-1-label" class="hw-checkbox" id="channels-1" name="channels" type="checkbox" value="mail"></input><span id="channels-1-label">البريد الإلكتروني</span><span class="hw-choice-description" id="channels-1-description">تصل الرسالة فورًا</span></label>'
    + '<label class="hw-choice" for="channels-2"><input class="hw-checkbox" id="channels-2" name="channels" type="checkbox" value="sms"></input>رسالة نصية</label>'
    + '<label class="hw-choice" for="channels-3"><input class="hw-checkbox" id="channels-3" name="channels" type="checkbox" value="app"></input>التطبيق</label></div>'
    + '<p class="hw-hint" id="channels-hint">قناة واحدة على الأقل</p><p class="hw-error" id="channels-error">اختر قناة</p></fieldset>');
  expect(checked()).toEqual(['sms', 'app']); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false);
});
it('[cg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning; labelHidden keeps the legend', () => {
  const { root } = view('<h2 id="heading">Channels</h2><hw-checkbox-group aria-label="Channels" [options]="options" /><hw-checkbox-group aria-labelledby="heading" [options]="options" /><hw-checkbox-group label="Channels" labelHidden orientation="horizontal" [options]="options" />');
  const groups = [...root.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend')?.className)).toEqual([undefined, undefined, 'hw-label hw-sr-only']); expect(groups[2]!.dataset['orientation']).toBe('horizontal');
  for (const host of root.querySelectorAll('hw-checkbox-group')) expect(host.hasAttribute('aria-label') || host.hasAttribute('aria-labelledby')).toBe(false);
});
it('[cg-missing-label] a missing label renders no legend and warns once', () => {
  const warnings = missingTextWarnings(); const { root } = view('<hw-checkbox-group [options]="options" /><hw-checkbox-group [options]="options" />');
  expect(root.querySelector('legend')).toBeNull(); expect(warnings.map(message => message.split('.')[0])).toEqual(['Hawiyah: hw-checkbox-group requires "label"']);
});
it('[cg-choose] reports the checked values in option order and submits one entry for each', async () => {
  const changed = vi.fn(); const { click, submitted, checked, root } = view(`<form><hw-checkbox-group ${attributes} (valueChange)="changed($event)" /></form>`, { changed });
  await click('app'); await click('mail'); await click('fax');
  expect(changed.mock.calls).toEqual([[['app']], [['mail', 'app']]]); expect(submitted()).toEqual(['channels=mail', 'channels=app']); expect(root.querySelector('input[type=hidden]')).toBeNull();
  await click('app'); expect(changed).toHaveBeenLastCalledWith(['mail']); expect(checked()).toEqual(['mail']);
});
it('[cg-disabled-value] a checked option that is disabled stays in the value and is not submitted', async () => {
  const changed = vi.fn(); const { click, submitted, checked } = view(`<form><hw-checkbox-group ${attributes} [value]="['fax']" (valueChange)="changed($event)" /></form>`, { changed });
  expect(checked()).toEqual(['fax']); expect(submitted()).toEqual([]);
  await click('sms'); expect(changed.mock.calls).toEqual([[['fax', 'sms']]]); expect(submitted()).toEqual(['channels=sms']);
});
it('[cg-keyboard] leaves Space and Tab to the native checkboxes', () => {
  const { root, box } = view(`<hw-checkbox-group ${attributes} />`);
  for (const key of [' ', 'Tab', 'ArrowDown']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); box('sms').dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(root.querySelector('[role], [tabindex]')).toBeNull();
});
it('[cg-controlled] shows the value the application writes, and the old one when a form model refuses the choice', async () => {
  const bound = view(`<hw-checkbox-group ${attributes} [value]="value" />`, { value: ['mail'] }); expect(bound.checked()).toEqual(['mail']);
  bound.update({ value: ['mail', 'sms'] }); expect(bound.checked()).toEqual(['mail', 'sms']); bound.root.remove();
  const control = new FormControl<string[]>(['mail'], { nonNullable: true }); const refuse = control.valueChanges.subscribe(value => { if (value.includes('sms')) control.setValue(['mail'], { emitEvent: false }); });
  const { click, checked, update } = formView(control);
  await click('sms'); expect(control.value).toEqual(['mail']); expect(checked()).toEqual(['mail']); await click('app'); expect(control.value).toEqual(['mail', 'app']); refuse.unsubscribe();
  control.reset(); update(); expect(checked()).toEqual(['mail']); control.setValue(null as unknown as string[]); update(); expect(checked()).toEqual([]);
});
it('[cg-given-list] takes a read-only list, leaves it as it is and reports lists of its own, after a reset too', async () => {
  const given: HwCheckboxGroupComponent['value'] = Object.freeze(['mail']), changed = vi.fn();
  const { click, reset, checked } = view(`<form><hw-checkbox-group ${attributes} [value]="given" (valueChange)="changed($event)" /></form>`, { given, changed });
  await click('sms'); await reset(); expect(changed.mock.calls).toEqual([[['mail', 'sms']], [['mail']]]); expect(changed.mock.calls[1]![0]).not.toBe(given); expect(given).toEqual(['mail']); expect(checked()).toEqual(['mail']);
});
it('[cg-form-model] a form of Angular Forms is sent with an empty required group: required is an error of the form model, which the application shows through error', async () => {
  const control = new FormControl<string[]>([], { nonNullable: true }), sent = vi.fn();
  class Host { options = options; model = new FormGroup({ channels: control }); send() { control.markAsTouched(); sent(control.errors); } get error() { return control.touched && control.hasError('required') ? 'اختر قناة واحدة على الأقل' : ''; } }
  Component({ standalone: true, imports: [ReactiveFormsModule, HwCheckboxGroupComponent], template: `<form [formGroup]="model" (ngSubmit)="send()"><hw-checkbox-group ${attributes} formControlName="channels" required requiredMessage="Choose one" [error]="error" /></form>` })(Host);
  const fixture = TestBed.createComponent(Host), root = fixture.nativeElement as HTMLElement; document.body.append(root); fixture.detectChanges();
  const { group, form, submit, click } = helpers({ root, update: () => fixture.detectChanges() });
  expect(form().noValidate).toBe(true); expect(group().hasAttribute('aria-invalid')).toBe(false);
  submit(); expect(sent.mock.calls).toEqual([[{ required: true }]]); expect(root.querySelector('.hw-error')!.textContent).toBe('اختر قناة واحدة على الأقل'); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click('app'); expect(control.value).toEqual(['app']); expect(control.errors).toBeNull(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-required] an empty required group blocks submission on its first enabled checkbox, which holds the message', async () => {
  const onSubmit = vi.fn((event: Event) => { event.preventDefault(); }); const { boxes, group, messages, submit, click, box } = view(`<form ngNoForm (submit)="onSubmit($event)"><hw-checkbox-group ${attributes} required requiredMessage="Choose one" /></form>`, { onSubmit });
  expect(messages()).toEqual(['', 'Choose one', '', '']); expect(boxes().some(input => input.required || input.hasAttribute('aria-required'))).toBe(false); expect(group().hasAttribute('aria-invalid')).toBe(false);
  submit(); expect(onSubmit).not.toHaveBeenCalled(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click('app'); expect(messages()).toEqual(['', '', '', '']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  submit(); expect(onSubmit).toHaveBeenCalledTimes(1);
  await click('app'); expect(box('mail').validationMessage).toBe('Choose one'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-required-moves] the message follows the first enabled checkbox, and a disabled group has no rule', () => {
  const { messages, form, update } = view(`<form><hw-checkbox-group ${attributes} [required]="required" [disabled]="disabled" requiredMessage="Choose one" /></form>`, { required: true, disabled: false, options: options.map(option => ({ ...option, disabled: option.value !== 'app' })) });
  expect(messages()).toEqual(['', '', '', 'Choose one']);
  update({ options: options.map(option => ({ ...option, disabled: false })) }); expect(messages()).toEqual(['Choose one', '', '', '']);
  update({ disabled: true }); expect(messages()).toEqual(['', '', '', '']); expect(form().checkValidity()).toBe(true);
  update({ disabled: false, required: false }); expect(form().checkValidity()).toBe(true);
});
it('[cg-required-outer] a fieldset around the group that is enabled later brings the rule back', () => {
  const { form, box } = view(`<form><fieldset disabled><hw-checkbox-group ${attributes} required requiredMessage="Choose one" /></fieldset></form>`); expect(form().checkValidity()).toBe(true);
  form().querySelector('fieldset')!.disabled = false; expect(form().checkValidity()).toBe(false); expect(box('mail').validationMessage).toBe('Choose one');
});
it('[cg-missing-message] a missing requiredMessage warns once and still blocks submission', () => {
  const warnings = missingTextWarnings(); const { box, group, submit } = view(`<form><hw-checkbox-group ${attributes} required /></form>`);
  expect(box('mail').validationMessage).toBe(' '); submit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  expect(warnings.map(message => message.split('.')[0])).toEqual(['Hawiyah: hw-checkbox-group requires "requiredMessage" when required is set']);
});
it('[cg-reset] a form reset restores the default, reports it once and lifts the invalid state', async () => {
  const changed = vi.fn(); const { reset, click, submit, group, checked, submitted } = view(`<form><hw-checkbox-group ${attributes} [value]="initial" required requiredMessage="Choose one" (valueChange)="changed($event)" /></form>`, { initial: ['mail'], changed });
  await reset(); expect(changed).not.toHaveBeenCalled();
  await click('mail'); submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); changed.mockClear();
  await reset(); expect(changed.mock.calls).toEqual([[['mail']]]); expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); expect(changed).toHaveBeenCalledTimes(1);
});
it('[cg-readonly] a read-only group keeps and submits its value and refuses pointer and Space, then edits again', async () => {
  const changed = vi.fn(); const { click, box, checked, submitted, update } = view(`<form><hw-checkbox-group ${attributes} [value]="initial" [readOnly]="readOnly" (valueChange)="changed($event)" /></form>`, { initial: ['mail'], readOnly: true, changed });
  await click('mail'); await click('sms');
  expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(changed).not.toHaveBeenCalled(); expect(box('sms').readOnly).toBe(true); expect(box('sms').getAttribute('aria-disabled')).toBe('true');
  const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); box('sms').dispatchEvent(space); expect(space.defaultPrevented).toBe(true);
  update({ readOnly: false }); await click('sms'); expect(changed.mock.calls).toEqual([[['mail', 'sms']]]);
});
it('[cg-form] belongs to the form named by form and has no generated name', () => {
  const { boxes, form, submitted } = view(`<form id="outer"></form><hw-checkbox-group ${attributes} form="outer" [value]="['mail']" /><hw-checkbox-group label="Channels" form="outer" [options]="options" [value]="['mail']" />`);
  expect(submitted()).toEqual(['channels=mail']); expect(boxes().every(input => input.form === form())).toBe(true); expect(boxes().slice(options.length).some(input => input.hasAttribute('name'))).toBe(false);
});
it('[cg-field] a surrounding hw-field gives the id, the name, the descriptions and required', () => {
  const { group, box } = view('<form><hw-field controlId="channels" label="Channels" hint="Field hint" required><hw-checkbox-group [options]="options" requiredMessage="Choose one" hint="Own hint" /></hw-field></form>');
  expect(group().id).toBe('channels'); expect(group().getAttribute('aria-labelledby')).toBe('channels-label'); expect(group().getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Own hint']); expect(box('mail').validationMessage).toBe('Choose one');
});
it('[cg-cleanup] a destroyed group no longer follows the form', async () => {
  const changed = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  const { fixture, click } = view(`<hw-checkbox-group ${attributes} form="kept" (valueChange)="changed($event)" />`, { changed }); await click('sms'); fixture.destroy(); changed.mockClear();
  outer.reset(); await Promise.resolve(); await Promise.resolve(); expect(changed).not.toHaveBeenCalled();
});
