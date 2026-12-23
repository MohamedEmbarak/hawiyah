import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { account, accountMarkup, fieldMarkup } from '../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../core/test/fixtures/press.js';
import { Field, IdentifierField, type IdentifierFieldProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(async () => { for (const root of roots.splice(0)) await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]).split('. ')[0]);

async function mount(node: ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); roots.push(root);
  await act(async () => root.render(node));
  return { host, form: host.querySelector('form')!, render: (next: ReactNode) => act(async () => root.render(next)) };
}
/** The example number of the ISO 13616 registry, and a made-up reference of digits. */
const iban = 'SA0380000000608010167519', grouped = 'SA03 8000 0000 6080 1016 7519';
const reference = { length: 10, prefix: ['1', '2'], characters: 'digits' } as const;
const input = () => document.querySelector<HTMLInputElement>('.hw-identifier-field')!;
const write = (text: string, caret = text.length) => { const element = input(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, text); if (document.activeElement === element) element.setSelectionRange(caret, caret); element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (text: string, caret?: number) => act(async () => { input().focus(); write(text, caret); });
const leave = () => act(async () => { input().blur(); });
const submitted = (form: HTMLFormElement) => new FormData(form).getAll('iban');
const message = () => document.querySelector('.hw-error');

describe('IdentifierField', () => {
  it('[if-markup] renders the documented markup', async () => {
    const { host, render } = await mount(<IdentifierField {...account} format="iban" id="account" name="iban" required />);
    expect(fieldMarkup(host.firstElementChild!)).toBe(accountMarkup); expect(input().labels![0]!.textContent).toBe('رقم الآيبان *'); expect(warnings()).toEqual([]);
    await render(<IdentifierField {...account} format={reference} name="reference" placeholder="1XXXXXXXXX" autoComplete="off" data-test="kept" className="wide" />);
    const field = input(); expect([field.name, field.inputMode, field.getAttribute('autocapitalize'), field.placeholder, field.getAttribute('autocomplete'), field.dataset.test, field.className]).toEqual(['reference', 'numeric', 'off', '1XXXXXXXXX', 'off', 'kept', 'hw-input hw-identifier-field wide']);
    expect(host.querySelector('[type=hidden]')).toBeNull(); expect(field.hasAttribute('maxlength')).toBe(false);
  });

  it('[if-name] takes its name from aria-label or from a surrounding Field', async () => {
    const { render } = await mount(<IdentifierField format="iban" invalidMessage={account.invalidMessage} aria-label="رقم الحساب" />);
    expect(input().getAttribute('aria-label')).toBe('رقم الحساب'); expect(document.querySelector('label')).toBeNull();
    await render(<Field label="حساب الراتب" hint="كما في خطاب البنك"><IdentifierField format="iban" invalidMessage={account.invalidMessage} /></Field>);
    expect(input().labels![0]!.textContent).toBe('حساب الراتب'); expect(document.getElementById(input().getAttribute('aria-describedby')!)!.textContent).toBe('كما في خطاب البنك'); expect(warnings()).toEqual([]);
  });

  it('[if-paste] accepts separators, direction marks and Arabic digits, and reports the canonical value', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><IdentifierField {...account} format="iban" name="iban" onValueChange={changed} /></form>);
    await type('\u200fsa\u0660\u0663 8000-0000\u00a06080\u20131016 7519\u200f');
    expect(input().value).toBe(iban); expect(changed.mock.calls).toEqual([[iban]]); expect(submitted(form)).toEqual([iban]); expect(input().validity.valid).toBe(true);
  });

  it('[if-groups] shows groups while idle and the plain value while editing, with the caret on the same character', async () => {
    const changed = vi.fn(); await mount(<IdentifierField {...account} format="iban" defaultValue={iban} onValueChange={changed} />); expect(input().value).toBe(grouped);
    await act(async () => { input().setSelectionRange(7, 7); input().focus(); }); expect(input().value).toBe(iban); expect(input().selectionStart).toBe(6);
    await type(`${iban.slice(0, 6)} 9${iban.slice(6)}`, 8); expect([input().value, input().selectionStart]).toEqual([`${iban.slice(0, 6)}9${iban.slice(6)}`, 7]);
    await type(iban); await leave(); expect(input().value).toBe(grouped); expect(changed).toHaveBeenLastCalledWith(iban);
    await act(async () => write(iban)); expect(input().value).toBe(grouped);
  });

  it('[if-select] keeps the characters that a script selects with the focus', async () => {
    await mount(<IdentifierField {...account} format="iban" defaultValue={iban} />);
    await act(async () => { input().focus(); input().setSelectionRange(5, 9); }); expect([input().value, input().selectionStart, input().selectionEnd]).toEqual([iban, 4, 8]);
  });

  it('[if-press] changes its text and shows its message only when a press is over', async () => {
    const { host } = await mount(<><IdentifierField {...account} format="iban" defaultValue={iban} /><button>التالي</button></>); const next = host.querySelector('button')!;
    await act(async () => press(input())); expect(input().value).toBe(grouped); input().setSelectionRange(12, 12); await act(() => release(input())); expect([input().value, input().selectionStart]).toEqual([iban, 10]);
    await type('SA03'); await act(async () => press(next)); expect(message()).toBeNull(); await act(() => release(next)); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it('[if-window] reports nothing and keeps the plain text when another window takes the focus', async () => {
    await mount(<IdentifierField {...account} format="iban" />); await type('SA038'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    await act(async () => { leaveWindow(input()); }); expect([input().value, message()]).toEqual(['SA038', null]); focused.mockRestore(); await leave(); expect(message()).not.toBeNull();
  });

  it('[if-excess] keeps characters that do not belong, and those too many', async () => {
    await mount(<IdentifierField {...account} format={reference} />); await type('10a01010101'); expect(input().value).toBe('10a01010101'); expect(input().validationMessage).toBe(account.invalidMessage); expect(message()).toBeNull();
    await type('10101010101'); expect(input().value).toBe('10101010101'); await leave(); expect(message()!.textContent).toBe(account.invalidMessage);
  });

  it.each([['national-id', '1'], ['residency', '2'], ['commercial-registration', '7']] as const)('[if-saudi] %s takes ten digits that start with %s', async (format, first) => {
    const changed = vi.fn(); await mount(<IdentifierField {...account} format={format} onValueChange={changed} />); expect(input().inputMode).toBe('numeric');
    await type(`${first}\u0660\u0662\u0663 456 784`); await leave(); expect(changed.mock.calls).toEqual([[`${first}023456784`]]); expect(input().validity.valid).toBe(true); expect(message()).toBeNull();
    for (const wrong of ['3023456784', `${first}02345678`, `${first}0234567840`]) { await type(wrong); await leave(); expect([wrong, message()?.textContent]).toEqual([wrong, account.invalidMessage]); }
  });

  it('[if-compose] leaves a composed text alone until its composition ends', async () => {
    const changed = vi.fn(); await mount(<IdentifierField {...account} format={reference} onValueChange={changed} />);
    await act(async () => { input().focus(); input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write('\u0661 '); }); expect(input().value).toBe('\u0661 '); expect(changed.mock.calls).toEqual([['1']]);
    await act(async () => { input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); }); expect(input().value).toBe('1'); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[if-commit] reports a wrong form when focus leaves, until the value has the form or is empty', async () => {
    await mount(<><IdentifierField {...account} id="account" format="iban" aria-describedby="note" /><p id="note">ملاحظة</p></>);
    await type('SA03'); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull(); expect(input().validity.customError).toBe(true);
    await leave(); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.textContent).toBe(account.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert'); expect(input().getAttribute('aria-describedby')).toBe('note account-hint account-error');
    const shown = message(); await type('SA0380'); expect(message()).toBe(shown);
    await type(iban); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valid).toBe(true);
    await type(iban.replace('7519', '7591')); expect(message()).toBeNull(); await leave(); expect(message()).not.toBeNull(); await type(''); expect(message()).toBeNull(); expect(input().validity.valid).toBe(true);
  });

  it('[if-submit] blocks submission of a wrong form and of an empty required field', async () => {
    const { form } = await mount(<form><IdentifierField {...account} format="iban" name="iban" required /></form>); const check = async () => { let valid = true; await act(async () => { valid = form.checkValidity(); }); return valid; };
    expect(await check()).toBe(false); expect(input().validity.valueMissing).toBe(true); expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
    await type('SA0'); expect(message()!.textContent).toBe(account.invalidMessage); expect(await check()).toBe(false); expect(input().validationMessage).toBe(account.invalidMessage);
    await type(iban); expect(await check()).toBe(true); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(message()).toBeNull();
    await type(''); await check(); expect(input().getAttribute('aria-invalid')).toBe('true'); await act(async () => { form.reset(); }); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.valueMissing).toBe(true);
  });

  it('[if-refill] clears a failed submission when a complete value arrives at once, pasted or from the application', async () => {
    const { form, render } = await mount(<form><IdentifierField {...account} format="iban" name="iban" required /></form>); const check = () => act(async () => { form.checkValidity(); });
    await check(); expect(input().getAttribute('aria-invalid')).toBe('true'); await type(iban); expect(input().hasAttribute('aria-invalid')).toBe(false);
    await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" required value="" /></form>); await check(); expect(input().getAttribute('aria-invalid')).toBe('true');
    await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" required value={iban} /></form>); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(form.checkValidity()).toBe(true);
    await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" required value="" /></form>); await check(); await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" value="" /></form>); expect(input().hasAttribute('aria-invalid')).toBe(false);
    await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" required value="" /></form>); await check(); await render(<form><IdentifierField key="held" {...account} format="iban" name="iban" required readOnly value="" /></form>); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-replace] does not report a wrong form that the application gave after the reader left', async () => {
    const changed = vi.fn(); const { render } = await mount(<IdentifierField {...account} format="iban" value="SA03" onValueChange={changed} />);
    await act(async () => input().focus()); await leave(); expect(message()).not.toBeNull();
    await render(<IdentifierField {...account} format="iban" value="SA04" onValueChange={changed} />); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false); expect(input().validity.customError).toBe(true); expect(changed).not.toHaveBeenCalled();
    await type('SA05'); await act(async () => input().focus()); await leave(); expect(message()).not.toBeNull(); await render(<IdentifierField {...account} format="iban" value="SA06" onValueChange={changed} />); expect(message()).toBeNull();
  });

  it('[if-controlled] shows the bound value until the application changes it', async () => {
    const changed = vi.fn(); const { render } = await mount(<IdentifierField {...account} format="iban" value="SA03" onValueChange={changed} />);
    await type('SA038'); expect(changed.mock.calls).toEqual([['SA038']]); expect(input().value).toBe('SA03');
    await render(<IdentifierField {...account} format="iban" value={iban} onValueChange={changed} />); expect(input().value).toBe(iban); await leave(); expect(input().value).toBe(grouped); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[if-inline-format] keeps the draft, the caret and the message when the format object is written inline', async () => {
    let renders = 0;
    const Inline = () => { const [current, setCurrent] = useState(''); renders++; return <><IdentifierField {...account} format={{ length: { min: 4, max: 8 }, characters: 'digits', groups: [4, 4] }} name="iban" value={current} onValueChange={setCurrent} /><button type="button" onClick={() => setCurrent(text => text)}>x</button></>; };
    const { render } = await mount(<Inline />); await type('123 5', 2); expect([input().value, input().selectionStart]).toEqual(['1235', 2]); const element = input();
    await render(<Inline />); await render(<Inline />); expect([input().value, input().selectionStart]).toEqual(['1235', 2]); expect(input()).toBe(element); expect(renders).toBeLessThan(8);
    await type('123'); await leave(); const shown = message(); expect(shown).not.toBeNull(); await render(<Inline />); expect(message()).toBe(shown);
  });

  it('[if-error] shows the error of the application before its own message', async () => {
    const { render } = await mount(<IdentifierField {...account} id="account" format="iban" error="لا يخص هذا الرقم حسابك." />);
    expect(input().getAttribute('aria-invalid')).toBe('true'); expect(message()!.hasAttribute('role')).toBe(false); const element = input();
    await type('SA0'); await leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('لا يخص هذا الرقم حسابك.');
    await render(<IdentifierField {...account} id="account" format="iban" />); expect(message()!.textContent).toBe(account.invalidMessage); expect(input()).toBe(element);
  });

  it('[if-reset] a form reset restores the default and reports it once', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><IdentifierField {...account} format="iban" name="iban" defaultValue={grouped} onValueChange={changed} /></form>); expect(submitted(form)).toEqual([iban]);
    await type('SA0'); await leave(); expect(message()).not.toBeNull(); changed.mockClear();
    await act(async () => { form.reset(); }); expect(input().value).toBe(grouped); expect(submitted(form)).toEqual([iban]); expect(changed.mock.calls).toEqual([[iban]]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    await act(async () => { form.reset(); }); expect(changed).toHaveBeenCalledTimes(1); expect(input().value).toBe(grouped);
  });

  it('[if-reset] reports nothing when the bound value differs from the default in its separators only', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><IdentifierField {...account} format="iban" value={grouped} defaultValue={iban} onValueChange={changed} /></form>);
    await act(async () => { form.reset(); }); expect(changed).not.toHaveBeenCalled(); expect(input().value).toBe(grouped);
  });

  it('[if-form] follows form, readOnly and disabled, and submits one value without groups too', async () => {
    const { render } = await mount(<><form id="apply" /><IdentifierField {...account} format="iban" name="iban" form="apply" readOnly defaultValue={iban} /></>); const form = document.querySelector('form')!;
    expect(submitted(form)).toEqual([iban]); await act(async () => input().focus()); expect(input().value).toBe(grouped); expect(input().readOnly).toBe(true); await leave();
    await render(<><form id="apply" /><IdentifierField {...account} format="iban" name="iban" form="apply" disabled defaultValue={iban} /></>); expect(submitted(form)).toEqual([]);
    await render(<><form id="apply" /><IdentifierField key="plain" {...account} format={reference} name="iban" form="apply" defaultValue="1010-101010" /></>); expect(submitted(form)).toEqual(['1010101010']);
  });

  it('[if-readonly] reports nothing when the reader passes through a read-only field with a wrong form', async () => {
    await mount(<IdentifierField {...account} format="iban" readOnly defaultValue="SA03800" />); await act(async () => input().focus()); expect(input().value).toBe('SA03 800');
    await leave(); expect(message()).toBeNull(); expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('[if-text] renders nothing for a missing text, warns once, and still blocks submission', async () => {
    const Missing = IdentifierField as unknown as (props: Partial<IdentifierFieldProps>) => ReactNode;
    await mount(<><Missing format="iban" /><Missing format="iban" /></>); await type('SA0'); await leave();
    expect(warnings().sort()).toEqual(['invalidMessage', 'label'].map(name => `Hawiyah: IdentifierField requires "${name}"`)); expect(document.querySelector('label')).toBeNull();
    expect(message()).toBeNull(); expect(input().validationMessage).toBe(' '); expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('[if-empty-label] renders no label for an empty label beside another name', async () => {
    const { host } = await mount(<IdentifierField format="iban" invalidMessage={account.invalidMessage} label="" aria-label="رقم الحساب" />); expect(host.querySelector('label')).toBeNull(); expect(warnings()).toEqual([]);
  });

  it('[if-cleanup] stops following the form after it is removed, and gives its ref the input', async () => {
    const changed = vi.fn(); const ref = { current: null as HTMLInputElement | null }; const { form, render } = await mount(<form><IdentifierField {...account} ref={ref} format="iban" onValueChange={changed} /></form>); expect(ref.current).toBe(input()); await type('SA'); changed.mockClear();
    await render(<form />); expect(ref.current).toBeNull(); await act(async () => { form.reset(); }); expect(changed).not.toHaveBeenCalled();
  });

  it('[if-ssr] renders on the server and hydrates without a mismatch', async () => {
    const node = <div dir="rtl"><IdentifierField {...account} format="iban" name="iban" required defaultValue={iban} /></div>;
    const html = renderToString(node); expect(html).toContain(`value="${grouped}"`); expect(html).toContain(`value="${iban}"`);
    const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const server = [...host.querySelectorAll('*')]; const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => { roots.push(hydrateRoot(host, node)); });
    expect(error).not.toHaveBeenCalled(); expect([...host.querySelectorAll('*')].every((element, index) => element === server[index])).toBe(true); error.mockRestore();
    await act(async () => input().focus()); expect(input().value).toBe(iban);
  });
});
