import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createCheckboxGroup, enhance, type CheckboxGroupController, type CheckboxGroupOptions } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>; let controller: CheckboxGroupController | undefined;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const markup = ({ attributes = '', legend = '<legend class="hw-label">قنوات التواصل</legend>', checked = '' } = {}) => `<fieldset class="hw-field hw-checkbox-group" id="channels" data-hw="checkbox-group" data-orientation="vertical" ${attributes}>${legend}<div class="hw-choice-list">
  <label class="hw-choice" for="channels-0"><input class="hw-checkbox" type="checkbox" id="channels-0" name="channels" value="fax" disabled>الفاكس</label>
  <label class="hw-choice" for="channels-1"><input class="hw-checkbox" type="checkbox" id="channels-1" name="channels" value="mail" ${checked}>البريد الإلكتروني</label>
  <label class="hw-choice" for="channels-2"><input class="hw-checkbox" type="checkbox" id="channels-2" name="channels" value="sms">رسالة نصية</label>
  <label class="hw-choice" for="channels-3"><input class="hw-checkbox" type="checkbox" id="channels-3" name="channels" value="app">التطبيق</label></div></fieldset>`;
const group = () => document.querySelector('fieldset')!;
const form = () => document.querySelector('form')!;
const boxes = () => [...document.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
const box = (value: string) => boxes().find(input => input.value === value)!;
const checked = () => boxes().filter(input => input.checked).map(input => input.value);
const messages = () => boxes().map(input => input.validationMessage);
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
const click = async (value: string) => { box(value).click(); await settle(); };
const reset = async () => { form().reset(); await settle(); };
const submitted = () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`);
function create(html: string, options: CheckboxGroupOptions = {}): CheckboxGroupController { document.body.innerHTML = html; return controller = createCheckboxGroup(group(), options); }

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); vi.restoreAllMocks(); });

it('[cg-markup] leaves the authored markup as it is, with Arabic text in a right-to-left page, and restores it', () => {
  const html = `<div dir="rtl">${markup({ checked: 'checked' })}</div>`; document.body.innerHTML = html; const before = document.body.innerHTML;
  const { value } = create(html); expect(value).toEqual(['mail']); expect(document.body.innerHTML).toBe(before); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl');
  controller!.destroy(); expect(document.body.innerHTML).toBe(before); expect(warnings()).toEqual([]);
});
it('[cg-missing-label] a group without a name gets none and warns once; data-hw-label names it', () => {
  create(markup({ legend: '' })).destroy(); create(markup({ legend: '' })).destroy(); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "label"']);
  create(markup({ legend: '', attributes: 'data-hw-label="Channels"' })); expect(group().getAttribute('aria-label')).toBe('Channels');
});
it('[cg-name-attribute] an authored aria-label or aria-labelledby names the group without a warning', () => {
  create(markup({ legend: '', attributes: 'aria-label="Channels" data-hw-label="Other"' })); expect(group().getAttribute('aria-label')).toBe('Channels'); controller!.destroy();
  create(`<h2 id="heading">Channels</h2>${markup({ legend: '', attributes: 'aria-labelledby="heading"' })}`); expect(group().hasAttribute('aria-label')).toBe(false); expect(warnings()).toEqual([]);
});
it('[cg-choose] reports the checked values in option order and submits one entry for each', async () => {
  const onValueChange = vi.fn(), changed = vi.fn(); create(`<form>${markup()}</form>`, { onValueChange }); group().addEventListener('hw:change', event => changed((event as CustomEvent).detail));
  await click('app'); await click('mail'); await click('fax');
  expect(onValueChange.mock.calls).toEqual([[['app']], [['mail', 'app']]]); expect(changed.mock.calls).toEqual([[{ value: ['app'] }], [{ value: ['mail', 'app'] }]]); expect(submitted()).toEqual(['channels=mail', 'channels=app']); expect(document.querySelector('input[type=hidden]')).toBeNull();
  await click('app'); expect(controller!.value).toEqual(['mail']); controller!.value.push('changed'); expect(controller!.value).toEqual(['mail']);
});
it('[cg-disabled-value] a checked option that is disabled stays in the value and is not submitted', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup()}</form>`, { value: ['fax'], onValueChange }); expect(checked()).toEqual(['fax']); expect(submitted()).toEqual([]);
  await click('sms'); expect(onValueChange.mock.calls).toEqual([[['fax', 'sms']]]);
});
it('[cg-keyboard] leaves Space and Tab to the native checkboxes', () => {
  create(markup());
  for (const key of [' ', 'Tab', 'ArrowDown']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); box('sms').dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
});
it('[cg-controlled] value and setValue() replace the choices and ignore unknown values without a notification, and the next choice is compared with them', async () => {
  const onValueChange = vi.fn(), changed = vi.fn(); create(markup(), { value: ['sms', 'mail', 'unknown'], onValueChange }); group().addEventListener('hw:change', changed); expect(controller!.value).toEqual(['mail', 'sms']);
  controller!.setValue(['app', 'unknown']); expect(controller!.value).toEqual(['app']); expect(checked()).toEqual(['app']); controller!.setValue([]); expect(controller!.value).toEqual([]);
  controller!.setValue(['sms']); expect(onValueChange).not.toHaveBeenCalled(); expect(changed).not.toHaveBeenCalled();
  await click('app'); expect(onValueChange.mock.calls).toEqual([[['sms', 'app']]]); expect(changed).toHaveBeenCalledTimes(1);
});
it('[cg-required-value] setValue() ends the rule of a required group and its failed submission, and brings the rule back', () => {
  create(`<form>${markup({ attributes: 'data-hw-required="true" data-hw-required-message="Choose one"' })}</form>`); form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  controller!.setValue(['sms']); expect(form().checkValidity()).toBe(true); expect(group().hasAttribute('aria-invalid')).toBe(false);
  controller!.setValue([]); expect(box('mail').validationMessage).toBe('Choose one'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-form] follows the form that the checkboxes name by form, and adds no name', async () => {
  const onValueChange = vi.fn(); create(`<form id="outer"></form>${markup({ checked: 'checked' }).replaceAll('<input', '<input form="outer"')}`, { onValueChange }); expect(submitted()).toEqual(['channels=mail']);
  await click('sms'); onValueChange.mockClear(); await reset(); expect(onValueChange.mock.calls).toEqual([[['mail']]]); controller!.destroy();
  create(`<form>${markup({ checked: 'checked' }).replaceAll('name="channels"', '')}</form>`); expect(boxes().some(input => input.hasAttribute('name'))).toBe(false); expect(submitted()).toEqual([]);
});
it('[cg-required] an empty required group blocks submission on its first enabled checkbox, which holds the message', async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault()); create(`<form>${markup({ attributes: 'data-hw-required="true" data-hw-required-message="Choose one"' })}</form>`); form().addEventListener('submit', onSubmit);
  expect(messages()).toEqual(['', 'Choose one', '', '']); expect(boxes().some(input => input.required || input.hasAttribute('aria-required'))).toBe(false); expect(group().hasAttribute('aria-invalid')).toBe(false);
  form().requestSubmit(); expect(onSubmit).not.toHaveBeenCalled(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click('app'); expect(messages()).toEqual(['', '', '', '']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  form().requestSubmit(); expect(onSubmit).toHaveBeenCalledTimes(1);
  await click('app'); expect(box('mail').validationMessage).toBe('Choose one'); expect(group().hasAttribute('aria-invalid')).toBe(false);
  controller!.destroy(); expect(form().checkValidity()).toBe(true);
});
it('[cg-required-moves] the message follows the first enabled checkbox, and a disabled group has no rule', async () => {
  create(`<form>${markup()}</form>`, { required: true, requiredMessage: 'Choose one' });
  box('fax').disabled = false; box('mail').disabled = true; await settle(); expect(messages()).toEqual(['Choose one', '', '', '']);
  group().disabled = true; await settle(); expect(form().checkValidity()).toBe(true);
  group().disabled = false; await settle(); expect(form().checkValidity()).toBe(false);
});
it('[cg-required-outer] a fieldset around the group that is enabled later brings the rule back', () => {
  document.body.innerHTML = `<form><fieldset id="step" disabled>${markup()}</fieldset></form>`; const step = document.querySelector<HTMLFieldSetElement>('#step')!;
  controller = createCheckboxGroup(document.getElementById('channels')!, { required: true, requiredMessage: 'Choose one' }); expect(form().checkValidity()).toBe(true);
  step.disabled = false; expect(form().checkValidity()).toBe(false); expect(box('mail').validationMessage).toBe('Choose one');
});
it('[cg-missing-message] a missing requiredMessage warns once and still blocks submission', () => {
  create(`<form>${markup()}</form>`, { required: true }); expect(box('mail').validationMessage).toBe(' '); form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "requiredMessage" when required is set']);
});
it('[cg-reset] a form reset restores the default, reports it once and lifts the invalid state', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ checked: 'checked' })}</form>`, { onValueChange, required: true, requiredMessage: 'Choose one' });
  await reset(); expect(onValueChange).not.toHaveBeenCalled();
  await click('mail'); form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true'); onValueChange.mockClear();
  await reset(); expect(onValueChange.mock.calls).toEqual([[['mail']]]); expect(checked()).toEqual(['mail']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); expect(onValueChange).toHaveBeenCalledTimes(1);
});
it('[cg-invalid-nested] a required text field inside the group says for itself that it is empty, and the group follows its own choices', async () => {
  const html = `<form>${markup({ attributes: 'data-hw-required="true" data-hw-required-message="اختر قناة واحدة على الأقل"' }).replace('</fieldset>', '<input class="hw-input" aria-label="قناة أخرى" required></fieldset>')}</form>`;
  const invalid = () => [group(), document.querySelector('.hw-input')!].map(element => element.getAttribute('aria-invalid'));
  create(html); form().requestSubmit(); expect(invalid()[0]).toBe('true'); await click('mail'); expect(invalid()[0]).toBeNull(); form().requestSubmit(); expect(invalid()[0]).toBeNull();
  controller!.destroy(); document.body.innerHTML = html; const release = enhance(); box('mail').click(); await settle(); form().requestSubmit(); expect(invalid()).toEqual([null, 'true']); release();
});

it('[cg-invalid-application] an aria-invalid that the application sets later stays through a change and a reset, until the application removes it', async () => {
  create(`<form>${markup()}</form>`, { required: true, requiredMessage: 'Choose one' }); group().setAttribute('aria-invalid', 'true');
  await click('mail'); expect(group().getAttribute('aria-invalid')).toBe('true'); await reset(); expect(group().getAttribute('aria-invalid')).toBe('true');
  group().removeAttribute('aria-invalid'); await click('sms'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-readonly] a read-only group keeps and submits its value and refuses pointer and Space, then edits again', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ checked: 'checked', attributes: 'data-hw-readonly="true"' })}</form>`, { onValueChange }); await click('mail'); await click('sms');
  expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(onValueChange).not.toHaveBeenCalled(); expect(box('sms').getAttribute('aria-disabled')).toBe('true');
  const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); box('sms').dispatchEvent(space); expect(space.defaultPrevented).toBe(true);
  group().dataset.hwReadonly = 'false'; await settle(); await click('sms'); expect(onValueChange.mock.calls).toEqual([[['mail', 'sms']]]);
});
it('[cg-cleanup] destroy() restores the choices and custom validity, stops following the form, and the group can be created again', async () => {
  const onValueChange = vi.fn(); document.body.innerHTML = `<form>${markup({ checked: 'checked' })}</form>`; box('sms').setCustomValidity('Own rule');
  controller = createCheckboxGroup(group(), { onValueChange, required: true, requiredMessage: 'Choose one' }); await click('app'); controller.destroy(); onValueChange.mockClear();
  expect(checked()).toEqual(['mail']); expect(box('sms').validationMessage).toBe('Own rule'); await click('app'); await reset(); expect(onValueChange).not.toHaveBeenCalled();
  controller = createCheckboxGroup(group(), { onValueChange }); await click('app'); expect(onValueChange.mock.calls).toEqual([[['mail', 'app']]]);
});
it('[cg-enhance] enhance() binds data-hw="checkbox-group"', () => {
  document.body.innerHTML = markup({ attributes: 'data-hw-required="true" data-hw-required-message="Choose one"' }); const release = enhance(document.body); expect(box('mail').validationMessage).toBe('Choose one'); release(); expect(box('mail').validationMessage).toBe('');
});
