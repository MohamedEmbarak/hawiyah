import { createApp, createSSRApp, h, nextTick, reactive, ref, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { account, accountMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../../core/test/fixtures/press.js';
import { Field, IdentifierField } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(text => text.startsWith('Hawiyah:')).map(text => text.split('. ')[0]);

async function mount(render: () => VNodeChild) {
  const host = document.createElement('div'); document.body.append(host); const app = createApp({ render }); apps.push(app); app.mount(host); await nextTick();
  return { host, form: host.querySelector('form')! };
}
/** The example number of the ISO 13616 registry, and a made-up reference of digits. */
const iban = 'SA0380000000608010167519', grouped = 'SA03 8000 0000 6080 1016 7519';
const reference = { length: 10, prefix: ['1', '2'], characters: 'digits' } as const;
const input = () => document.querySelector<HTMLInputElement>('.hw-identifier-field')!;
const write = (text: string, caret = text.length) => { const element = input(); element.value = text; if (document.activeElement === element) element.setSelectionRange(caret, caret); element.dispatchEvent(new Event('input', { bubbles: true })); };
const settle = async () => { await nextTick(); await nextTick(); };
const type = async (text: string, caret?: number) => { input().focus(); write(text, caret); await settle(); };
const leave = async () => { input().blur(); await settle(); };
const submitted = (form: HTMLFormElement) => new FormData(form).getAll('iban');
const message = () => document.querySelector('.hw-error');

describe('IdentifierField', () => {
  it('[if-markup] renders the documented markup', async () => {
    const { host } = await mount(() => [h(IdentifierField, { ...account, format: 'iban', id: 'account', name: 'iban', required: true }), h(IdentifierField, { ...account, format: reference, name: 'reference', placeholder: '1XXXXXXXXX', autocomplete: 'off', 'data-test': 'kept', class: 'wide' })]);
    const [first, second] = host.querySelectorAll('.hw-field'); expect(fieldMarkup(first!)).toBe(accountMarkup); expect(input().labels![0]!.textContent).toBe('رقم الآيبان *'); expect(warn).not.toHaveBeenCalled();
    const field = second!.querySelector('input')!; expect([field.name, field.getAttribute('inputmode'), field.getAttribute('autocapitalize'), field.placeholder, field.getAttribute('autocomplete'), field.dataset.test, field.className]).toEqual(['reference', 'numeric', 'off', '1XXXXXXXXX', 'off', 'kept', 'wide hw-input hw-identifier-field']);
    expect(second!.querySelector('[type=hidden]')).toBeNull(); expect(field.hasAttribute('maxlength')).toBe(false);
  });

  it('[if-name] takes its name from aria-label or from a surrounding Field', async () => {
    const { invalidMessage } = account; const { host } = await mount(() => [h(IdentifierField, { format: 'iban', invalidMessage, 'aria-label': 'رقم الحساب' }), h(Field, { label: 'حساب الراتب', hint: 'كما في خطاب البنك' }, () => h(IdentifierField, { format: 'iban', invalidMessage }))]);
    const [named, nested] = host.querySelectorAll('input'); expect(named!.getAttribute('aria-label')).toBe('رقم الحساب'); expect(named!.labels).toHaveLength(0);
    expect(nested!.labels![0]!.textContent).toBe('حساب الراتب'); expect(document.getElementById(nested!.getAttribute('aria-describedby')!)!.textContent).toBe('كما في خطاب البنك'); expect(warnings()).toEqual([]);
  });

  it('[if-paste] accepts separators, direction marks and Arabic digits, and reports the canonical value', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(IdentifierField, { ...account, format: 'iban', name: 'iban', 'onUpdate:modelValue': changed })));
    await type('\u200fsa\u0660\u0663 8000-0000\u00a06080\u20131016 7519\u200f');
    expect(input().value).toBe(iban); expect(changed.mock.calls).toEqual([[iban]]); expect(submitted(form)).toEqual([iban]); expect(input().validity.valid).toBe(true);
  });

  it('[if-groups] shows groups while idle and the plain value while editing, with the caret on the same character', async () => {
    const changed = vi.fn(); await mount(() => h(IdentifierField, { ...account, format: 'iban', defaultValue: iban, 'onUpdate:modelValue': changed })); expect(input().value).toBe(grouped);
    input().setSelectionRange(7, 7); input().focus(); await settle(); expect(input().value).toBe(iban); expect(input().selectionStart).toBe(6);
    await type(`${iban.slice(0, 6)} 9${iban.slice(6)}`, 8); expect([input().value, input().selectionStart]).toEqual([`${iban.slice(0, 6)}9${iban.slice(6)}`, 7]);
    await type(iban); await leave(); expect(input().value).toBe(grouped); expect(changed).toHaveBeenLastCalledWith(iban);
    write(iban); await settle(); expect(input().value).toBe(grouped);
  });

  it('[if-select] keeps the characters that a script selects with the focus', async () => {
    await mount(() => h(IdentifierField, { ...account, format: 'iban', defaultValue: iban }));
    input().focus(); input().setSelectionRange(5, 9); await settle(); expect([input().value, input().selectionStart, input().selectionEnd]).toEqual([iban, 4, 8]);
  });

  it('[if-press] changes its text and shows its message only when a press is over', async () => {
    const { host } = await mount(() => [h(IdentifierField, { ...account, format: 'iban', defaultValue: iban }), h('button', 'التالي')]); const next = host.querySelector('button')!;
    press(input()); await settle(); expect(input().value).toBe(grouped); input().setSelectionRange(12, 12); await release(input()); expect([input().value, input().selectionStart]).toEqual([iban, 10]);
    await type('SA03'); press(next); await settle(); expect(message()).toBeNull(); await release(next); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it('[if-window] reports nothing and keeps the plain text when another window takes the focus', async () => {
    await mount(() => h(IdentifierField, { ...account, format: 'iban' })); await type('SA038'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input()); await settle(); expect([input().value, message()]).toEqual(['SA038', null]); focused.mockRestore(); await leave(); expect(message()).not.toBeNull();
  });

  it('[if-excess] keeps characters that do not belong, and those too many', async () => {
    await mount(() => h(IdentifierField, { ...account, format: reference })); await type('10a01010101'); expect(input().value).toBe('10a01010101'); expect(input().validationMessage).toBe(account.invalidMessage); expect(message()).toBeNull();
    await type('10101010101'); expect(input().value).toBe('10101010101'); await leave(); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it.each([['national-id', '1'], ['residency', '2'], ['commercial-registration', '7']] as const)('[if-saudi] %s takes ten digits that start with %s', async (format, first) => {
    const changed = vi.fn(); await mount(() => h(IdentifierField, { ...account, format, 'onUpdate:modelValue': changed })); expect(input().getAttribute('inputmode')).toBe('numeric');
    await type(`${first}\u0660\u0662\u0663 456 784`); await leave(); expect(changed.mock.calls).toEqual([[`${first}023456784`]]); expect(input().validity.valid).toBe(true); expect(message()).toBeNull();
    for (const wrong of ['3023456784', `${first}02345678`, `${first}0234567840`]) { await type(wrong); await leave(); expect([wrong, message()?.textContent]).toEqual([wrong, account.invalidMessage]); }
  });

  it('[if-compose] leaves a composed text alone until its composition ends', async () => {
    const changed = vi.fn(); await mount(() => h(IdentifierField, { ...account, format: reference, 'onUpdate:modelValue': changed }));
    input().focus(); input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write('\u0661 '); await settle(); expect(input().value).toBe('\u0661 '); expect(changed.mock.calls).toEqual([['1']]);
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); await settle(); expect(input().value).toBe('1'); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[if-commit] reports a wrong form when focus leaves, until the value has the form or is empty', async () => {
    await mount(() => [h(IdentifierField, { ...account, id: 'account', format: 'iban', 'aria-describedby': 'note' }), h('p', { id: 'note' }, 'ملاحظة')]);
    await type('SA03'); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull(); expect(input().validity.customError).toBe(true);
    await leave(); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.textContent).toBe(account.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(input().getAttribute('aria-describedby')).toBe('note account-hint account-error');
    const shown = message(); await type('SA0380'); expect(message()).toBe(shown);
    await type(iban); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valid).toBe(true);
    await type(iban.replace('7519', '7591')); expect(message()).toBeNull(); await leave(); expect(message()).not.toBeNull(); await type(''); expect(message()).toBeNull(); expect(input().validity.valid).toBe(true);
  });

  it('[if-submit] blocks submission of a wrong form and of an empty required field', async () => {
    const { form } = await mount(() => h('form', h(IdentifierField, { ...account, format: 'iban', name: 'iban', required: true }))); const check = async () => { const valid = form.checkValidity(); await settle(); return valid; };
    expect(await check()).toBe(false); expect(input().validity.valueMissing).toBe(true); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    await type('SA0'); expect(message()!.textContent).toBe(account.invalidMessage); expect(await check()).toBe(false); expect(input().validationMessage).toBe(account.invalidMessage);
    await type(iban); expect(await check()).toBe(true); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull();
    await type(''); await check(); expect(input().getAttribute('aria-invalid')).toBe('true'); form.reset(); await Promise.resolve(); await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valueMissing).toBe(true);
  });

  it('[if-refill] clears a failed submission when a complete value arrives at once, pasted or from the application', async () => {
    const state = reactive<{ modelValue?: string; required: boolean; readonly: boolean }>({ required: true, readonly: false }), key = ref(0); const { form } = await mount(() => h('form', h(IdentifierField, { key: key.value, ...account, format: 'iban', name: 'iban', ...state }))); const check = async () => { form.checkValidity(); await settle(); };
    await check(); expect(input().getAttribute('aria-invalid')).toBe('true'); await type(iban); expect(input().hasAttribute('aria-invalid')).toBe(false);
    key.value = 1; state.modelValue = ''; await settle(); await check(); expect(input().getAttribute('aria-invalid')).toBe('true');
    state.modelValue = iban; await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(form.checkValidity()).toBe(true);
    state.modelValue = ''; await settle(); await check(); state.required = false; await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false);
    state.required = true; await settle(); await check(); state.readonly = true; await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-replace] does not report a wrong form that the application gave after the reader left', async () => {
    const changed = vi.fn(); const value = ref('SA03'); await mount(() => h(IdentifierField, { ...account, format: 'iban', modelValue: value.value, 'onUpdate:modelValue': changed }));
    input().focus(); await leave(); expect(message()).not.toBeNull();
    value.value = 'SA04'; await settle(); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.customError).toBe(true); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-controlled] shows the bound value until the application changes it', async () => {
    const changed = vi.fn(); const bound = ref('SA03'); await mount(() => h(IdentifierField, { ...account, format: 'iban', modelValue: bound.value, 'onUpdate:modelValue': changed }));
    await type('SA038'); expect(changed.mock.calls).toEqual([['SA038']]); expect(input().value).toBe('SA03');
    bound.value = iban; await settle(); expect(input().value).toBe(iban); await leave(); expect(input().value).toBe(grouped); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[if-inline-format] keeps the draft, the caret and the message when the format object is written inline', async () => {
    const value = ref(''), other = ref(0); await mount(() => [h(IdentifierField, { ...account, format: { length: { min: 4, max: 8 }, characters: 'digits', groups: [4, 4] }, name: 'iban', modelValue: value.value, 'onUpdate:modelValue': next => { value.value = next; } }), h('output', other.value)]);
    await type('123 5', 2); expect([input().value, input().selectionStart]).toEqual(['1235', 2]); const element = input();
    other.value++; await settle(); expect(document.querySelector('output')!.textContent).toBe('1'); expect([input().value, input().selectionStart]).toEqual(['1235', 2]); expect(input()).toBe(element);
    await type('123'); await leave(); const shown = message(); expect(shown).not.toBeNull(); other.value++; await settle(); expect(message()).toBe(shown);
  });

  it('[if-error] shows the error of the application before its own message', async () => {
    const state = reactive<{ error?: string }>({ error: 'لا يخص هذا الرقم حسابك.' }); await mount(() => h(IdentifierField, { ...account, id: 'account', format: 'iban', ...state }));
    expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.hasAttribute('role')).toBe(false); const element = input();
    await type('SA0'); await leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('لا يخص هذا الرقم حسابك.');
    delete state.error; await settle(); expect(message()!.textContent).toBe(account.invalidMessage); expect(input()).toBe(element);
  });

  it('[if-reset] a form reset restores the default and reports it once', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(IdentifierField, { ...account, format: 'iban', name: 'iban', defaultValue: grouped, 'onUpdate:modelValue': changed }))); expect(submitted(form)).toEqual([iban]);
    const reset = async () => { form.reset(); await Promise.resolve(); await settle(); };
    await type('SA0'); await leave(); expect(message()).not.toBeNull(); changed.mockClear();
    await reset(); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]); expect(changed.mock.calls).toEqual([[iban]]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    await reset(); expect(changed).toHaveBeenCalledTimes(1); expect(input().value).toBe(grouped);
  });

  it('[if-reset] reports nothing when the bound value differs from the default in its separators only', async () => {
    const changed = vi.fn(); const { form } = await mount(() => h('form', h(IdentifierField, { ...account, format: 'iban', modelValue: grouped, defaultValue: iban, 'onUpdate:modelValue': changed })));
    form.reset(); await Promise.resolve(); await settle(); expect(changed).not.toHaveBeenCalled(); expect(input().value).toBe(grouped);
  });

  it('[if-form] follows form, readonly and disabled, and submits one value without groups too', async () => {
    const state = reactive({ readonly: true, disabled: false }), plain = ref(false);
    await mount(() => [h('form', { id: 'apply' }), plain.value ? h(IdentifierField, { key: 1, ...account, format: reference, name: 'iban', form: 'apply', defaultValue: '1010-101010' }) : h(IdentifierField, { key: 2, ...account, format: 'iban', name: 'iban', form: 'apply', defaultValue: iban, ...state })]); const form = document.querySelector('form')!;
    expect(submitted(form)).toEqual([iban]); input().focus(); await settle(); expect(input().value).toBe(grouped); expect(input().readOnly).toBe(true); await leave();
    state.disabled = true; await settle(); expect(submitted(form)).toEqual([]);
    plain.value = true; await settle(); expect(submitted(form)).toEqual(['1010101010']);
  });

  it('[if-readonly] reports nothing when the reader passes through a read-only field with a wrong form', async () => {
    await mount(() => h(IdentifierField, { ...account, format: 'iban', readonly: true, defaultValue: 'SA03800' })); input().focus(); await settle(); expect(input().value).toBe('SA03 800');
    await leave(); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-text] renders nothing for a missing text, warns once, and still blocks submission', async () => {
    await mount(() => [h(IdentifierField as never, { format: 'iban' }), h(IdentifierField as never, { format: 'iban' })]); await type('SA0'); await leave();
    expect(warnings().sort()).toEqual(['invalidMessage', 'label'].map(name => `Hawiyah: IdentifierField requires "${name}"`)); expect(document.querySelector('label')).toBeNull();
    expect(message()).toBeNull(); expect(input().validationMessage).toBe(' '); expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('[if-empty-label] renders no label for an empty label beside another name', async () => {
    const { host } = await mount(() => h(IdentifierField, { format: 'iban', invalidMessage: account.invalidMessage, label: '', 'aria-label': 'رقم الحساب' })); expect(host.querySelector('label')).toBeNull(); expect(warnings()).toEqual([]);
  });

  it('[if-cleanup] stops following the form after it is removed', async () => {
    const changed = vi.fn(); const on = ref(true); const { form } = await mount(() => h('form', on.value ? [h(IdentifierField, { ...account, format: 'iban', 'onUpdate:modelValue': changed })] : [])); await type('SA'); changed.mockClear();
    on.value = false; await settle(); form.reset(); await Promise.resolve(); await settle(); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-ssr] renders on the server and hydrates without a mismatch', async () => {
    const view = () => h('div', { dir: 'rtl' }, h(IdentifierField, { ...account, format: 'iban', name: 'iban', required: true, defaultValue: iban }));
    const html = await renderToString(createSSRApp({ render: view })); expect(html).toContain(`value="${grouped}"`); expect(html).toContain(`value="${iban}"`); expect(html).toContain('spellcheck="false"');
    const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const server = [...host.querySelectorAll('*')]; const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = createSSRApp({ render: view }); apps.push(app); app.mount(host); await settle();
    expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect([...host.querySelectorAll('*')].every((element, index) => element === server[index])).toBe(true); error.mockRestore();
    input().focus(); await settle(); expect(input().value).toBe(iban);
  });
});
