// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { account, accountMarkup, fieldMarkup } from '../../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../../core/test/fixtures/press.js';
import { createIdentifierField, enhance, type IdentifierFieldController, type IdentifierFieldOptions } from '../src/index.js';

const controllers: IdentifierFieldController[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controllers.splice(0).forEach(controller => controller.destroy()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]).split('. ')[0]);

/** The example number of the ISO 13616 registry, and a made-up reference of digits. */
const iban = 'SA0380000000608010167519', grouped = 'SA03 8000 0000 6080 1016 7519';
const reference = { length: 10, prefix: ['1', '2'], characters: 'digits' } as const;
const caption = '<label class="hw-label" id="account-label" for="account">رقم الآيبان</label>';
/** A form with one enhanced field; `attributes` are those of the input. */
function setup(options: IdentifierFieldOptions = {}, attributes = '', rest = '', before = caption) {
  document.body.innerHTML = `<form><div class="hw-field" data-hw="identifier-field">${before}<input class="hw-input" id="account" data-hw-identifier-input ${attributes}>${rest}</div></form>`;
  const root = document.querySelector<HTMLElement>('.hw-field')!; const changed = vi.fn();
  const controller = createIdentifierField(root, { format: 'iban', invalidMessage: account.invalidMessage, onValueChange: changed, ...options }); controllers.push(controller);
  return { root, form: document.querySelector('form')!, changed, controller };
}
const input = () => document.querySelector<HTMLInputElement>('[data-hw-identifier-input]')!;
const write = (text: string, caret = text.length) => { const element = input(); element.value = text; if (document.activeElement === element) element.setSelectionRange(caret, caret); element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (text: string, caret?: number) => { input().focus(); write(text, caret); };
const leave = () => input().blur();
const submitted = (form: HTMLFormElement) => new FormData(form).getAll('iban');
const message = () => document.querySelector('.hw-error');
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

describe('IdentifierField', () => {
  it('[if-markup] completes the authored input to the documented markup', () => {
    const { root } = setup({}, 'name="iban" required aria-labelledby="account-label" aria-describedby="account-hint" data-size="md" data-variant="outline"', '<p class="hw-hint" id="account-hint">يبدأ بالحرفين SA</p>', caption.replace('</label>', '<span class="hw-required-marker" aria-hidden="true"> *</span></label>'));
    expect(fieldMarkup(root)).toBe(accountMarkup); expect(warnings()).toEqual([]);
    controllers.pop()!.destroy(); setup({ format: reference }, 'name="reference" maxlength="10"');
    expect([input().name, input().getAttribute('inputmode'), input().getAttribute('autocapitalize'), input().hasAttribute('maxlength')]).toEqual(['reference', 'numeric', 'off', false]); expect(document.querySelector('[type=hidden]')).toBeNull();
  });

  it('[if-name] names the input from the label option where the markup has no name', () => {
    setup({ label: 'رقم الحساب' }, '', '', ''); expect(input().getAttribute('aria-label')).toBe('رقم الحساب'); controllers.pop()!.destroy(); expect(input().hasAttribute('aria-label')).toBe(false);
  });

  it('[if-paste] accepts separators, direction marks and Arabic digits, and reports the canonical value', () => {
    const events = vi.fn(); document.addEventListener('hw:change', events); const { form, changed, controller, root } = setup({}, 'name="iban"');
    type('\u200fsa\u0660\u0663 8000-0000\u00a06080\u20131016 7519\u200f');
    expect(input().value).toBe(iban); expect(changed.mock.calls).toEqual([[iban]]); expect(controller.value).toBe(iban); expect(submitted(form)).toEqual([iban]); expect(input().validity.valid).toBe(true);
    expect((events.mock.calls[0]![0] as CustomEvent).detail).toEqual({ value: iban }); expect(events.mock.calls[0]![0].target).toBe(root); document.removeEventListener('hw:change', events);
  });

  it('[if-groups] shows groups while idle and the plain value while editing, with the caret on the same character', async () => {
    const { changed } = setup({ value: iban }); expect(input().value).toBe(grouped);
    input().setSelectionRange(7, 7); input().focus(); await settle(); expect(input().value).toBe(iban); expect(input().selectionStart).toBe(6);
    type(`${iban.slice(0, 6)} 9${iban.slice(6)}`, 8); expect([input().value, input().selectionStart]).toEqual([`${iban.slice(0, 6)}9${iban.slice(6)}`, 7]);
    type(iban); leave(); expect(input().value).toBe(grouped); expect(changed).toHaveBeenLastCalledWith(iban);
    write(iban); expect(input().value).toBe(grouped);
  });

  it('[if-select] keeps the characters that a script selects with the focus', async () => {
    setup({ value: iban }); input().focus(); input().setSelectionRange(5, 9); await settle(); expect([input().value, input().selectionStart, input().selectionEnd]).toEqual([iban, 4, 8]);
  });

  it('[if-press] changes its text and shows its message only when a press is over', async () => {
    const { form } = setup({ value: iban }); form.insertAdjacentHTML('beforeend', '<button type="button">التالي</button>'); const next = form.querySelector('button')!;
    press(input()); await settle(); expect(input().value).toBe(grouped); input().setSelectionRange(12, 12); await release(input()); expect([input().value, input().selectionStart]).toEqual([iban, 10]);
    type('SA03'); press(next); expect(message()).toBeNull(); await release(next); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it('[if-window] reports nothing and keeps the plain text when another window takes the focus', async () => {
    setup(); type('SA038'); await settle(); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    leaveWindow(input()); expect([input().value, message()]).toEqual(['SA038', null]); focused.mockRestore(); leave(); expect(message()).not.toBeNull();
  });

  it('[if-excess] keeps characters that do not belong, and those too many', () => {
    setup({ format: reference }); type('10a01010101'); expect(input().value).toBe('10a01010101'); expect(input().validationMessage).toBe(account.invalidMessage); expect(message()).toBeNull();
    type('10101010101'); expect(input().value).toBe('10101010101'); leave(); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it.each([['national-id', '1'], ['residency', '2'], ['commercial-registration', '7']] as const)('[if-saudi] %s takes ten digits that start with %s', (format, first) => {
    const { changed } = setup({ format }); expect(input().getAttribute('inputmode')).toBe('numeric');
    type(`${first}\u0660\u0662\u0663 456 784`); leave(); expect(changed.mock.calls).toEqual([[`${first}023456784`]]); expect(input().validity.valid).toBe(true); expect(message()).toBeNull();
    for (const wrong of ['3023456784', `${first}02345678`, `${first}0234567840`]) { type(wrong); leave(); expect([wrong, message()?.textContent]).toEqual([wrong, account.invalidMessage]); }
  });

  it('[if-compose] leaves a composed text alone until its composition ends', () => {
    const { changed } = setup({ format: reference });
    input().focus(); input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write('\u0661 '); expect(input().value).toBe('\u0661 '); expect(changed.mock.calls).toEqual([['1']]);
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); expect(input().value).toBe('1'); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[if-commit] reports a wrong form when focus leaves, until the value has the form or is empty', () => {
    setup({}, 'aria-describedby="note account-hint"', '<p class="hw-hint" id="account-hint">يبدأ بالحرفين SA</p><p id="note">ملاحظة</p>');
    type('SA03'); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull(); expect(input().validity.customError).toBe(true);
    leave(); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.textContent).toBe(account.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(input().getAttribute('aria-describedby')).toBe('note account-hint account-error');
    const shown = message(); type('SA0380'); expect(message()).toBe(shown);
    type(iban); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valid).toBe(true); expect(input().getAttribute('aria-describedby')).toBe('note account-hint');
    type(iban.replace('7519', '7591')); expect(message()).toBeNull(); leave(); expect(message()).not.toBeNull(); type(''); expect(message()).toBeNull(); expect(input().validity.valid).toBe(true);
  });

  it('[if-submit] blocks submission of a wrong form and of an empty required field', async () => {
    const { form } = setup({}, 'name="iban" required');
    expect(form.checkValidity()).toBe(false); expect(input().validity.valueMissing).toBe(true); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    type('SA0'); expect(message()!.textContent).toBe(account.invalidMessage); expect(form.checkValidity()).toBe(false); expect(input().validationMessage).toBe(account.invalidMessage);
    type(iban); expect(form.checkValidity()).toBe(true); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull();
    type(''); form.checkValidity(); expect(input().getAttribute('aria-invalid')).toBe('true'); form.reset(); await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valueMissing).toBe(true);
  });

  it('[if-refill] clears a failed submission when a complete value arrives at once, pasted or from the application', async () => {
    const { form, controller } = setup({}, 'name="iban" required');
    form.checkValidity(); expect(input().getAttribute('aria-invalid')).toBe('true'); type(iban); expect(input().hasAttribute('aria-invalid')).toBe(false);
    controller.setValue(''); form.checkValidity(); expect(input().getAttribute('aria-invalid')).toBe('true'); controller.setValue(iban); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(form.checkValidity()).toBe(true);
    for (const change of [() => { input().required = false; }, () => { input().required = true; input().readOnly = true; }]) { controller.setValue(''); input().required = true; form.checkValidity(); expect(input().getAttribute('aria-invalid')).toBe('true'); change(); await settle(); expect(input().hasAttribute('aria-invalid')).toBe(false); }
  });

  it('[if-replace] does not report a wrong form that the application gave after the reader left', () => {
    const { controller, changed } = setup({ value: 'SA03' }); input().focus(); leave(); expect(message()).not.toBeNull();
    controller.setValue('SA04'); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.customError).toBe(true); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-controlled] setValue replaces the text and is not reported', () => {
    const { changed, controller, form } = setup({}, 'name="iban"'); type('SA0'); leave(); expect(message()).not.toBeNull(); changed.mockClear();
    controller.setValue('sa03-8000 0000 6080 1016 7519'); expect(controller.value).toBe(iban); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]); expect(message()).toBeNull(); expect(changed).not.toHaveBeenCalled();
    input().focus(); controller.setValue(''); expect(input().value).toBe(''); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-error] keeps the error of the application in place of its own message', () => {
    setup({}, 'aria-invalid="true" aria-describedby="account-error"', '<p class="hw-error" id="account-error">لا يخص هذا الرقم حسابك.</p>');
    type('SA0'); leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('لا يخص هذا الرقم حسابك.'); expect(message()!.hasAttribute('role')).toBe(false);
    type(iban); expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('[if-reset] a form reset restores the default and reports it once', async () => {
    const { form, changed } = setup({}, `name="iban" value="${grouped}"`); expect(submitted(form)).toEqual([iban]);
    type('SA0'); leave(); expect(message()).not.toBeNull(); changed.mockClear();
    form.reset(); await settle(); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]); expect(changed.mock.calls).toEqual([[iban]]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    form.reset(); await settle(); expect(changed).toHaveBeenCalledTimes(1); expect(input().value).toBe(grouped);
  });

  it('[if-form] follows form, name, readonly and disabled, and submits one value without groups too', async () => {
    document.body.innerHTML = `<form id="apply"></form><div class="hw-field">${caption}<input id="account" class="hw-input" data-hw-identifier-input name="iban" form="apply" readonly value="${iban}"></div>`; const form = document.querySelector('form')!, root = document.querySelector<HTMLElement>('.hw-field')!;
    const controller = createIdentifierField(root, { format: 'iban', invalidMessage: account.invalidMessage }); controllers.push(controller);
    expect(submitted(form)).toEqual([iban]); input().focus(); expect(input().value).toBe(grouped); leave();
    input().name = 'second'; await settle(); expect([...new FormData(form).entries()]).toEqual([['second', iban]]); input().name = 'iban';
    input().disabled = true; await settle(); expect(submitted(form)).toEqual([]); controller.destroy(); input().disabled = false;
    controllers.push(createIdentifierField(root, { format: reference, invalidMessage: account.invalidMessage, value: '1010-101010' })); expect(submitted(form)).toEqual(['1010101010']);
  });

  it('[if-readonly] reports nothing when the reader passes through a read-only field with a wrong form', () => {
    setup({ value: 'SA03800' }, 'readonly'); input().focus(); expect(input().value).toBe('SA03 800');
    leave(); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-text] renders nothing for a missing text, warns once, and still blocks submission', () => {
    for (let time = 0; time < 2; time++) { controllers.splice(0).forEach(controller => controller.destroy()); setup({ invalidMessage: undefined }, '', '', ''); }
    type('SA0'); leave(); expect(warnings().sort()).toEqual(['invalidMessage', 'label'].map(name => `Hawiyah: IdentifierField requires "${name}"`));
    expect(message()).toBeNull(); expect(input().validationMessage).toBe(' '); expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(() => createIdentifierField(document.querySelector<HTMLElement>('.hw-field')!, { invalidMessage: 'x' })).toThrow('an identifier format is required');
  });

  it('[if-cleanup] restores the authored markup and can be created again', async () => {
    const { root, form, changed, controller } = setup({}, 'name="iban" maxlength="34"', '<p class="hw-hint">يبدأ بالحرفين SA</p>');
    const authored = `${caption}<input class="hw-input" id="account" data-hw-identifier-input="" name="iban" maxlength="34"><p class="hw-hint">يبدأ بالحرفين SA</p>`;
    type('SA0'); leave(); expect(root.innerHTML).not.toBe(authored); changed.mockClear(); controller.destroy(); controller.destroy(); await settle();
    const names = (html: string) => { const holder = document.createElement('div'); holder.innerHTML = html; return [...holder.querySelectorAll('*')].map(node => [node.localName, [...node.attributes].map(attribute => `${attribute.name}=${attribute.value}`).sort(), node.children.length ? '' : node.textContent]); };
    expect(names(root.innerHTML)).toEqual(names(authored)); expect(input().value).toBe(''); expect(form.checkValidity()).toBe(true);
    type('1'); form.reset(); await settle(); controller.setValue(iban); expect(changed).not.toHaveBeenCalled(); expect(input().value).toBe(''); leave();
    controllers.push(createIdentifierField(root, { format: 'iban', invalidMessage: account.invalidMessage, value: iban })); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]);
  });

  it('[if-enhance] enhance() reads every option from the markup', () => {
    document.body.innerHTML = `<form dir="rtl"><div class="hw-field" data-hw="identifier-field" data-hw-format="iban" data-hw-value="${iban}" data-hw-invalid-message="${account.invalidMessage}">${caption}<input id="account" data-hw-identifier-input></div>
      <div class="hw-field" data-hw="identifier-field" data-hw-format='${JSON.stringify(reference)}' data-hw-invalid-message="${account.invalidMessage}"><input data-hw-identifier-input aria-label="رقم المرجع" value="\u0661\u0660"></div></form>`;
    const release = enhance(document); const [first, second] = document.querySelectorAll<HTMLInputElement>('[data-hw-identifier-input]');
    expect([first!.value, second!.value, second!.getAttribute('inputmode')]).toEqual([grouped, '10', 'numeric']); expect(second!.validity.customError).toBe(true); expect(warnings()).toEqual([]);
    release(); expect([first!.value, second!.value]).toEqual(['', '\u0661\u0660']); expect(second!.validity.valid).toBe(true);
  });
});
