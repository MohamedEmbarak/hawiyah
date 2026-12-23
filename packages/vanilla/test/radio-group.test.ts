import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createRadioGroup, enhance, type RadioGroupController, type RadioGroupOptions } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>; let controller: RadioGroupController | undefined;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const markup = ({ attributes = '', legend = '<legend class="hw-label">طريقة الاستلام</legend>', name = 'name="delivery"', input = '', checked = '', end = '' } = {}) => `<fieldset class="hw-field hw-radio-group" id="delivery" data-hw="radio-group" data-orientation="vertical" ${attributes}>${legend}<div class="hw-choice-list">
  <label class="hw-choice" for="delivery-0"><input class="hw-radio" type="radio" id="delivery-0" ${name} value="post" aria-labelledby="delivery-0-label" aria-describedby="delivery-0-description" ${input}><span id="delivery-0-label">بالبريد</span><span class="hw-choice-description" id="delivery-0-description">يصل خلال خمسة أيام عمل</span></label>
  <label class="hw-choice" for="delivery-1"><input class="hw-radio" type="radio" id="delivery-1" ${name} value="branch" ${input} ${checked}>من الفرع</label>
  <label class="hw-choice" for="delivery-2"><input class="hw-radio" type="radio" id="delivery-2" ${name} value="courier" ${input} disabled>مع مندوب</label></div>${end}</fieldset>`;
const group = () => document.querySelector('fieldset')!;
const form = () => document.querySelector('form')!;
const radios = () => [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')];
const checked = () => radios().filter(radio => radio.checked).map(radio => radio.value);
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
const click = async (index: number) => { radios()[index]!.click(); await settle(); };
const reset = async () => { form().reset(); await settle(); };
const submitted = () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`);
function create(html: string, options: RadioGroupOptions = {}): RadioGroupController { document.body.innerHTML = html; return controller = createRadioGroup(group(), options); }

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); vi.restoreAllMocks(); });

it('[rg-markup] leaves the authored markup as it is, with Arabic text in a right-to-left page, and restores it', () => {
  const html = `<div dir="rtl">${markup({ checked: 'checked', attributes: 'aria-describedby="delivery-hint"', end: '<p class="hw-hint" id="delivery-hint">اختر طريقة واحدة</p>' })}</div>`;
  const before = (() => { document.body.innerHTML = html; return document.body.innerHTML; })();
  const { value } = create(html); expect(value).toBe('branch'); expect(document.body.innerHTML).toBe(before); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl');
  controller!.destroy(); expect(document.body.innerHTML).toBe(before); expect(warnings()).toEqual([]);
});
it('[rg-name-attribute] an authored aria-label or aria-labelledby names the group; data-hw-label or label writes one', () => {
  create(markup({ legend: '', attributes: 'aria-label="Delivery" data-hw-label="Other"' })); expect(group().getAttribute('aria-label')).toBe('Delivery'); controller!.destroy();
  create(`<h2 id="heading">Delivery</h2>${markup({ legend: '', attributes: 'aria-labelledby="heading"' })}`); expect(group().hasAttribute('aria-label')).toBe(false); controller!.destroy();
  create(markup({ legend: '', attributes: 'data-hw-label="Delivery"' })); expect(group().getAttribute('aria-label')).toBe('Delivery'); controller!.destroy(); expect(group().hasAttribute('aria-label')).toBe(false);
  create(markup({ legend: '' }), { label: 'From the option' }); expect(group().getAttribute('aria-label')).toBe('From the option'); expect(warnings()).toEqual([]);
});
it('[rg-missing-label] a group without a name gets none and warns once', () => {
  create(markup({ legend: '' })).destroy(); create(markup({ legend: '<legend class="hw-label"> </legend>' })); expect(group().hasAttribute('aria-label')).toBe(false);
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: RadioGroup requires "label"']);
});
it('[rg-choose] a click chooses one option and reports it once', async () => {
  const onValueChange = vi.fn(), changed = vi.fn(); create(`<form>${markup()}</form>`, { onValueChange }); group().addEventListener('hw:change', event => changed((event as CustomEvent).detail));
  expect(controller!.value).toBe(''); expect(submitted()).toEqual([]);
  await click(0); await click(1); expect(checked()).toEqual(['branch']); expect(controller!.value).toBe('branch'); expect(submitted()).toEqual(['delivery=branch']);
  await click(1); await click(2);
  expect(onValueChange.mock.calls).toEqual([['post'], ['branch']]); expect(changed.mock.calls).toEqual([[{ value: 'post' }], [{ value: 'branch' }]]);
});
it('[rg-keyboard] leaves the arrow keys and Space to the native radios, which share a generated name', async () => {
  create(markup({ name: '' })); expect(new Set(radios().map(radio => radio.name)).size).toBe(1); expect(radios()[0]!.name).toBeTruthy();
  for (const key of ['ArrowDown', 'ArrowLeft', ' ']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  await click(0); await click(1); expect(checked()).toEqual(['branch']); controller!.destroy(); expect(radios().some(radio => radio.hasAttribute('name'))).toBe(false);
});
it('[rg-controlled] value and setValue() replace the choice without a notification, and the next choice is compared with it', async () => {
  const onValueChange = vi.fn(), changed = vi.fn(); create(markup({ checked: 'checked' }), { value: 'post', onValueChange }); group().addEventListener('hw:change', changed); expect(checked()).toEqual(['post']);
  controller!.setValue('branch'); expect(controller!.value).toBe('branch'); expect(checked()).toEqual(['branch']); controller!.setValue('unknown'); expect(controller!.value).toBe(''); expect(checked()).toEqual([]);
  controller!.setValue('post'); expect(onValueChange).not.toHaveBeenCalled(); expect(changed).not.toHaveBeenCalled();
  await click(1); expect(onValueChange.mock.calls).toEqual([['branch']]); expect(changed).toHaveBeenCalledTimes(1);
  controller!.destroy(); expect(checked()).toEqual(['branch']); controller!.setValue('post'); expect(checked()).toEqual(['branch']);
});
it('[rg-form] follows the form that the radios name by form, and submits nothing while the fieldset is disabled', async () => {
  const onValueChange = vi.fn(); create(`<form id="outer"></form>${markup({ input: 'form="outer"', checked: 'checked' })}`, { onValueChange }); expect(submitted()).toEqual(['delivery=branch']);
  await click(0); onValueChange.mockClear(); await reset(); expect(onValueChange.mock.calls).toEqual([['branch']]); expect(submitted()).toEqual(['delivery=branch']);
  group().disabled = true; expect(submitted()).toEqual([]);
});
it('[rg-reset] a form reset restores the default and reports it once', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ checked: 'checked' })}</form>`, { onValueChange });
  await reset(); expect(onValueChange).not.toHaveBeenCalled(); expect(checked()).toEqual(['branch']);
  await click(0); onValueChange.mockClear(); await reset(); expect(onValueChange.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['branch']);
  await reset(); expect(onValueChange).toHaveBeenCalledTimes(1);
});
it('[rg-reset-controlled] after a reset the group shows the value given by the application', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ checked: 'checked' })}</form>`, { value: 'post', onValueChange });
  await reset(); expect(checked()).toEqual(['post']); expect(onValueChange).not.toHaveBeenCalled();
  await click(1); onValueChange.mockClear(); await reset(); expect(onValueChange.mock.calls).toEqual([['post']]); expect(submitted()).toEqual(['delivery=post']);
});
it('[rg-invalid] a failed submission marks the fieldset until the value is valid or the form resets', async () => {
  create(`<form>${markup({ input: 'required' })}</form>`); expect(group().hasAttribute('aria-invalid')).toBe(false);
  form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click(1); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await reset(); expect(group().hasAttribute('aria-invalid')).toBe(false);
  form().requestSubmit(); controller!.setValue('post'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-disabled] a group that is disabled after a failed submission is no longer invalid', async () => {
  create(`<form>${markup({ input: 'required' })}</form>`); form().requestSubmit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  group().disabled = true; await settle(); expect(group().hasAttribute('aria-invalid')).toBe(false); group().disabled = false; await settle(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-describe] keeps the authored descriptions and an authored aria-invalid', async () => {
  create(`<form>${markup({ input: 'required', attributes: 'aria-describedby="note delivery-error" aria-invalid="true"', end: '<p class="hw-error" id="delivery-error">Error</p>' })}</form>`);
  await click(1); expect(group().getAttribute('aria-describedby')).toBe('note delivery-error'); expect(group().getAttribute('aria-invalid')).toBe('true');
});
it('[rg-invalid-nested] a required text field inside the group says for itself that it is empty, and the group follows its own choice', async () => {
  const html = `<form>${markup({ input: 'required', end: '<input class="hw-input" aria-label="طريقة أخرى" required>' })}</form>`;
  const invalid = () => [group(), document.querySelector('.hw-input')!].map(element => element.getAttribute('aria-invalid'));
  create(html); form().requestSubmit(); expect(invalid()[0]).toBe('true'); await click(0); expect(invalid()[0]).toBeNull(); form().requestSubmit(); expect(invalid()[0]).toBeNull();
  controller!.destroy(); document.body.innerHTML = html; const release = enhance(); radios()[0]!.click(); form().requestSubmit(); expect(invalid()).toEqual([null, 'true']);
  const text = document.querySelector<HTMLInputElement>('.hw-input')!; text.value = 'بالبريد السريع'; text.dispatchEvent(new Event('input', { bubbles: true })); expect(invalid()).toEqual([null, null]); release();
});

it('[rg-invalid-application] an aria-invalid that the application sets later stays through a change and a reset, until the application removes it', async () => {
  create(`<form>${markup()}</form>`); group().setAttribute('aria-invalid', 'true');
  await click(0); expect(group().getAttribute('aria-invalid')).toBe('true'); await reset(); expect(group().getAttribute('aria-invalid')).toBe('true');
  group().removeAttribute('aria-invalid'); await click(1); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-readonly] a read-only group keeps its value in the form and refuses pointer and keyboard, then edits again', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ attributes: 'data-hw-readonly="true"' })}</form>`, { value: 'post', onValueChange });
  expect(radios().every(radio => radio.readOnly && radio.getAttribute('aria-disabled') === 'true')).toBe(true); expect(radios()[0]!.disabled).toBe(false);
  await click(1); expect(checked()).toEqual(['post']); expect(onValueChange).not.toHaveBeenCalled(); expect(submitted()).toEqual(['delivery=post']);
  const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(arrow); expect(arrow.defaultPrevented).toBe(true);
  group().removeAttribute('data-hw-readonly'); await settle(); expect(radios()[0]!.hasAttribute('aria-disabled')).toBe(false); expect(radios()[0]!.readOnly).toBe(false);
  await click(1); expect(checked()).toEqual(['branch']); expect(onValueChange.mock.calls).toEqual([['branch']]);
});
it('[rg-readonly-value] a read-only group keeps the value written by setValue() or a reset when an option is activated', async () => {
  create(`<form>${markup({ checked: 'checked', attributes: 'data-hw-readonly="true"' })}</form>`, { value: 'post' });
  await reset(); await click(1); expect(checked()).toEqual(['post']); expect(controller!.value).toBe('post');
  controller!.setValue(''); await click(1); expect(checked()).toEqual([]); expect(controller!.value).toBe('');
});
it('[rg-cleanup] destroy() restores the choice, stops following the form, and the group can be created again', async () => {
  const onValueChange = vi.fn(); create(`<form>${markup({ checked: 'checked' })}</form>`, { onValueChange }); await click(0); controller!.destroy(); onValueChange.mockClear();
  expect(checked()).toEqual(['branch']); await click(0); await reset(); expect(onValueChange).not.toHaveBeenCalled();
  controller = createRadioGroup(group(), { onValueChange }); await click(0); expect(onValueChange.mock.calls).toEqual([['post']]);
});
it('[rg-enhance] enhance() binds data-hw="radio-group" and rejects a root without radios', async () => {
  document.body.innerHTML = markup({ name: '' }); const release = enhance(document.body); await click(0); await click(1); expect(checked()).toEqual(['branch']); release(); expect(radios()[0]!.hasAttribute('name')).toBe(false);
  document.body.innerHTML = '<fieldset data-hw="radio-group"><legend>Empty</legend></fieldset>'; expect(() => createRadioGroup(group())).toThrow(/RadioGroup requires native radio inputs/);
});
