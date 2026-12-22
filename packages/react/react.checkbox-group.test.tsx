import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { CheckboxGroup, Field } from './src/index.js';
import type { CheckboxGroupProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const options = [
  { value: 'fax', label: 'الفاكس', disabled: true },
  { value: 'mail', label: 'البريد الإلكتروني', description: 'تصل الرسالة فورًا' },
  { value: 'sms', label: 'رسالة نصية' },
  { value: 'app', label: 'التطبيق' },
];
let container: HTMLDivElement; let root: Root | undefined; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
async function render(node: ReactNode) { root ??= createRoot(container); await act(async () => root!.render(node)); }
const group = () => container.querySelector('fieldset')!;
const boxes = () => [...container.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
const box = (value: string) => boxes().find(input => input.value === value)!;
const checked = () => boxes().filter(input => input.checked).map(input => input.value);
const click = async (value: string) => { await act(async () => { box(value).click(); }); };
const form = () => container.querySelector('form')!;
const submitted = () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`);
const submit = async () => { await act(async () => { form().requestSubmit(); }); };
const reset = async () => { await act(async () => { form().reset(); }); };
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const ofGroup = (props: Partial<CheckboxGroupProps> = {}) => <CheckboxGroup label="قنوات التواصل" name="channels" options={options} {...props as object} />;

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; container.remove(); vi.restoreAllMocks(); });

it('[cg-markup] renders the documented fieldset with Arabic text in a right-to-left page', async () => {
  await render(<div dir="rtl">{ofGroup({ id: 'channels', defaultValue: ['sms', 'app'], required: true, requiredMessage: 'اختر قناة واحدة على الأقل', hint: 'قناة واحدة على الأقل', error: 'اختر قناة', className: 'extra' })}</div>);
  expect(markup(group())).toBe('<fieldset aria-describedby="channels-hint channels-error" aria-invalid="true" class="hw-field hw-checkbox-group extra" data-orientation="vertical" id="channels">'
    + '<legend class="hw-label">قنوات التواصل<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + '<label class="hw-choice" for="channels-0"><input class="hw-checkbox" disabled="" id="channels-0" name="channels" type="checkbox" value="fax"></input>الفاكس</label>'
    + '<label class="hw-choice" for="channels-1"><input aria-describedby="channels-1-description" aria-labelledby="channels-1-label" class="hw-checkbox" id="channels-1" name="channels" type="checkbox" value="mail"></input><span id="channels-1-label">البريد الإلكتروني</span><span class="hw-choice-description" id="channels-1-description">تصل الرسالة فورًا</span></label>'
    + '<label class="hw-choice" for="channels-2"><input checked="" class="hw-checkbox" id="channels-2" name="channels" type="checkbox" value="sms"></input>رسالة نصية</label>'
    + '<label class="hw-choice" for="channels-3"><input checked="" class="hw-checkbox" id="channels-3" name="channels" type="checkbox" value="app"></input>التطبيق</label></div>'
    + '<p class="hw-hint" id="channels-hint">قناة واحدة على الأقل</p><p class="hw-error" id="channels-error">اختر قناة</p></fieldset>');
  expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false); expect(warnings()).toEqual([]);
});
it('[cg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning; labelHidden keeps the legend', async () => {
  await render(<><h2 id="heading">Channels</h2><CheckboxGroup aria-label="Channels" options={options} /><CheckboxGroup aria-labelledby="heading" options={options} /><CheckboxGroup label="Channels" labelHidden orientation="horizontal" options={options} /></>);
  const groups = [...container.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend')?.className)).toEqual([undefined, undefined, 'hw-label hw-sr-only']); expect(groups[2]!.dataset.orientation).toBe('horizontal'); expect(warnings()).toEqual([]);
});
it('[cg-missing-label] a missing label renders no legend and warns once', async () => {
  const props = { options } as unknown as CheckboxGroupProps;
  await render(<><CheckboxGroup {...props} /><CheckboxGroup {...props} /></>);
  expect(container.querySelector('legend')).toBeNull(); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "label"']);
});
it('[cg-choose] reports the checked values in option order and submits one entry for each', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ onValueChange })}</form>);
  await click('app'); await click('mail'); await click('fax');
  expect(onValueChange.mock.calls).toEqual([[['app']], [['mail', 'app']]]); expect(submitted()).toEqual(['channels=mail', 'channels=app']); expect(container.querySelector('input[type=hidden]')).toBeNull();
  await click('app'); expect(onValueChange).toHaveBeenLastCalledWith(['mail']); expect(checked()).toEqual(['mail']);
});
it('[cg-disabled-value] a checked option that is disabled stays in the value and is not submitted', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ defaultValue: ['fax'], onValueChange })}</form>); expect(checked()).toEqual(['fax']); expect(submitted()).toEqual([]);
  await click('sms'); expect(onValueChange.mock.calls).toEqual([[['fax', 'sms']]]); expect(submitted()).toEqual(['channels=sms']);
});
it('[cg-keyboard] leaves Space and Tab to the native checkboxes', async () => {
  await render(ofGroup());
  for (const key of [' ', 'Tab', 'ArrowDown']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); box('sms').dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(container.querySelector('[role], [tabindex]')).toBeNull();
});
it('[cg-controlled] shows the value of the application until it changes, and compares lists by content', async () => {
  const onValueChange = vi.fn(); const view = (value: string[]) => <form>{ofGroup({ value, defaultValue: ['mail'], onValueChange })}</form>;
  await render(view(['mail'])); await click('sms');
  expect(onValueChange.mock.calls).toEqual([[['mail', 'sms']]]); expect(checked()).toEqual(['mail']);
  await render(view(['mail', 'sms'])); expect(checked()).toEqual(['mail', 'sms']);
  await render(view(['mail'])); await reset(); expect(onValueChange).toHaveBeenCalledTimes(1);
});
it('[cg-required] an empty required group blocks submission on its first enabled checkbox, which holds the message', async () => {
  const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
  await render(<form onSubmit={onSubmit}>{ofGroup({ required: true, requiredMessage: 'Choose one' })}</form>);
  expect(boxes().map(input => input.validationMessage)).toEqual(['', 'Choose one', '', '']); expect(boxes().some(input => input.required || input.hasAttribute('aria-required'))).toBe(false); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await submit(); expect(onSubmit).not.toHaveBeenCalled(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click('app'); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', '']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await submit(); expect(onSubmit).toHaveBeenCalledTimes(1);
  await click('app'); expect(box('mail').validationMessage).toBe('Choose one'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-required-moves] the message follows the first enabled checkbox, and a disabled group has no rule', async () => {
  const view = (props: Partial<CheckboxGroupProps>) => <form>{ofGroup({ required: true, requiredMessage: 'Choose one', ...props } as Partial<CheckboxGroupProps>)}</form>;
  await render(view({ options: options.map(option => ({ ...option, disabled: option.value !== 'app' })) })); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', 'Choose one']);
  await render(view({ options: options.map(option => ({ ...option, disabled: false })) })); expect(boxes().map(input => input.validationMessage)).toEqual(['Choose one', '', '', '']);
  await render(view({ disabled: true })); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', '']); expect(form().checkValidity()).toBe(true);
  await render(view({ required: false })); expect(form().checkValidity()).toBe(true);
});
it('[cg-required-outer] a fieldset around the group that is enabled later brings the rule back without rendering the group', async () => {
  function Step({ children }: { children: ReactNode }) { const [locked, setLocked] = useState(true); return <form><fieldset disabled={locked}>{children}</fieldset><button type="button" onClick={() => setLocked(false)}>Continue</button></form>; }
  await render(<Step>{ofGroup({ required: true, requiredMessage: 'Choose one' })}</Step>); expect(form().checkValidity()).toBe(true);
  await act(async () => { container.querySelector('button')!.click(); }); expect(form().checkValidity()).toBe(false); expect(box('mail').validationMessage).toBe('Choose one');
});
it('[cg-missing-message] a missing requiredMessage warns once and still blocks submission', async () => {
  await render(<form>{ofGroup({ required: true })}</form>);
  expect(box('mail').validationMessage).toBe(' '); await submit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "requiredMessage" when required is set']);
});
it('[cg-reset] a form reset restores the default, reports it once and lifts the invalid state', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ defaultValue: ['mail'], onValueChange, required: true, requiredMessage: 'Choose one' })}</form>);
  await reset(); expect(onValueChange).not.toHaveBeenCalled();
  await click('mail'); await submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); onValueChange.mockClear();
  await reset(); expect(onValueChange.mock.calls).toEqual([[['mail']]]); expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); expect(onValueChange).toHaveBeenCalledTimes(1);
});
it('[cg-readonly] a read-only group keeps and submits its value and refuses pointer and Space, then edits again', async () => {
  const onValueChange = vi.fn(); const view = (readOnly: boolean) => <form>{ofGroup({ defaultValue: ['mail'], readOnly, onValueChange })}</form>;
  await render(view(true)); await click('mail'); await click('sms');
  expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(onValueChange).not.toHaveBeenCalled(); expect(box('sms').readOnly).toBe(true); expect(box('sms').getAttribute('aria-disabled')).toBe('true');
  const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); box('sms').dispatchEvent(space); expect(space.defaultPrevented).toBe(true);
  await render(view(false)); await click('sms'); expect(onValueChange.mock.calls).toEqual([[['mail', 'sms']]]);
});
it('[cg-form] belongs to the form named by form and has no generated name', async () => {
  await render(<><form id="outer" />{ofGroup({ form: 'outer', defaultValue: ['mail'] })}</>); expect(submitted()).toEqual(['channels=mail']); expect(boxes().every(input => input.form === form())).toBe(true);
  await render(<form><CheckboxGroup label="Channels" options={options} defaultValue={['mail']} /></form>); expect(boxes().some(input => input.hasAttribute('name'))).toBe(false); expect(submitted()).toEqual([]);
});
it('[cg-field] a surrounding Field gives the id, the name, the descriptions and required', async () => {
  const props = { options, requiredMessage: 'Choose one', hint: 'Own hint' } as unknown as CheckboxGroupProps;
  await render(<form><Field controlId="channels" label="Channels" hint="Field hint" required><CheckboxGroup {...props} /></Field></form>);
  expect(group().id).toBe('channels'); expect(group().getAttribute('aria-labelledby')).toBe('channels-label'); expect(group().getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Own hint']); expect(box('mail').validationMessage).toBe('Choose one'); expect(warnings()).toEqual([]);
});
it('[cg-cleanup] an unmounted group no longer follows the form', async () => {
  const onValueChange = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  await render(<StrictMode>{ofGroup({ form: 'kept', onValueChange })}</StrictMode>); await click('sms'); await act(async () => root!.unmount()); root = undefined; onValueChange.mockClear();
  outer.reset(); await Promise.resolve(); await Promise.resolve(); expect(onValueChange).not.toHaveBeenCalled(); outer.remove();
});
it('[cg-ssr] renders on the server and hydrates without a mismatch, with the same ids and a working group', async () => {
  function Application() { const [value, setValue] = useState<string[]>(['mail']); return <form><CheckboxGroup label="Channels" name="channels" hint="Hint" required requiredMessage="Choose one" options={options} value={value} onValueChange={setValue} /><output>{value.join()}</output></form>; }
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined); const recoverable = vi.fn();
  container.innerHTML = renderToString(<StrictMode><Application /></StrictMode>);
  const before = boxes(), ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(checked()).toEqual(['mail']);
  await act(async () => { root = hydrateRoot(container, <StrictMode><Application /></StrictMode>, { onRecoverableError: recoverable }); });
  expect(boxes()).toEqual(before); expect([...container.querySelectorAll('[id]')].map(element => element.id)).toEqual(ids); expect(error).not.toHaveBeenCalled(); expect(recoverable).not.toHaveBeenCalled();
  await click('sms'); expect(container.querySelector('output')!.textContent).toBe('mail,sms');
});
