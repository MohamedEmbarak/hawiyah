import '@angular/compiler';
import './fixtures/texts';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HwIdentifierFieldComponent } from '@hawiyah/angular';
import { account, accountMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup';
import { leaveWindow, press, release } from '../../core/test/fixtures/press';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

/** The example number of the ISO 13616 registry, and a made-up reference of digits. */
const iban = 'SA0380000000608010167519', grouped = 'SA03 8000 0000 6080 1016 7519';
const reference = { length: 10, prefix: ['1', '2'], characters: 'digits' };
const texted = `label="${account.label}" hint="${account.hint}" invalidMessage="${account.invalidMessage}"`;
/** One field in a form, with a listener. */
function setup(attributes = 'format="iban"', state: Record<string, unknown> = {}) {
  const changed = vi.fn(); const view = page<Record<string, unknown>>(`<form><hw-identifier-field ${texted} ${attributes} (valueChange)="changed($event)" /></form>`, { reference, ...state, changed });
  return { ...view, changed, form: view.root.querySelector('form')! };
}
type View = { fixture: { detectChanges(): void } };
const input = () => document.querySelector<HTMLInputElement>('.hw-identifier-field')!;
const write = (text: string, caret = text.length) => { const element = input(); element.value = text; if (document.activeElement === element) element.setSelectionRange(caret, caret); element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (view: View, text: string, caret?: number) => { input().focus(); write(text, caret); view.fixture.detectChanges(); };
const leave = (view: View) => { input().blur(); view.fixture.detectChanges(); };
const submitted = (form: HTMLFormElement) => new FormData(form).getAll('iban');
const message = () => document.querySelector('.hw-error');
const settle = async (view: View) => { await Promise.resolve(); view.fixture.detectChanges(); };

describe('hw-identifier-field', () => {
  it('[if-markup] renders the documented markup', () => {
    const { root } = setup('format="iban" controlId="account" name="iban" required');
    expect(fieldMarkup(root.querySelector('.hw-field')!)).toBe(accountMarkup); expect(input().labels![0]!.textContent).toBe('رقم الآيبان *');
    TestBed.resetTestingModule(); document.body.replaceChildren(); setup('[format]="reference" name="reference" placeholder="1XXXXXXXXX" autocomplete="off"');
    const field = input(); expect([field.name, field.getAttribute('inputmode'), field.getAttribute('autocapitalize'), field.placeholder, field.getAttribute('autocomplete'), field.className]).toEqual(['reference', 'numeric', 'off', '1XXXXXXXXX', 'off', 'hw-input hw-identifier-field']);
    expect(document.querySelector('[type=hidden]')).toBeNull(); expect(field.hasAttribute('maxlength')).toBe(false);
  });

  it('[if-name] takes its name from aria-label or from a surrounding field; the host keeps class and id', () => {
    const own = `format="iban" invalidMessage="${account.invalidMessage}"`; const { root } = page(`<hw-identifier-field ${own} aria-label="رقم الحساب" id="host" class="wide" /><hw-field label="حساب الراتب" hint="كما في خطاب البنك"><hw-identifier-field ${own} /></hw-field>`);
    const [named, nested] = root.querySelectorAll('input'); expect(named!.getAttribute('aria-label')).toBe('رقم الحساب'); expect(named!.labels).toHaveLength(0);
    const host = root.querySelector('hw-identifier-field')!; expect([host.id, host.className, host.hasAttribute('aria-label')]).toEqual(['host', 'wide', false]);
    expect(nested!.labels![0]!.textContent).toBe('حساب الراتب'); expect(document.getElementById(nested!.getAttribute('aria-describedby')!)!.textContent).toBe('كما في خطاب البنك');
  });

  it('[if-paste] accepts separators, direction marks and Arabic digits, and reports the canonical value', () => {
    const view = setup('format="iban" name="iban"');
    type(view, '\u200fsa\u0660\u0663 8000-0000\u00a06080\u20131016 7519\u200f');
    expect(input().value).toBe(iban); expect(view.changed.mock.calls).toEqual([[iban]]); expect(submitted(view.form)).toEqual([iban]); expect(input().validity.valid).toBe(true);
  });

  it('[if-groups] shows groups while idle and the plain value while editing, with the caret on the same character', async () => {
    const view = setup(`format="iban" value="${iban}"`); expect(input().value).toBe(grouped);
    input().setSelectionRange(7, 7); input().focus(); await settle(view); expect(input().value).toBe(iban); expect(input().selectionStart).toBe(6);
    type(view, `${iban.slice(0, 6)} 9${iban.slice(6)}`, 8); expect([input().value, input().selectionStart]).toEqual([`${iban.slice(0, 6)}9${iban.slice(6)}`, 7]);
    type(view, iban); leave(view); expect(input().value).toBe(grouped); expect(view.changed).toHaveBeenLastCalledWith(iban);
    write(iban); view.fixture.detectChanges(); expect(input().value).toBe(grouped);
  });

  it('[if-select] keeps the characters that a script selects with the focus', async () => {
    const view = setup(`format="iban" value="${iban}"`);
    input().focus(); input().setSelectionRange(5, 9); await settle(view); expect([input().value, input().selectionStart, input().selectionEnd]).toEqual([iban, 4, 8]);
  });

  it('[if-press] changes its text and shows its message only when a press is over', async () => {
    const view = page(`<hw-identifier-field ${texted} format="iban" value="${iban}" /><button>التالي</button>`), next = view.root.querySelector('button')!;
    press(input()); await settle(view); expect(input().value).toBe(grouped); input().setSelectionRange(12, 12); await release(input()); view.fixture.detectChanges(); expect([input().value, input().selectionStart]).toEqual([iban, 10]);
    type(view, 'SA03'); press(next); view.fixture.detectChanges(); expect(message()).toBeNull(); await release(next); view.fixture.detectChanges(); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it('[if-window] reports nothing and keeps the plain text when another window takes the focus', async () => {
    const view = setup(); type(view, 'SA038'); await settle(view); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input()); view.fixture.detectChanges(); expect([input().value, message()]).toEqual(['SA038', null]); focused.mockRestore(); leave(view); expect(message()).not.toBeNull();
  });

  it('[if-excess] keeps characters that do not belong, and those too many', () => {
    const view = setup('[format]="reference"'); type(view, '10a01010101'); expect(input().value).toBe('10a01010101'); expect(input().validationMessage).toBe(account.invalidMessage); expect(message()).toBeNull();
    type(view, '10101010101'); expect(input().value).toBe('10101010101'); leave(view); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it.each([['national-id', '1'], ['residency', '2'], ['commercial-registration', '7']] as const)('[if-saudi] %s takes ten digits that start with %s', (format, first) => {
    const view = setup(`format="${format}"`); expect(input().getAttribute('inputmode')).toBe('numeric');
    type(view, `${first}\u0660\u0662\u0663 456 784`); leave(view); expect(view.changed.mock.calls).toEqual([[`${first}023456784`]]); expect(input().validity.valid).toBe(true); expect(message()).toBeNull();
    for (const wrong of ['3023456784', `${first}02345678`, `${first}0234567840`]) { type(view, wrong); leave(view); expect([wrong, message()?.textContent]).toEqual([wrong, account.invalidMessage]); }
  });

  it('[if-compose] leaves a composed text alone until its composition ends', () => {
    const view = setup('[format]="reference"');
    input().focus(); input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write('\u0661 '); view.fixture.detectChanges(); expect(input().value).toBe('\u0661 '); expect(view.changed.mock.calls).toEqual([['1']]);
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); view.fixture.detectChanges(); expect(input().value).toBe('1'); expect(view.changed).toHaveBeenCalledTimes(1);
  });

  it('[if-commit] reports a wrong form when focus leaves, until the value has the form or is empty', () => {
    const view = setup('format="iban" controlId="account" aria-describedby="note"');
    type(view, 'SA03'); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull(); expect(input().validity.customError).toBe(true);
    leave(view); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.textContent).toBe(account.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(input().getAttribute('aria-describedby')).toBe('note account-hint account-error');
    const shown = message(); type(view, 'SA0380'); expect(message()).toBe(shown);
    type(view, iban); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valid).toBe(true);
    type(view, iban.replace('7519', '7591')); expect(message()).toBeNull(); leave(view); expect(message()).not.toBeNull(); type(view, ''); expect(message()).toBeNull(); expect(input().validity.valid).toBe(true);
  });

  it('[if-submit] blocks submission of a wrong form and of an empty required field', async () => {
    const view = setup('format="iban" name="iban" required'), check = () => { const valid = view.form.checkValidity(); view.fixture.detectChanges(); return valid; };
    expect(check()).toBe(false); expect(input().validity.valueMissing).toBe(true); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    type(view, 'SA0'); expect(message()!.textContent).toBe(account.invalidMessage); expect(check()).toBe(false); expect(input().validationMessage).toBe(account.invalidMessage);
    type(view, iban); expect(check()).toBe(true); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull();
    type(view, ''); check(); expect(input().getAttribute('aria-invalid')).toBe('true'); view.form.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valueMissing).toBe(true);
  });

  it('[if-enter] submits the last character when Enter follows before the next rendering', () => {
    const view = setup('format="iban" name="iban"'); type(view, iban.slice(0, -1)); write(iban); expect(submitted(view.form)).toEqual([iban]);
  });

  it('[if-refill] clears a failed submission when a complete value arrives at once, pasted or from the application', () => {
    const view = setup('format="iban" name="iban" [required]="required" [readOnly]="locked" [value]="number"', { required: true, locked: false, number: '' }), check = () => { view.form.checkValidity(); view.fixture.detectChanges(); };
    check(); expect(input().getAttribute('aria-invalid')).toBe('true'); type(view, iban); expect(input().hasAttribute('aria-invalid')).toBe(false);
    type(view, ''); leave(view); check(); expect(input().getAttribute('aria-invalid')).toBe('true');
    view.update({ number: iban }); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(view.form.checkValidity()).toBe(true);
    view.update({ number: '' }); check(); view.update({ required: false }); expect(input().hasAttribute('aria-invalid')).toBe(false);
    view.update({ required: true }); check(); view.update({ locked: true }); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-replace] does not report a wrong form that the application gave after the reader left', () => {
    const view = setup('format="iban" [value]="number"', { number: 'SA03' });
    input().focus(); leave(view); expect(message()).not.toBeNull();
    view.update({ number: 'SA04' }); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.customError).toBe(true); expect(view.changed).not.toHaveBeenCalled();
    type(view, 'SA05'); view.update({ number: 'SA06' }); input().focus(); leave(view); expect(message()).not.toBeNull(); view.update({ number: 'SA05' }); expect(message()).toBeNull();
  });

  it('[if-controlled] shows the bound value, and [(value)] receives the canonical one', () => {
    const view = page<Record<string, unknown>>(`<hw-identifier-field ${texted} format="iban" [(value)]="number" />`, { number: 'sa03 8000-0000 6080 1016 7519' }); expect(input().value).toBe(grouped);
    type(view, 'SA038'); expect(view.state['number']).toBe('SA038'); expect(input().value).toBe('SA038');
    view.update({ number: iban }); expect(input().value).toBe(iban); leave(view); expect(input().value).toBe(grouped);
  });

  it('[if-inline-format] keeps the draft, the caret and the message when the format object is written inline', () => {
    const view = page<Record<string, unknown>>(`<hw-identifier-field ${texted} [format]="{ length: { min: min, max: 8 }, characters: 'digits', groups: [4, 4] }" [(value)]="number" />`, { number: '', min: 4 });
    type(view, '123 5', 2); expect([input().value, input().selectionStart]).toEqual(['1235', 2]); view.update({ min: 3 }); view.update({ min: 4 }); expect([input().value, input().selectionStart]).toEqual(['1235', 2]);
    type(view, '12'); leave(view); const shown = message(); expect(shown).not.toBeNull(); view.update({ min: 3 }); expect(message()).toBe(shown);
  });

  it('[if-error] shows the error of the application before its own message', () => {
    const view = setup('format="iban" [error]="error"', { error: 'لا يخص هذا الرقم حسابك.' });
    expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.hasAttribute('role')).toBe(false); const element = input();
    type(view, 'SA0'); leave(view); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('لا يخص هذا الرقم حسابك.');
    view.update({ error: '' }); expect(message()!.textContent).toBe(account.invalidMessage); expect(input()).toBe(element);
  });

  it('[if-reset] a form reset restores the default and reports it once', async () => {
    const view = setup(`format="iban" name="iban" value="${iban}"`), { form, changed } = view; expect(submitted(form)).toEqual([iban]);
    const reset = async () => { form.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); };
    type(view, 'SA0'); leave(view); expect(message()).not.toBeNull(); changed.mockClear();
    await reset(); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]); expect(changed.mock.calls).toEqual([[iban]]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    await reset(); expect(changed).toHaveBeenCalledTimes(1); expect(input().value).toBe(grouped);
  });

  it('[if-reset] reports the canonical default, also for one that was given with separators', async () => {
    const view = setup(`format="iban" value="${grouped.toLowerCase()}"`); type(view, 'SA0'); view.changed.mockClear();
    view.form.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); expect(view.changed.mock.calls).toEqual([[iban]]);
  });

  it('[if-reset] reports nothing when the bound value differs from the default in its separators only', async () => {
    const view = setup('format="iban" [value]="number"', { number: iban }); view.update({ number: grouped });
    view.form.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); expect(view.changed).not.toHaveBeenCalled(); expect(input().value).toBe(grouped);
  });

  it('[if-form] follows form, readOnly and disabled, and submits one value without groups too', () => {
    const view = page<Record<string, unknown>>(`<form id="apply"></form>@if (plain) {<hw-identifier-field ${texted} [format]="reference" name="iban" form="apply" value="1010101010" />} @else {<hw-identifier-field ${texted} format="iban" name="iban" form="apply" value="${iban}" [readOnly]="readOnly" [disabled]="disabled" />}`, { reference, plain: false, readOnly: true, disabled: false }), form = view.root.querySelector('form')!;
    expect(submitted(form)).toEqual([iban]); input().focus(); view.fixture.detectChanges(); expect(input().value).toBe(grouped); expect(input().readOnly).toBe(true); leave(view);
    view.update({ disabled: true }); expect(submitted(form)).toEqual([]);
    view.update({ plain: true }); expect(submitted(form)).toEqual(['1010101010']);
  });

  it('[if-readonly] reports nothing when the reader passes through a read-only field with a wrong form', () => {
    const view = setup('format="iban" readOnly value="SA03800"'); input().focus(); view.fixture.detectChanges(); expect(input().value).toBe('SA03 800');
    leave(view); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-text] renders nothing for a missing text, warns once, and still blocks submission', () => {
    const warnings = missingTextWarnings(); const view = page('<hw-identifier-field format="iban" invalidMessage="" /><hw-identifier-field format="iban" invalidMessage="" />'); type(view, 'SA0'); leave(view);
    expect(warnings.map(warning => warning.split('. ')[0]).sort()).toEqual(['invalidMessage', 'label'].map(name => `Hawiyah: hw-identifier-field requires "${name}"`)); expect(document.querySelector('label')).toBeNull();
    expect(message()).toBeNull(); expect(input().validationMessage).toBe(' '); expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('[if-cleanup] stops following the form after it is removed', async () => {
    const changed = vi.fn(); const view = page<Record<string, unknown>>(`<form>@if (on) {<hw-identifier-field ${texted} format="iban" (valueChange)="changed($event)" />}</form>`, { on: true, changed }); type(view, 'SA'); changed.mockClear();
    const form = view.root.querySelector('form')!; view.update({ on: false }); form.reset(); await Promise.resolve(); await Promise.resolve(); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-forms] writes, reports and validates through a form control', () => {
    const control = new FormControl<string | null>(null); class Host { control = control; }
    Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, imports: [ReactiveFormsModule, HwIdentifierFieldComponent], template: `<form><hw-identifier-field ${texted} format="iban" name="iban" required [formControl]="control" /></form>` })(Host);
    const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); fixture.detectChanges(); const view = { fixture };
    expect(control.errors).toEqual({ required: true }); type(view, 'SA0'); expect(control.value).toBe('SA0'); expect(control.errors).toEqual({ identifier: { violation: 'incomplete', actual: 'SA0' } }); expect(control.touched).toBe(false);
    leave(view); expect(control.touched).toBe(true); expect(message()).not.toBeNull();
    control.setValue(iban); fixture.detectChanges(); expect(input().value).toBe(grouped); expect(control.valid).toBe(true); expect(message()).toBeNull();
    control.setValue('GB0380000000608010167519'); fixture.detectChanges(); expect(control.errors).toEqual({ identifier: { violation: 'invalid', actual: 'GB0380000000608010167519' } }); expect(message()).toBeNull();
    control.reset(); fixture.detectChanges(); expect(input().value).toBe(''); control.disable(); fixture.detectChanges(); expect(input().disabled).toBe(true);
  });
});
