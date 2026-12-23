import '@angular/compiler';
import './fixtures/texts';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HwDateFieldsComponent } from '@hawiyah/angular';
import { birthDate, birthDateMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup';
import { leaveWindow, press, release } from '../../core/test/fixtures/press';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const { label, dayLabel, monthLabel, yearLabel, requiredMessage, incompleteMessage, invalidMessage, unsupportedMessage } = birthDate;
const parts = `dayLabel="${dayLabel}" monthLabel="${monthLabel}" yearLabel="${yearLabel}" requiredMessage="${requiredMessage}" incompleteMessage="${incompleteMessage}" invalidMessage="${invalidMessage}" unsupportedMessage="${unsupportedMessage}"`;
const texted = `label="${label}" ${parts}`;
/** One group in a form, with a listener. */
function setup(attributes = '', state: Record<string, unknown> = {}) {
  const changed = vi.fn(); const view = page<Record<string, unknown>>(`<form><hw-date-fields ${texted} ${attributes} (valueChange)="changed($event)" /></form>`, { ...state, changed });
  return { ...view, changed, group: view.root.querySelector('fieldset')!, form: view.root.querySelector('form')! };
}
type View = { fixture: { detectChanges(): void }; update(changes?: Record<string, unknown>): void };
const input = (part: string) => document.querySelector<HTMLInputElement>(`[data-part=${part}] input`)!;
const shown = () => ['day', 'month', 'year'].map(part => input(part).value);
const write = (element: HTMLInputElement, text: string) => { element.value = text; element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (view: View, part: string, text: string) => { input(part).focus(); write(input(part), text); view.fixture.detectChanges(); };
const typeDate = (view: View, ...date: string[]) => { type(view, 'day', date[0]!); type(view, 'month', date[1]!); type(view, 'year', date[2]!); };
const leave = (view: View) => { (document.activeElement as HTMLElement).blur(); view.fixture.detectChanges(); };
const submitted = (form: HTMLFormElement) => new FormData(form).get('dob');
const invalidParts = () => ['day', 'month', 'year'].filter(part => input(part).getAttribute('aria-invalid') === 'true');
const message = () => document.querySelector('.hw-error');
const settle = async (view: View) => { await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); };

describe('hw-date-fields', () => {
  it('[df-markup] renders the documented markup and names the group and its three inputs', () => {
    const { group } = setup('controlId="dob" name="dob" required hint="مثال: 5 3 1990"');
    expect(fieldMarkup(group)).toBe(birthDateMarkup);
    expect(['day', 'month', 'year'].map(part => input(part).labels![0]!.textContent!.trim())).toEqual(['اليوم', 'الشهر', 'السنة']); expect(input('day').hasAttribute('placeholder')).toBe(false);
  });

  it('[df-name] takes its name from aria-label, from a surrounding field, or from a hidden legend; the host keeps class and id', () => {
    const { root } = page(`<hw-date-fields ${parts} id="host" class="wide" aria-label="تاريخ الإصدار" /><hw-date-fields ${texted} labelHidden /><hw-field label="تاريخ الانتهاء" hint="كما في الوثيقة"><hw-date-fields ${parts} /></hw-field>`);
    const [named, hidden, nested] = root.querySelectorAll('fieldset');
    expect(named!.getAttribute('aria-label')).toBe('تاريخ الإصدار'); expect(named!.querySelector('legend')).toBeNull();
    const host = root.querySelector('hw-date-fields')!; expect([host.id, host.className, host.hasAttribute('aria-label')]).toEqual(['host', 'wide', false]);
    expect(hidden!.querySelector('legend')!.className).toBe('hw-label hw-sr-only');
    expect(document.getElementById(nested!.getAttribute('aria-labelledby')!)!.textContent).toBe('تاريخ الانتهاء'); expect(document.getElementById(nested!.getAttribute('aria-describedby')!)!.textContent).toBe('كما في الوثيقة');
  });

  it('[df-value] reports the ISO date once the three texts are a date, and an empty string once they are none', () => {
    const view = setup('name="dob"'), { changed, form } = view;
    type(view, 'day', '5'); type(view, 'month', '3'); type(view, 'year', '199');
    expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('');
    type(view, 'year', '1990'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(submitted(form)).toBe('1990-03-05');
    type(view, 'day', '05'); expect(changed).toHaveBeenCalledTimes(1); expect(shown()).toEqual(['05', '3', '1990']);
    type(view, 'day', '35'); expect(changed.mock.calls).toEqual([['1990-03-05'], ['']]); expect(shown()).toEqual(['35', '3', '1990']); expect(submitted(form)).toBe('');
  });

  it('[df-digits] turns Arabic and Persian digits into Latin digits and keeps the caret', () => {
    const view = setup();
    typeDate(view, '\u0660\u0665', '\u06f3', '\u0661\u0669\u0669\u0660'); expect(shown()).toEqual(['05', '3', '1990']); expect(view.changed).toHaveBeenLastCalledWith('1990-03-05');
    const year = input('year'); year.value = '1\u066690'; year.setSelectionRange(2, 2); year.dispatchEvent(new Event('input', { bubbles: true })); view.fixture.detectChanges();
    expect([year.value, year.selectionStart]).toEqual(['1690', 2]);
  });

  it('[df-compose] leaves a composed text alone until its composition ends', () => {
    const view = setup(), day = input('day');
    day.focus(); day.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write(day, '\u0661'); view.fixture.detectChanges(); expect(day.value).toBe('\u0661');
    day.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); view.fixture.detectChanges(); expect(day.value).toBe('1');
  });

  it('[df-stay] never moves focus to the next input', () => { type(setup(), 'day', '12'); expect(document.activeElement).toBe(input('day')); });

  it('[df-commit] reports a violation when focus leaves the group, on the input to correct, until the draft changes', () => {
    const blurred = vi.fn(); const view = setup('controlId="dob" hint="مثال" aria-describedby="note" (blurred)="blurred()"', { blurred }), { group } = view;
    typeDate(view, '31', '2', '1990'); expect(input('day').validationMessage).toBe(invalidMessage);
    expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    input('month').focus(); view.fixture.detectChanges(); expect(message()).toBeNull(); expect(blurred).not.toHaveBeenCalled();
    leave(view);
    expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(blurred).toHaveBeenCalledTimes(1);
    expect(group.getAttribute('aria-describedby')).toBe('note dob-hint dob-error'); expect(group.hasAttribute('aria-invalid')).toBe(false);
    type(view, 'day', ''); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    leave(view); expect(message()!.textContent).toBe(incompleteMessage); expect(invalidParts()).toEqual(['day']);
    type(view, 'day', '28'); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
    // The same mistake made again is reported when focus leaves again, not while it is typed.
    type(view, 'day', '31'); leave(view); expect(message()).not.toBeNull(); type(view, 'day', '28'); type(view, 'day', '31'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    for (const part of ['day', 'month', 'year']) write(input(part), ''); view.fixture.detectChanges(); leave(view); expect(message()).toBeNull();
  });

  it('[df-press] keeps its message back until a press outside is over, and for a press on the label of another input', async () => {
    const blurred = vi.fn(); const view = page<Record<string, unknown>>(`<hw-date-fields ${texted} (blurred)="blurred()" /><button>التالي</button>`, { blurred }); const next = view.root.querySelector('button')!, label = input('month').labels![0]!;
    type(view, 'day', '31'); press(label); expect(document.activeElement).toBe(document.body); await release(label, input('month')); view.fixture.detectChanges(); expect(message()).toBeNull();
    blurred.mockClear(); press(next); view.fixture.detectChanges(); expect(message()).toBeNull(); expect(blurred).toHaveBeenCalledTimes(1);
    await release(next); view.fixture.detectChanges(); expect(message()!.textContent).toBe(incompleteMessage); expect(invalidParts()).toEqual(['month']);
  });

  it('[df-window] reports nothing when another window takes the focus', () => {
    const view = setup(); type(view, 'day', '31'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input('day')); view.fixture.detectChanges(); expect(message()).toBeNull(); focused.mockRestore(); leave(view); expect(message()).not.toBeNull();
  });

  it('[df-label] a click on the label of a surrounding field moves focus to the first input', () => {
    const { root } = page(`<hw-field label="تاريخ الانتهاء"><hw-date-fields ${parts} /></hw-field>`);
    root.querySelector('label')!.click(); expect(document.activeElement).toBe(input('day'));
  });

  it('[df-range] reports a date outside min and max with invalidMessage and never submits it', () => {
    const view = setup('name="dob" min="1900-01-01" max="2026-10-15"');
    typeDate(view, '16', '10', '2026'); leave(view);
    expect(message()!.textContent).toBe(invalidMessage); expect(invalidParts()).toEqual(['day']); expect(submitted(view.form)).toBe(''); expect(view.changed).not.toHaveBeenCalled();
    type(view, 'day', '15'); expect(submitted(view.form)).toBe('2026-10-15');
  });

  it('[df-controlled] shows the bound value, and [(value)] keeps the typed texts', () => {
    const view = setup('[value]="date"', { date: '1990-03-05' }); expect(shown()).toEqual(['5', '3', '1990']);
    type(view, 'month', '13'); view.update({ date: '2001-12-31' }); expect(shown()).toEqual(['31', '12', '2001']); expect(view.changed.mock.calls).toEqual([['']]);
    TestBed.resetTestingModule(); document.body.replaceChildren();
    const bound = page<Record<string, unknown>>(`<hw-date-fields ${texted} [(value)]="date" />`, { date: '' });
    typeDate(bound, '05', '3', '1990'); expect(bound.state['date']).toBe('1990-03-05'); expect(shown()).toEqual(['05', '3', '1990']);
    type(bound, 'year', '199'); expect(bound.state['date']).toBe(''); expect(shown()).toEqual(['05', '3', '199']);
  });

  it('[df-replace] drops the typed texts once the application gives another value, and reports nothing the reader did not enter', () => {
    const view = setup('min="1990-01-01" [value]="date"', { date: '' });
    typeDate(view, '31', '2', '1990'); leave(view); expect(message()).not.toBeNull();
    view.update({ date: '1980-01-01' }); expect(shown()).toEqual(['1', '1', '1980']); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('year').validity.customError).toBe(true);
    view.update({ date: '' }); expect(shown()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
  });

  it('[df-calendar] writes a valid value in the new calendar and reports texts that become a date', async () => {
    const view = setup('name="dob" min="1900-01-01" value="2025-06-26" [calendar]="calendar"', { calendar: 'gregory' }), { changed, form } = view; expect(shown()).toEqual(['26', '6', '2025']);
    view.update({ calendar: 'islamic-umalqura' }); await settle(view); expect(shown()).toEqual(['1', '1', '1447']); expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('2025-06-26');
    view.update({ calendar: 'gregory' }); typeDate(view, '2', '1', '1447'); leave(view); expect(message()).not.toBeNull(); expect(changed).toHaveBeenLastCalledWith(''); changed.mockClear();
    view.update({ calendar: 'islamic-umalqura' }); await settle(view);
    expect(shown()).toEqual(['2', '1', '1447']); expect(changed.mock.calls).toEqual([['2025-06-27']]); expect(submitted(form)).toBe('2025-06-27'); expect(message()).toBeNull();
  });

  it('[df-unsupported] names a date outside the Umm al-Qura table, also one the application holds', () => {
    const view = setup('name="dob" calendar="islamic-umalqura" [value]="date"', { date: '' });
    typeDate(view, '1', '1', '1990'); leave(view); expect(message()!.textContent).toBe(unsupportedMessage); expect(invalidParts()).toEqual(['year']); expect(submitted(view.form)).toBe('');
    expect([...message()!.querySelectorAll('bdi[dir=ltr]')].map(node => node.textContent)).toEqual(['1924-08-01', '2077-11-16']);
    view.update({ date: '1920-01-01' });
    expect(shown()).toEqual(['', '', '']); expect(message()!.textContent).toBe(unsupportedMessage); expect(invalidParts()).toEqual(['day']); expect(view.form.checkValidity()).toBe(false);
  });

  it('[df-required] blocks an empty submission with requiredMessage and marks the group after it only', async () => {
    const view = setup('name="dob" required'), { form, fixture } = view;
    input('day').focus(); leave(view); expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    expect(form.checkValidity()).toBe(false); fixture.detectChanges();
    expect(input('day').validationMessage).toBe(requiredMessage); expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(requiredMessage);
    type(view, 'day', '5'); expect(invalidParts()).toEqual(['month']); expect(message()!.textContent).toBe(incompleteMessage);
    type(view, 'month', '3'); type(view, 'year', '1990'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(form.checkValidity()).toBe(true);
    type(view, 'day', ''); form.checkValidity(); fixture.detectChanges(); expect(message()).not.toBeNull(); form.reset(); await settle(view); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('day').validationMessage).toBe(requiredMessage);
  });

  it('[df-enter] submits the last digit when Enter follows before the next rendering', () => {
    const { form, ...view } = setup('name="dob"'); typeDate(view, '5', '3', '199'); write(input('year'), '1990'); expect(submitted(form)).toBe('1990-03-05');
  });

  it('[df-error] shows the error of the application on the group and before its own message', () => {
    const view = setup('controlId="dob" error="التاريخ لا يطابق الهوية."');
    expect(view.group.getAttribute('aria-invalid')).toBe('true'); expect(view.group.getAttribute('aria-describedby')).toBe('dob-error'); expect(message()!.hasAttribute('role')).toBe(false); expect(invalidParts()).toEqual([]);
    typeDate(view, '31', '2', '1990'); leave(view); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('التاريخ لا يطابق الهوية.'); expect(invalidParts()).toEqual(['day']);
  });

  it('[df-reset] a form reset restores the default and reports it once', async () => {
    const view = setup('name="dob" value="1990-03-05"'), { changed, form } = view;
    type(view, 'month', '13'); leave(view); expect(message()).not.toBeNull(); changed.mockClear();
    form.reset(); await settle(view); expect(shown()).toEqual(['5', '3', '1990']); expect(submitted(form)).toBe('1990-03-05'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    form.reset(); await settle(view); expect(changed).toHaveBeenCalledTimes(1); expect(shown()).toEqual(['5', '3', '1990']);
  });

  it('[df-reset] clears rejected texts when the default is empty, and reports nothing', async () => {
    const view = setup('name="dob"'); type(view, 'day', '31'); type(view, 'month', '2'); leave(view); expect(message()).not.toBeNull();
    view.form.reset(); await settle(view); expect(shown()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(view.changed).not.toHaveBeenCalled();
  });

  it('[df-form] follows form, readOnly and disabled', () => {
    const view = page<Record<string, unknown>>(`<form id="apply"></form><hw-date-fields ${texted} name="dob" form="apply" [readOnly]="readOnly" [disabled]="disabled" value="1990-03-05" />`, { readOnly: true, disabled: false }), form = view.root.querySelector('form')!;
    expect(submitted(form)).toBe('1990-03-05'); expect(['day', 'month', 'year'].every(part => input(part).readOnly && input(part).form === form)).toBe(true);
    view.update({ disabled: true }); expect(submitted(form)).toBeNull(); expect(input('day').matches(':disabled')).toBe(true);
  });

  it('[df-readonly] submits the date a read-only group shows, also outside min and max', async () => {
    const view = setup('name="dob" min="1990-01-01" value="1980-01-01" [readOnly]="readOnly"', { readOnly: true }), { form, changed } = view;
    expect(shown()).toEqual(['1', '1', '1980']); expect(submitted(form)).toBe('1980-01-01'); expect(form.checkValidity()).toBe(true);
    view.update({ readOnly: false }); expect(submitted(form)).toBe(''); expect(form.checkValidity()).toBe(false); view.fixture.detectChanges();
    type(view, 'year', '1981'); view.update({ readOnly: true }); await settle(view); expect(submitted(form)).toBe(''); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-readonly] reports nothing when the reader passes through a read-only group', () => {
    const view = setup('[readOnly]="readOnly"', { readOnly: false }); type(view, 'day', '31'); view.update({ readOnly: true });
    input('day').focus(); leave(view); expect(message()).toBeNull(); expect(shown()).toEqual(['31', '', '']);
  });

  it('[df-ids] keeps its own ids apart from those of a surrounding field and of a second group', () => {
    const { root } = page(`<hw-field controlId="dob" label="تاريخ الانتهاء" hint="كما في الوثيقة"><hw-date-fields ${parts} hint="مثال" error="خطأ" /></hw-field><hw-date-fields ${texted} hint="مثال" /><hw-date-fields ${texted} hint="مثال" />`);
    const ids = [...root.querySelectorAll('[id]')].map(node => node.id); expect(new Set(ids).size).toBe(ids.length); expect(root.querySelector('fieldset')!.id).toBe('dob');
    expect(root.querySelector('fieldset')!.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['كما في الوثيقة', 'مثال', 'خطأ']);
  });

  it('[df-autofill] splits bday for the Gregorian calendar and accepts three filled inputs', () => {
    const view = setup('autocomplete="bday" [calendar]="calendar"', { calendar: 'gregory' });
    expect(['day', 'month', 'year'].map(part => input(part).getAttribute('autocomplete'))).toEqual(['bday-day', 'bday-month', 'bday-year']);
    write(input('day'), '05'); write(input('month'), '03'); write(input('year'), '1990'); view.fixture.detectChanges(); expect(view.changed.mock.calls).toEqual([['1990-03-05']]);
    view.update({ calendar: 'islamic-umalqura' }); expect(input('day').hasAttribute('autocomplete')).toBe(false);
  });

  it('[df-refill] accepts a script that fills the three inputs in one go over another date', () => {
    const changed = vi.fn(); const view = page<Record<string, unknown>>(`<form><hw-date-fields ${texted} name="dob" [(value)]="date" (valueChange)="changed($event)" /></form>`, { date: '1980-01-01', changed });
    write(input('day'), '01'); write(input('month'), '02'); write(input('year'), '2001'); view.fixture.detectChanges();
    expect(view.state['date']).toBe('2001-02-01'); expect(shown()).toEqual(['01', '02', '2001']); expect(submitted(view.root.querySelector('form')!)).toBe('2001-02-01');
    changed.mockClear(); write(input('day'), '30'); write(input('month'), '02'); write(input('year'), '2002'); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-text] renders nothing for a missing text, warns once, and still blocks submission', () => {
    const warnings = missingTextWarnings(); const empty = '<hw-date-fields required dayLabel="" monthLabel="" yearLabel="" incompleteMessage="" invalidMessage="" />';
    const view = page(empty + empty);
    expect(document.querySelector('legend')).toBeNull(); expect(document.querySelector('.hw-label')).toBeNull(); expect(input('day').validationMessage).toBe(' ');
    expect(input('day').checkValidity()).toBe(false); view.fixture.detectChanges(); expect(input('day').getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    typeDate(view, '5', '3', ''); typeDate(view, '31', '2', '1990');
    expect(warnings.map(warning => warning.split('. ')[0]).sort()).toEqual(['dayLabel', 'incompleteMessage', 'invalidMessage', 'label', 'monthLabel', 'requiredMessage', 'yearLabel'].map(name => `Hawiyah: hw-date-fields requires "${name}"${name === 'requiredMessage' ? ' when required is set' : ''}`));
  });

  it('[df-cleanup] stops following the form after it is removed', async () => {
    const changed = vi.fn(); const view = page<Record<string, unknown>>(`<form>@if (on) {<hw-date-fields ${texted} (valueChange)="changed($event)" />}</form>`, { on: true, changed }); typeDate(view, '5', '3', '1990'); changed.mockClear();
    const form = view.root.querySelector('form')!; view.update({ on: false }); form.reset(); await settle(view); expect(changed).not.toHaveBeenCalled();
  });
});

describe('hw-date-fields with Angular Forms', () => {
  function forms(value: string | null) {
    const control = new FormControl(value);
    class Host { control = control; min = ''; }
    Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, imports: [ReactiveFormsModule, HwDateFieldsComponent], template: `<form><hw-date-fields ${texted} name="dob" required [min]="min" calendar="islamic-umalqura" [formControl]="control" /></form>` })(Host);
    const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); fixture.detectChanges();
    const view = { fixture, update: (changes: Record<string, unknown> = {}) => { Object.assign(fixture.componentInstance, changes); fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); } };
    return { ...view, control };
  }
  it('[df-forms] writes, reports and validates through a form control', () => {
    const view = forms(null), { control } = view; expect(control.errors).toEqual({ required: true }); expect(shown()).toEqual(['', '', '']);
    // Angular's own required validator reports an empty value beside the reason for it.
    type(view, 'day', '1'); expect(control.errors).toEqual({ required: true, dateIncomplete: { part: 'month', actual: { day: '1', month: '', year: '' } } }); expect(control.dirty).toBe(false);
    type(view, 'month', '1'); type(view, 'year', '1990'); expect(control.errors).toEqual({ required: true, calendarUnsupported: { calendar: 'islamic-umalqura', min: '1924-08-01', max: '2077-11-16', actual: { day: '1', month: '1', year: '1990' } } });
    type(view, 'year', '1447'); expect(control.value).toBe('2025-06-26'); expect(control.valid).toBe(true); expect(control.dirty).toBe(true); expect(control.touched).toBe(false); leave(view); expect(control.touched).toBe(true);
    view.update({ min: '2025-06-27' }); expect(control.errors).toEqual({ calendarDate: { part: 'day', actual: { day: '1', month: '1', year: '1447' }, min: '2025-06-27', max: '' } });
    control.setValue('1920-01-01'); view.fixture.detectChanges(); expect(control.errors!['calendarUnsupported'].actual).toBe('1920-01-01');
    control.setValue('2025-06-27'); view.fixture.detectChanges(); expect(shown()).toEqual(['2', '1', '1447']); expect(control.valid).toBe(true);
    type(view, 'month', '13'); expect(control.value).toBe(''); control.reset(); view.fixture.detectChanges(); expect(shown()).toEqual(['', '', '']); expect(message()).toBeNull();
    control.disable(); view.fixture.detectChanges(); expect(input('day').matches(':disabled')).toBe(true);
  });
});
