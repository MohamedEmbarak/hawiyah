// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { birthDate, birthDateMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../../core/test/fixtures/press.js';
import { createDateFields, enhance, type DateFieldsController, type DateFieldsOptions } from '../src/index.js';

const controllers: DateFieldsController[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controllers.splice(0).forEach(controller => controller.destroy()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]).split('. ')[0]);

const { label: _label, dayLabel: _day, monthLabel: _month, yearLabel: _year, ...messages } = birthDate;
const row = '<div class="hw-date-fields-inputs">' + ([['day', 'اليوم'], ['month', 'الشهر'], ['year', 'السنة']] as const)
  .map(([part, label]) => `<label class="hw-date-fields-part" data-part="${part}"><span class="hw-label">${label}</span><input class="hw-input" data-hw-part="${part}"></label>`).join('') + '</div>';
const legend = '<legend class="hw-label">تاريخ الميلاد</legend>';
function mount(markup: string) { document.body.innerHTML = markup; return { group: document.querySelector<HTMLFieldSetElement>('.hw-date-fields')!, form: document.querySelector('form')! }; }
/** A form with one group, enhanced. */
function setup(options: DateFieldsOptions = {}, attributes = '', content = legend + row) {
  const { group, form } = mount(`<form><fieldset class="hw-field hw-date-fields" id="dob" data-hw="date-fields" ${attributes}>${content}</fieldset></form>`);
  const changed = vi.fn(); const controller = createDateFields(group, { ...messages, onValueChange: changed, ...options }); controllers.push(controller);
  return { group, form, changed, controller };
}
const input = (part: string) => document.querySelector<HTMLInputElement>(`[data-hw-part=${part}]`)!;
const texts = () => ['day', 'month', 'year'].map(part => input(part).value);
const write = (element: HTMLInputElement, text: string) => { element.value = text; element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (part: string, text: string) => { input(part).focus(); write(input(part), text); };
const typeDate = (...date: string[]) => { type('day', date[0]!); type('month', date[1]!); type('year', date[2]!); };
const leave = () => (document.activeElement as HTMLElement).blur();
const submitted = (form: HTMLFormElement) => new FormData(form).get('dob');
const invalidParts = () => ['day', 'month', 'year'].filter(part => input(part).getAttribute('aria-invalid') === 'true');
const message = () => document.querySelector('.hw-error');
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

describe('DateFields', () => {
  it('[df-markup] completes the authored inputs to the documented markup', () => {
    const { group } = setup({ name: 'dob', required: true }, 'aria-describedby="dob-hint" data-size="md" data-variant="outline"', `<legend class="hw-label">تاريخ الميلاد<span class="hw-required-marker" aria-hidden="true"> *</span></legend>${row}<p class="hw-hint" id="dob-hint">مثال: 5 3 1990</p>`);
    expect(fieldMarkup(group)).toBe(birthDateMarkup);
    expect(['day', 'month', 'year'].map(part => input(part).labels![0]!.textContent)).toEqual(['اليوم', 'الشهر', 'السنة']); expect(warnings()).toEqual([]);
  });

  it('[field-appearance] gives the size and the variant of the group to the inputs that state none, and takes them back', () => {
    const looks = () => ['day', 'month', 'year'].map(part => [input(part).dataset.size, input(part).dataset.variant]);
    setup({}, 'data-size="lg" data-variant="filled"'); expect(looks()).toEqual(Array(3).fill(['lg', 'filled'])); controllers.pop()!.destroy(); expect(looks()).toEqual(Array(3).fill([undefined, undefined]));
    input('day').dataset.size = 'sm'; controllers.push(createDateFields(document.querySelector('fieldset')!, birthDate)); expect(looks()).toEqual([['sm', 'filled'], ['lg', 'filled'], ['lg', 'filled']]);
  });

  it('[df-name] names the group and its inputs from the options where the markup has no name', () => {
    const bare = '<div class="hw-date-fields-inputs"><input data-hw-part="day"><input data-hw-part="month" aria-label="شهر"><input data-hw-part="year"></div>';
    const { group } = setup(birthDate, '', bare);
    expect(group.getAttribute('aria-label')).toBe('تاريخ الميلاد'); expect(['day', 'month', 'year'].map(part => input(part).getAttribute('aria-label'))).toEqual(['اليوم', 'شهر', 'السنة']);
    controllers.pop()!.destroy(); expect(group.hasAttribute('aria-label')).toBe(false); expect(input('day').hasAttribute('aria-label')).toBe(false);
  });

  it('[df-value] reports the ISO date once the three texts are a date, and an empty string once they are none', () => {
    const events = vi.fn(); document.addEventListener('hw:change', events);
    const { form, changed, controller } = setup({}, 'data-hw-name="dob"');
    type('day', '5'); type('month', '3'); type('year', '199');
    expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('');
    type('year', '1990'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(submitted(form)).toBe('1990-03-05'); expect(controller.value).toBe('1990-03-05');
    expect((events.mock.calls[0]![0] as CustomEvent).detail).toEqual({ value: '1990-03-05' }); expect(events.mock.calls[0]![0].target).toBe(document.getElementById('dob')); document.removeEventListener('hw:change', events);
    type('day', '05'); expect(changed).toHaveBeenCalledTimes(1); expect(texts()).toEqual(['05', '3', '1990']);
    type('day', '35'); expect(changed.mock.calls).toEqual([['1990-03-05'], ['']]); expect(texts()).toEqual(['35', '3', '1990']); expect(submitted(form)).toBe('');
  });

  it('[df-digits] turns Arabic and Persian digits into Latin digits and keeps the caret', () => {
    const { changed } = setup();
    typeDate('\u0660\u0665', '\u06f3', '\u0661\u0669\u0669\u0660'); expect(texts()).toEqual(['05', '3', '1990']); expect(changed).toHaveBeenLastCalledWith('1990-03-05');
    const year = input('year'); year.value = '1\u066690'; year.setSelectionRange(2, 2); year.dispatchEvent(new Event('input', { bubbles: true }));
    expect([year.value, year.selectionStart]).toEqual(['1690', 2]);
  });

  it('[df-paste] removes an authored maxlength, which cuts a pasted text before its spaces and marks are removed', () => {
    const { changed } = setup({}, '', legend + row.replaceAll('data-hw-part', 'maxlength="2" data-hw-part'));
    expect(['day', 'month', 'year'].filter(part => input(part).hasAttribute('maxlength'))).toEqual([]);
    typeDate(' 15', '\u200f3', '1990 '); expect(texts()).toEqual(['15', '3', '1990']); expect(changed.mock.calls).toEqual([['1990-03-15']]);
    controllers.pop()!.destroy(); expect(input('day').getAttribute('maxlength')).toBe('2');
  });

  it('[df-compose] leaves a composed text alone until its composition ends', () => {
    setup(); const day = input('day');
    day.focus(); day.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write(day, '\u0661'); expect(day.value).toBe('\u0661');
    day.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); expect(day.value).toBe('1');
  });

  it('[df-stay] never moves focus to the next input', () => { setup(); type('day', '12'); expect(document.activeElement).toBe(input('day')); });

  it('[df-commit] reports a violation when focus leaves the group, on the input to correct, until the draft changes', () => {
    const { group } = setup({}, 'aria-describedby="note dob-hint"', `${legend}${row}<p class="hw-hint" id="dob-hint">مثال</p><p id="note">ملاحظة</p>`);
    typeDate('31', '2', '1990'); expect(input('day').validationMessage).toBe(birthDate.invalidMessage);
    expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    input('month').focus(); expect(message()).toBeNull();
    leave();
    expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(message()!.previousElementSibling!.id).toBe('dob-hint');
    expect(group.getAttribute('aria-describedby')).toBe('note dob-hint dob-error'); expect(group.hasAttribute('aria-invalid')).toBe(false);
    type('day', ''); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(group.getAttribute('aria-describedby')).toBe('note dob-hint');
    leave(); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['day']);
    type('day', '28'); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
    // The same mistake made again is reported when focus leaves again, not while it is typed.
    type('day', '31'); leave(); expect(message()).not.toBeNull(); type('day', '28'); type('day', '31'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    for (const part of ['day', 'month', 'year']) write(input(part), ''); leave(); expect(message()).toBeNull();
  });

  it('[df-press] keeps its message back until a press outside is over, and for a press on the label of another input', async () => {
    const { form } = setup(); form.insertAdjacentHTML('beforeend', '<button type="button">التالي</button>'); const next = form.querySelector('button')!, label = input('month').labels![0]!;
    type('day', '31'); press(label); expect(document.activeElement).toBe(document.body); await release(label, input('month')); expect(message()).toBeNull();
    press(next); expect(message()).toBeNull(); await release(next); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['month']);
  });

  it('[df-window] reports nothing when another window takes the focus', () => {
    setup(); type('day', '31'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input('day')); expect(message()).toBeNull(); focused.mockRestore(); leave(); expect(message()).not.toBeNull();
  });

  it('[df-label] a click on a label that names the group moves focus to the first input, until it is destroyed', () => {
    mount(`<div class="hw-field"><label class="hw-label" for="dob">تاريخ الميلاد</label><fieldset class="hw-field hw-date-fields" id="dob" data-hw="date-fields">${row}</fieldset></div>`);
    const controller = createDateFields(document.querySelector('fieldset')!, messages), label = document.querySelector('label')!;
    label.click(); expect(document.activeElement).toBe(input('day')); leave(); controller.destroy(); label.click(); expect(document.activeElement).toBe(document.body);
  });

  it('[df-range] reports a date outside min and max with invalidMessage and never submits it', async () => {
    const { form, group, changed } = setup({ name: 'dob' }, 'data-hw-min="1900-01-01" data-hw-max="2026-10-15"');
    typeDate('16', '10', '2026'); leave();
    expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(invalidParts()).toEqual(['day']); expect(submitted(form)).toBe(''); expect(changed).not.toHaveBeenCalled();
    type('day', '15'); expect(submitted(form)).toBe('2026-10-15');
    group.dataset.hwMax = '2026-10-14'; await settle(); expect(submitted(form)).toBe(''); expect(changed).toHaveBeenLastCalledWith(''); expect(texts()).toEqual(['15', '10', '2026']);
  });

  it('[df-controlled] setValue replaces the typed texts and is not reported', () => {
    const { changed, controller, form } = setup({ name: 'dob', value: '1990-03-05' }); expect(texts()).toEqual(['5', '3', '1990']);
    type('month', '13'); leave(); expect(message()).not.toBeNull(); changed.mockClear();
    controller.setValue('2001-12-31'); expect(texts()).toEqual(['31', '12', '2001']); expect(message()).toBeNull(); expect(submitted(form)).toBe('2001-12-31'); expect(changed).not.toHaveBeenCalled();
    controller.setValue(''); expect(texts()).toEqual(['', '', '']); expect(controller.value).toBe(''); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-replace] drops the typed texts once the application gives another value, and reports nothing the reader did not enter', () => {
    const { controller } = setup({ min: '1990-01-01' });
    typeDate('31', '2', '1990'); leave(); expect(message()).not.toBeNull();
    controller.setValue('1980-01-01'); expect(texts()).toEqual(['1', '1', '1980']); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('year').validity.customError).toBe(true);
    controller.setValue(''); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
  });

  it('[df-calendar] writes a valid value in the new calendar and reports texts that become a date', async () => {
    const { form, group, changed, controller } = setup({ name: 'dob', value: '2025-06-26', min: '1900-01-01' }); expect(texts()).toEqual(['26', '6', '2025']);
    controller.setCalendar('islamic-umalqura'); expect(controller.calendar).toBe('islamic-umalqura'); expect(texts()).toEqual(['1', '1', '1447']); expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('2025-06-26');
    controller.setCalendar('gregory'); typeDate('2', '1', '1447'); leave(); expect(message()).not.toBeNull(); expect(changed).toHaveBeenLastCalledWith(''); changed.mockClear();
    group.dataset.hwCalendar = 'islamic-umalqura'; await settle();
    expect(texts()).toEqual(['2', '1', '1447']); expect(changed.mock.calls).toEqual([['2025-06-27']]); expect(submitted(form)).toBe('2025-06-27'); expect(message()).toBeNull();
  });

  it('[df-unsupported] names a date outside the Umm al-Qura table, also one the application holds', () => {
    const { form, controller } = setup({ name: 'dob' }, 'data-hw-calendar="islamic-umalqura"');
    typeDate('1', '1', '1990'); leave(); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['year']); expect(submitted(form)).toBe('');
    expect([...message()!.querySelectorAll('bdi[dir=ltr]')].map(node => node.textContent)).toEqual(['1924-08-01', '2077-11-16']);
    controller.setValue('1920-01-01');
    expect(texts()).toEqual(['', '', '']); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['day']); expect(form.checkValidity()).toBe(false); expect(controller.value).toBe('');
  });

  it('[df-required] blocks an empty submission with requiredMessage and marks the group after it only', async () => {
    const { form } = setup({ name: 'dob' }, '', legend + row.replace('data-hw-part="day"', 'data-hw-part="day" required'));
    expect(['day', 'month', 'year'].map(part => [input(part).required, input(part).getAttribute('aria-required')])).toEqual([[false, 'true'], [false, 'true'], [false, 'true']]);
    input('day').focus(); leave(); expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    expect(form.checkValidity()).toBe(false); expect(input('day').validationMessage).toBe(birthDate.requiredMessage); expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.requiredMessage);
    type('day', '5'); expect(invalidParts()).toEqual(['month']); expect(message()!.textContent).toBe(birthDate.incompleteMessage);
    type('month', '3'); type('year', '1990'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(form.checkValidity()).toBe(true);
    type('day', ''); form.checkValidity(); expect(message()).not.toBeNull(); form.reset(); await settle(); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('day').validationMessage).toBe(birthDate.requiredMessage);
  });

  it('[df-error] keeps the error of the application in place of its own message, and writes into an authored slot', () => {
    const { group } = setup({}, 'aria-invalid="true" aria-describedby="dob-error"', `${legend}${row}<p class="hw-error" id="dob-error">التاريخ لا يطابق الهوية.</p>`);
    typeDate('31', '2', '1990'); leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('التاريخ لا يطابق الهوية.'); expect(message()!.hasAttribute('role')).toBe(false); expect(invalidParts()).toEqual(['day']); expect(group.getAttribute('aria-describedby')).toBe('dob-error');
    controllers.pop()!.destroy();
    setup({}, '', `${legend}${row}<p class="hw-error" data-hw-error></p>`); typeDate('31', '2', '1990'); leave();
    expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(message()!.id).toBe('dob-error');
    type('day', '28'); expect(message()!.textContent).toBe(''); expect(message()!.hasAttribute('role')).toBe(false);
  });

  it('[df-reset] a form reset restores the default and reports it once', async () => {
    const { form, changed } = setup({ name: 'dob' }, 'data-hw-value="1990-03-05"');
    type('month', '13'); leave(); expect(message()).not.toBeNull(); changed.mockClear();
    form.reset(); await settle(); expect(texts()).toEqual(['5', '3', '1990']); expect(submitted(form)).toBe('1990-03-05'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    form.reset(); await settle(); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[df-reset] clears rejected texts when the default is empty, and reports nothing', async () => {
    const { form, changed } = setup({ name: 'dob' }); type('day', '31'); type('month', '2'); leave(); expect(message()).not.toBeNull();
    form.reset(); await settle(); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-authored] starts from authored texts and returns to them, in the calendar shown then', async () => {
    const authored = row.replace('data-hw-part="day"', 'data-hw-part="day" value="26"').replace('data-hw-part="month"', 'data-hw-part="month" value="06"').replace('data-hw-part="year"', 'data-hw-part="year" value="2025"');
    const { form, controller } = setup({ name: 'dob' }, '', legend + authored); expect(texts()).toEqual(['26', '06', '2025']); expect(submitted(form)).toBe('2025-06-26');
    type('day', '1'); controller.setCalendar('islamic-umalqura'); form.reset(); await settle(); expect(texts()).toEqual(['1', '1', '1447']); expect(submitted(form)).toBe('2025-06-26');
  });

  it('[df-form] follows form, readonly and disabled', async () => {
    document.body.innerHTML = `<form id="apply"></form><fieldset class="hw-date-fields" data-hw-value="1990-03-05">${legend}${row.replaceAll('data-hw-part', 'form="apply" readonly data-hw-part')}</fieldset>`;
    const form = document.querySelector('form')!, group = document.querySelector('fieldset')!; controllers.push(createDateFields(group, { ...messages, name: 'dob' }));
    expect(submitted(form)).toBe('1990-03-05'); group.disabled = true; await settle(); expect(submitted(form)).toBeNull(); group.disabled = false; await settle(); expect(submitted(form)).toBe('1990-03-05');
    input('day').disabled = true; await settle(); expect(submitted(form)).toBeNull();
  });

  it('[df-readonly] submits the date a read-only group shows, also outside min and max', async () => {
    const readOnly = (on: boolean) => { for (const part of ['day', 'month', 'year']) input(part).readOnly = on; };
    const { form, changed, controller } = setup({ name: 'dob', value: '1980-01-01', min: '1990-01-01' }, '', legend + row.replaceAll('data-hw-part', 'readonly data-hw-part'));
    expect(texts()).toEqual(['1', '1', '1980']); expect(submitted(form)).toBe('1980-01-01'); expect(controller.value).toBe('1980-01-01'); expect(form.checkValidity()).toBe(true);
    readOnly(false); await settle(); expect(submitted(form)).toBe(''); expect(form.checkValidity()).toBe(false);
    type('year', '1981'); readOnly(true); await settle(); expect(submitted(form)).toBe(''); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-readonly] reports nothing when the reader passes through a read-only group', async () => {
    setup(); type('day', '31'); for (const part of ['day', 'month', 'year']) input(part).readOnly = true; await settle();
    input('day').focus(); leave(); expect(message()).toBeNull(); expect(texts()).toEqual(['31', '', '']);
  });

  it('[df-autofill] splits bday for the Gregorian calendar and accepts three filled inputs', () => {
    const { changed, controller } = setup({ autocomplete: 'bday' });
    expect(['day', 'month', 'year'].map(part => input(part).getAttribute('autocomplete'))).toEqual(['bday-day', 'bday-month', 'bday-year']);
    write(input('day'), '05'); write(input('month'), '03'); write(input('year'), '1990'); expect(changed.mock.calls).toEqual([['1990-03-05']]);
    controller.setCalendar('islamic-umalqura'); expect(input('day').hasAttribute('autocomplete')).toBe(false);
  });

  it('[df-refill] accepts a script that fills the three inputs in one go over another date', () => {
    const { form, changed } = setup({ name: 'dob', value: '1980-01-01' }); write(input('day'), '01'); write(input('month'), '02'); write(input('year'), '2001');
    expect(changed).toHaveBeenLastCalledWith('2001-02-01'); expect(texts()).toEqual(['01', '02', '2001']); expect(submitted(form)).toBe('2001-02-01');
    changed.mockClear(); write(input('day'), '30'); write(input('month'), '02'); write(input('year'), '2002'); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-text] renders nothing for a missing text, warns once, and still blocks submission', () => {
    const bare = '<div><input data-hw-part="day"><input data-hw-part="month"><input data-hw-part="year"></div>';
    for (let time = 0; time < 2; time++) { document.body.innerHTML = `<fieldset class="hw-date-fields">${bare}</fieldset>`; const controller = createDateFields(document.querySelector('fieldset')!, { required: true }); controllers.push(controller); }
    expect(warnings().sort()).toEqual(['dayLabel', 'incompleteMessage', 'invalidMessage', 'label', 'monthLabel', 'requiredMessage', 'yearLabel'].map(name => `Hawiyah: DateFields requires "${name}"${name === 'requiredMessage' ? ' when required is set' : ''}`));
    expect(input('day').validationMessage).toBe(' '); expect(input('day').checkValidity()).toBe(false); expect(input('day').getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
  });

  it('[df-cleanup] restores the authored markup and can be created again', async () => {
    const { group, form, changed, controller } = setup({ name: 'dob', required: true, value: '1990-03-05' }); type('month', '13'); leave(); changed.mockClear();
    controller.destroy(); controller.destroy(); await settle();
    expect(group.outerHTML).toBe(`<fieldset class="hw-field hw-date-fields" id="dob" data-hw="date-fields">${legend}${row}</fieldset>`); expect(texts()).toEqual(['', '', '']); expect(form.checkValidity()).toBe(true);
    type('day', '4'); form.reset(); await settle(); expect(changed).not.toHaveBeenCalled(); controller.setValue('2001-01-01'); expect(texts()).toEqual(['', '', '']);
    controllers.push(createDateFields(group, { ...messages, name: 'dob', value: '2001-01-01' })); expect(texts()).toEqual(['1', '1', '2001']); expect(submitted(form)).toBe('2001-01-01');
  });

  it('[df-enhance] enhance() reads every option from the markup', () => {
    const attributes = Object.entries({ name: 'dob', value: '2025-06-26', calendar: 'islamic-umalqura', required: 'true', 'required-message': birthDate.requiredMessage, 'incomplete-message': birthDate.incompleteMessage, 'invalid-message': birthDate.invalidMessage, 'unsupported-message': birthDate.unsupportedMessage })
      .map(([name, value]) => `data-hw-${name}="${value}"`).join(' ');
    const { form } = mount(`<form dir="rtl"><fieldset class="hw-field hw-date-fields" data-hw="date-fields" ${attributes}>${legend}${row}</fieldset></form>`); const release = enhance(document);
    expect(texts()).toEqual(['1', '1', '1447']); expect(submitted(form)).toBe('2025-06-26');
    typeDate('', '', ''); expect(form.checkValidity()).toBe(false); expect(message()!.textContent).toBe(birthDate.requiredMessage); expect(warnings()).toEqual([]); release();
    expect(message()).toBeNull(); expect(form.querySelector('[type=hidden]')).toBeNull();
  });
});
