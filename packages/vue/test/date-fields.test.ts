import { createApp, createSSRApp, h, nextTick, reactive, ref, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { birthDate, birthDateMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../../core/test/fixtures/press.js';
import { DateFields, Field } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(text => text.startsWith('Hawiyah:')).map(text => text.split('. ')[0]);

async function mount(render: () => VNodeChild) {
  const host = document.createElement('div'); document.body.append(host); const app = createApp({ render }); apps.push(app); app.mount(host); await nextTick();
  return { host, group: host.querySelector('fieldset')!, form: host.querySelector('form')!, app };
}
const input = (part: string) => document.querySelector<HTMLInputElement>(`[data-part=${part}] input`)!;
const texts = () => ['day', 'month', 'year'].map(part => input(part).value);
const write = (element: HTMLInputElement, text: string) => { element.value = text; element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = async (part: string, text: string) => { input(part).focus(); write(input(part), text); await nextTick(); };
const typeDate = async (...date: string[]) => { await type('day', date[0]!); await type('month', date[1]!); await type('year', date[2]!); };
const leave = async () => { (document.activeElement as HTMLElement).blur(); await nextTick(); };
const submitted = (form: HTMLFormElement) => new FormData(form).get('dob');
const invalidParts = () => ['day', 'month', 'year'].filter(part => input(part).getAttribute('aria-invalid') === 'true');
const message = () => document.querySelector('.hw-error');

describe('DateFields', () => {
  it('[df-markup] renders the documented markup and names the group and its three inputs', async () => {
    const { group } = await mount(() => h(DateFields, { ...birthDate, id: 'dob', name: 'dob', required: true, hint: 'مثال: 5 3 1990' }));
    expect(fieldMarkup(group)).toBe(birthDateMarkup);
    expect(['day', 'month', 'year'].map(part => input(part).labels![0]!.textContent)).toEqual(['اليوم', 'الشهر', 'السنة']);
    expect(input('day').hasAttribute('placeholder')).toBe(false); expect(warn).not.toHaveBeenCalled();
  });

  it('[df-name] takes its name from aria-label, from a surrounding Field, or from a hidden legend', async () => {
    const { label: _label, ...unnamed } = birthDate;
    const { host } = await mount(() => [h(DateFields, { ...unnamed, 'aria-label': 'تاريخ الإصدار' }), h(DateFields, { ...birthDate, labelHidden: true }), h(Field, { label: 'تاريخ الانتهاء', hint: 'كما في الوثيقة' }, () => h(DateFields, unnamed))]);
    const [named, hidden, nested] = host.querySelectorAll('fieldset');
    expect(named!.getAttribute('aria-label')).toBe('تاريخ الإصدار'); expect(named!.querySelector('legend')).toBeNull();
    expect(hidden!.querySelector('legend')!.className).toBe('hw-label hw-sr-only');
    expect(document.getElementById(nested!.getAttribute('aria-labelledby')!)!.textContent).toBe('تاريخ الانتهاء');
    expect(document.getElementById(nested!.getAttribute('aria-describedby')!)!.textContent).toBe('كما في الوثيقة'); expect(warnings()).toEqual([]);
  });

  it('[df-value] reports the ISO date once the three texts are a date, and an empty string once they are none', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', 'onUpdate:modelValue': changed })));
    await type('day', '5'); await type('month', '3'); await type('year', '199');
    expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('');
    await type('year', '1990'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(submitted(form)).toBe('1990-03-05');
    await type('day', '05'); expect(changed).toHaveBeenCalledTimes(1); expect(texts()).toEqual(['05', '3', '1990']);
    await type('day', '35'); expect(changed.mock.calls).toEqual([['1990-03-05'], ['']]); expect(texts()).toEqual(['35', '3', '1990']); expect(submitted(form)).toBe('');
  });

  it('[df-digits] turns Arabic and Persian digits into Latin digits and keeps the caret', async () => {
    const changed = vi.fn(); await mount(() => h(DateFields, { ...birthDate, 'onUpdate:modelValue': changed }));
    await typeDate('\u0660\u0665', '\u06f3', '\u0661\u0669\u0669\u0660'); expect(texts()).toEqual(['05', '3', '1990']); expect(changed).toHaveBeenLastCalledWith('1990-03-05');
    const year = input('year'); year.focus(); year.value = '1\u066690'; year.setSelectionRange(2, 2); year.dispatchEvent(new Event('input', { bubbles: true })); await nextTick();
    expect([year.value, year.selectionStart]).toEqual(['1690', 2]);
  });

  it('[df-compose] leaves a composed text alone until its composition ends', async () => {
    await mount(() => h(DateFields, birthDate)); const day = input('day');
    day.focus(); day.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write(day, '\u0661'); await nextTick(); expect(day.value).toBe('\u0661');
    day.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); await nextTick(); expect(day.value).toBe('1');
  });

  it('[df-stay] never moves focus to the next input', async () => {
    await mount(() => h(DateFields, birthDate)); await type('day', '12'); expect(document.activeElement).toBe(input('day'));
  });

  it('[df-commit] reports a violation when focus leaves the group, on the input to correct, until the draft changes', async () => {
    const { group } = await mount(() => [h(DateFields, { ...birthDate, id: 'dob', hint: 'مثال', 'aria-describedby': 'note' }), h('p', { id: 'note' }, 'ملاحظة')]);
    await typeDate('31', '2', '1990'); expect(input('day').validationMessage).toBe(birthDate.invalidMessage);
    expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    input('month').focus(); await nextTick(); expect(message()).toBeNull();
    await leave();
    expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert');
    expect(group.getAttribute('aria-describedby')).toBe('note dob-hint dob-error'); expect(group.hasAttribute('aria-invalid')).toBe(false);
    await type('day', ''); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    await leave(); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['day']);
    await type('day', '28'); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
    // The same mistake made again is reported when focus leaves again, not while it is typed.
    await type('day', '31'); await leave(); expect(message()).not.toBeNull(); await type('day', '28'); await type('day', '31'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    for (const part of ['day', 'month', 'year']) write(input(part), ''); await nextTick(); await leave(); expect(message()).toBeNull();
  });

  it('[df-press] keeps its message back until a press outside is over, and for a press on the label of another input', async () => {
    const { host } = await mount(() => [h(DateFields, birthDate), h('button', 'التالي')]); const next = host.querySelector('button')!, label = input('month').labels![0]!;
    await type('day', '31'); press(label); expect(document.activeElement).toBe(document.body); await release(label, input('month')); expect(message()).toBeNull();
    press(next); await nextTick(); expect(message()).toBeNull(); await release(next); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['month']);
  });

  it('[df-window] reports nothing when another window takes the focus', async () => {
    await mount(() => h(DateFields, birthDate)); await type('day', '31'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input('day')); await nextTick(); expect(message()).toBeNull(); focused.mockRestore(); await leave(); expect(message()).not.toBeNull();
  });

  it('[df-label] a click on the label of a surrounding Field moves focus to the first input', async () => {
    const { label: _label, ...unnamed } = birthDate; await mount(() => h(Field, { label: 'تاريخ الانتهاء' }, () => h(DateFields, unnamed)));
    document.querySelector('label')!.click(); expect(document.activeElement).toBe(input('day'));
  });

  it('[df-range] reports a date outside min and max with invalidMessage and never submits it', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', min: '1900-01-01', max: '2026-10-15', 'onUpdate:modelValue': changed })));
    await typeDate('16', '10', '2026'); await leave();
    expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(invalidParts()).toEqual(['day']); expect(submitted(form)).toBe(''); expect(changed).not.toHaveBeenCalled();
    await type('day', '15'); expect(submitted(form)).toBe('2026-10-15');
  });

  it('[df-controlled] shows the bound value until the application changes it', async () => {
    const changed = vi.fn(); const bound = ref('1990-03-05'); const { app } = await mount(() => h(DateFields, { ...birthDate, modelValue: bound.value, 'onUpdate:modelValue': changed }));
    await type('year', '1991'); expect(changed.mock.calls).toEqual([['1991-03-05']]); expect(texts()).toEqual(['5', '3', '1990']);
    bound.value = '2001-12-31'; await nextTick(); expect(texts()).toEqual(['31', '12', '2001']); expect(changed).toHaveBeenCalledTimes(1);
    app.unmount(); apps.length = 0; document.body.replaceChildren();
    const date = ref(''); await mount(() => h(DateFields, { ...birthDate, modelValue: date.value, 'onUpdate:modelValue': value => { date.value = value; } }));
    await typeDate('05', '3', '1990'); expect(date.value).toBe('1990-03-05'); expect(texts()).toEqual(['05', '3', '1990']);
    await type('year', '199'); expect(date.value).toBe(''); expect(texts()).toEqual(['05', '3', '199']);
  });

  it('[df-replace] drops the typed texts once the application gives another value, and reports nothing the reader did not enter', async () => {
    const date = ref(''); await mount(() => h(DateFields, { ...birthDate, min: '1990-01-01', modelValue: date.value }));
    await typeDate('31', '2', '1990'); await leave(); expect(message()).not.toBeNull();
    date.value = '1980-01-01'; await nextTick(); expect(texts()).toEqual(['1', '1', '1980']); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('year').validity.customError).toBe(true);
    date.value = ''; await nextTick(); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
  });

  it('[df-calendar] writes a valid value in the new calendar and reports texts that become a date', async () => {
    const changed = vi.fn(); const calendar = ref<'gregory' | 'islamic-umalqura'>('gregory');
    const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', min: '1900-01-01', defaultValue: '2025-06-26', calendar: calendar.value, 'onUpdate:modelValue': changed }))); expect(texts()).toEqual(['26', '6', '2025']);
    calendar.value = 'islamic-umalqura'; await nextTick(); expect(texts()).toEqual(['1', '1', '1447']); expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('2025-06-26');
    calendar.value = 'gregory'; await nextTick(); await typeDate('2', '1', '1447'); await leave(); expect(message()).not.toBeNull(); expect(changed).toHaveBeenLastCalledWith(''); changed.mockClear();
    calendar.value = 'islamic-umalqura'; await nextTick();
    expect(texts()).toEqual(['2', '1', '1447']); expect(changed.mock.calls).toEqual([['2025-06-27']]); expect(submitted(form)).toBe('2025-06-27'); expect(message()).toBeNull();
  });

  it('[df-unsupported] names a date outside the Umm al-Qura table, also one the application holds', async () => {
    const held = reactive<{ modelValue?: string }>({}); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, calendar: 'islamic-umalqura', name: 'dob', ...held })));
    await typeDate('1', '1', '1990'); await leave(); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['year']); expect(submitted(form)).toBe('');
    expect([...message()!.querySelectorAll('bdi[dir=ltr]')].map(node => node.textContent)).toEqual(['1924-08-01', '2077-11-16']);
    held.modelValue = '1920-01-01'; await nextTick();
    expect(texts()).toEqual(['', '', '']); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['day']); expect(form.checkValidity()).toBe(false);
  });

  it('[df-required] blocks an empty submission with requiredMessage and marks the group after it only', async () => {
    const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', required: true })));
    input('day').focus(); await leave(); expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    expect(form.checkValidity()).toBe(false); await nextTick();
    expect(input('day').validationMessage).toBe(birthDate.requiredMessage); expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.requiredMessage);
    await type('day', '5'); expect(invalidParts()).toEqual(['month']); expect(message()!.textContent).toBe(birthDate.incompleteMessage);
    await type('month', '3'); await type('year', '1990'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(form.checkValidity()).toBe(true);
    await type('day', ''); form.checkValidity(); await nextTick(); expect(message()).not.toBeNull(); form.reset(); await Promise.resolve(); await nextTick(); await nextTick(); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('day').validationMessage).toBe(birthDate.requiredMessage);
  });

  it('[df-error] shows the error of the application on the group and before its own message', async () => {
    const { group } = await mount(() => h(DateFields, { ...birthDate, id: 'dob', error: 'التاريخ لا يطابق الهوية.' }));
    expect(group.getAttribute('aria-invalid')).toBe('true'); expect(group.getAttribute('aria-describedby')).toBe('dob-error'); expect(message()!.hasAttribute('role')).toBe(false); expect(invalidParts()).toEqual([]);
    await typeDate('31', '2', '1990'); await leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('التاريخ لا يطابق الهوية.'); expect(invalidParts()).toEqual(['day']);
  });

  it('[df-reset] a form reset restores the default and reports it once', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', defaultValue: '1990-03-05', 'onUpdate:modelValue': changed })));
    const reset = async () => { form.reset(); await Promise.resolve(); await nextTick(); await nextTick(); };
    await type('month', '13'); await leave(); expect(message()).not.toBeNull(); changed.mockClear();
    await reset(); expect(texts()).toEqual(['5', '3', '1990']); expect(submitted(form)).toBe('1990-03-05'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    await reset(); expect(changed).toHaveBeenCalledTimes(1); expect(texts()).toEqual(['5', '3', '1990']);
  });

  it('[df-reset] clears rejected texts when the default is empty, and reports nothing', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', 'onUpdate:modelValue': changed }))); await type('day', '31'); await type('month', '2'); await leave(); expect(message()).not.toBeNull();
    form.reset(); await Promise.resolve(); await nextTick(); await nextTick(); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-form] follows form, readonly and disabled', async () => {
    const state = reactive({ readonly: true, disabled: false }); await mount(() => [h('form', { id: 'apply' }), h(DateFields, { ...birthDate, name: 'dob', form: 'apply', defaultValue: '1990-03-05', ...state })]); const form = document.querySelector('form')!;
    expect(submitted(form)).toBe('1990-03-05'); expect(['day', 'month', 'year'].every(part => input(part).readOnly && input(part).form === form)).toBe(true);
    state.disabled = true; await nextTick(); expect(submitted(form)).toBeNull(); expect(input('day').matches(':disabled')).toBe(true);
  });

  it('[df-readonly] submits the date a read-only group shows, also outside min and max', async () => {
    const changed = vi.fn(); const readonly = ref(true); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', readonly: readonly.value, min: '1990-01-01', defaultValue: '1980-01-01', 'onUpdate:modelValue': changed })));
    expect(texts()).toEqual(['1', '1', '1980']); expect(submitted(form)).toBe('1980-01-01'); expect(form.checkValidity()).toBe(true);
    readonly.value = false; await nextTick(); expect(submitted(form)).toBe(''); expect(form.checkValidity()).toBe(false);
    await type('year', '1981'); readonly.value = true; await nextTick(); expect(submitted(form)).toBe(''); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-readonly] reports nothing when the reader passes through a read-only group', async () => {
    const readonly = ref(false); await mount(() => h(DateFields, { ...birthDate, readonly: readonly.value })); await type('day', '31'); readonly.value = true; await nextTick();
    input('day').focus(); await leave(); expect(message()).toBeNull(); expect(texts()).toEqual(['31', '', '']);
  });

  it('[df-ids] keeps its own ids apart from those of a surrounding Field and of a second group', async () => {
    const { label: _label, ...unnamed } = birthDate;
    const { host } = await mount(() => [h(Field, { controlId: 'dob', label: 'تاريخ الانتهاء', hint: 'كما في الوثيقة' }, () => h(DateFields, { ...unnamed, hint: 'مثال', error: 'خطأ' })), h(DateFields, { ...birthDate, hint: 'مثال' }), h(DateFields, { ...birthDate, hint: 'مثال' })]);
    const ids = [...host.querySelectorAll('[id]')].map(node => node.id); expect(new Set(ids).size).toBe(ids.length); expect(host.querySelector('fieldset')!.id).toBe('dob');
    expect(host.querySelector('fieldset')!.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['كما في الوثيقة', 'مثال', 'خطأ']);
  });

  it('[df-autofill] splits bday for the Gregorian calendar and accepts three filled inputs', async () => {
    const changed = vi.fn(); const calendar = ref<'gregory' | 'islamic-umalqura'>('gregory'); await mount(() => h(DateFields, { ...birthDate, autocomplete: 'bday', calendar: calendar.value, 'onUpdate:modelValue': changed }));
    expect(['day', 'month', 'year'].map(part => input(part).autocomplete)).toEqual(['bday-day', 'bday-month', 'bday-year']);
    write(input('day'), '05'); write(input('month'), '03'); write(input('year'), '1990'); await nextTick(); expect(changed.mock.calls).toEqual([['1990-03-05']]);
    calendar.value = 'islamic-umalqura'; await nextTick(); expect(input('day').hasAttribute('autocomplete')).toBe(false);
  });

  it('[df-refill] accepts a script that fills the three inputs in one go over another date', async () => {
    const changed = vi.fn(); const date = ref('1980-01-01'); const { form } = await mount(() => h('form', h(DateFields, { ...birthDate, name: 'dob', modelValue: date.value, 'onUpdate:modelValue': next => { changed(next); date.value = next; } })));
    write(input('day'), '01'); write(input('month'), '02'); write(input('year'), '2001'); await nextTick();
    expect(changed).toHaveBeenLastCalledWith('2001-02-01'); expect(texts()).toEqual(['01', '02', '2001']); expect(submitted(form)).toBe('2001-02-01');
    changed.mockClear(); write(input('day'), '30'); write(input('month'), '02'); write(input('year'), '2002'); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-text] renders nothing for a missing text, warns once, and still blocks submission', async () => {
    await mount(() => [h(DateFields as never, { required: true }), h(DateFields as never, { required: true })]);
    expect(document.querySelector('legend')).toBeNull(); expect(document.querySelector('.hw-label')).toBeNull(); expect(input('day').validationMessage).toBe(' ');
    expect(input('day').checkValidity()).toBe(false); await nextTick(); expect(input('day').getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    await typeDate('5', '3', ''); await typeDate('31', '2', '1990');
    expect(warnings().sort()).toEqual(['dayLabel', 'incompleteMessage', 'invalidMessage', 'label', 'monthLabel', 'requiredMessage', 'yearLabel'].map(name => `Hawiyah: DateFields requires "${name}"${name === 'requiredMessage' ? ' when required is set' : ''}`));
  });

  it('[df-empty-label] renders no legend for an empty label beside another name', async () => {
    const { group } = await mount(() => h(DateFields, { ...birthDate, label: '', 'aria-label': 'تاريخ الإصدار' })); expect(group.querySelector('legend')).toBeNull(); expect(warnings()).toEqual([]);
  });

  it('[df-cleanup] stops following the form after it is removed', async () => {
    const changed = vi.fn(); const shown = ref(true); const { form } = await mount(() => h('form', shown.value ? [h(DateFields, { ...birthDate, 'onUpdate:modelValue': changed })] : [])); await typeDate('5', '3', '1990'); changed.mockClear();
    shown.value = false; await nextTick(); form.reset(); await Promise.resolve(); await nextTick(); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-ssr] renders on the server and hydrates without a mismatch', async () => {
    const view = () => h('div', { dir: 'rtl' }, h(DateFields, { ...birthDate, name: 'dob', required: true, calendar: 'islamic-umalqura', defaultValue: '2025-06-26', hint: 'مثال', autocomplete: 'bday' }));
    const html = await renderToString(createSSRApp({ render: view })); expect(html).toContain('value="1447"'); expect(html).toContain('value="2025-06-26"');
    const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const server = [...host.querySelectorAll('*')]; const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = createSSRApp({ render: view }); apps.push(app); app.mount(host); await nextTick();
    expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect([...host.querySelectorAll('*')].every((element, index) => element === server[index])).toBe(true); error.mockRestore();
    await type('day', '2'); expect(host.querySelector<HTMLInputElement>('[type=hidden]')!.value).toBe('2025-06-27');
  });
});
