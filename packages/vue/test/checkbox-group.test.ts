import { createApp, createSSRApp, defineComponent, h, nextTick, reactive, ref, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { CheckboxGroup, Field } from '../src/index.js';

const options = [
  { value: 'fax', label: 'الفاكس', disabled: true },
  { value: 'mail', label: 'البريد الإلكتروني', description: 'تصل الرسالة فورًا' },
  { value: 'sms', label: 'رسالة نصية' },
  { value: 'app', label: 'التطبيق' },
];
let app: App | undefined; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
/** The model is written back to the inputs on the tick after an event or a reset. */
const settle = async () => { await Promise.resolve(); await nextTick(); await nextTick(); };
async function render(view: () => VNodeChild) { app = createApp(defineComponent(() => () => h('div', [view()]))); app.mount(container); await settle(); }
const group = () => container.querySelector('fieldset')!;
const boxes = () => [...container.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
const box = (value: string) => boxes().find(input => input.value === value)!;
const checked = () => boxes().filter(input => input.checked).map(input => input.value);
const click = async (value: string) => { box(value).click(); await settle(); };
const form = () => container.querySelector('form')!;
const submitted = () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`);
const reset = async () => { form().reset(); await settle(); };
const submit = async () => { form().requestSubmit(); await settle(); };
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const ofGroup = (props: Record<string, unknown> = {}) => h(CheckboxGroup, { label: 'قنوات التواصل', name: 'channels', options, ...props });

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(() => { app?.unmount(); app = undefined; container.remove(); vi.restoreAllMocks(); });

it('[cg-markup] renders the documented fieldset with Arabic text in a right-to-left page', async () => {
  await render(() => h('div', { dir: 'rtl' }, [ofGroup({ id: 'channels', defaultValue: ['sms', 'app'], required: true, requiredMessage: 'اختر قناة واحدة على الأقل', hint: 'قناة واحدة على الأقل', error: 'اختر قناة', class: 'extra' })]));
  expect(markup(group())).toBe('<fieldset aria-describedby="channels-hint channels-error" aria-invalid="true" class="extra hw-field hw-checkbox-group" data-orientation="vertical" id="channels">'
    + '<legend class="hw-label">قنوات التواصل<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + '<label class="hw-choice" for="channels-0"><input class="hw-checkbox" disabled="" id="channels-0" name="channels" type="checkbox" value="fax"></input>الفاكس</label>'
    + '<label class="hw-choice" for="channels-1"><input aria-describedby="channels-1-description" aria-labelledby="channels-1-label" class="hw-checkbox" id="channels-1" name="channels" type="checkbox" value="mail"></input><span id="channels-1-label">البريد الإلكتروني</span><span class="hw-choice-description" id="channels-1-description">تصل الرسالة فورًا</span></label>'
    + '<label class="hw-choice" for="channels-2"><input checked="" class="hw-checkbox" id="channels-2" name="channels" type="checkbox" value="sms"></input>رسالة نصية</label>'
    + '<label class="hw-choice" for="channels-3"><input checked="" class="hw-checkbox" id="channels-3" name="channels" type="checkbox" value="app"></input>التطبيق</label></div>'
    + '<p class="hw-hint" id="channels-hint">قناة واحدة على الأقل</p><p class="hw-error" id="channels-error">اختر قناة</p></fieldset>');
  expect(checked()).toEqual(['sms', 'app']); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false); expect(warnings()).toEqual([]);
});
it('[cg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning; labelHidden keeps the legend', async () => {
  await render(() => [h('h2', { id: 'heading' }, 'Channels'), h(CheckboxGroup, { 'aria-label': 'Channels', options }), h(CheckboxGroup, { 'aria-labelledby': 'heading', options }), h(CheckboxGroup, { label: 'Channels', labelHidden: true, orientation: 'horizontal', options })]);
  const groups = [...container.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend')?.className)).toEqual([undefined, undefined, 'hw-label hw-sr-only']); expect(groups[2]!.dataset.orientation).toBe('horizontal'); expect(warnings()).toEqual([]);
});
it('[cg-missing-label] a missing label renders no legend and warns once', async () => {
  await render(() => [h(CheckboxGroup, { options }), h(CheckboxGroup, { options })]);
  expect(container.querySelector('legend')).toBeNull(); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "label"']);
});
it('[cg-choose] reports the checked values in option order and submits one entry for each', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ 'onUpdate:modelValue': update })]));
  await click('app'); await click('mail'); await click('fax');
  expect(update.mock.calls).toEqual([[['app']], [['mail', 'app']]]); expect(submitted()).toEqual(['channels=mail', 'channels=app']); expect(container.querySelector('input[type=hidden]')).toBeNull();
  await click('app'); expect(update).toHaveBeenLastCalledWith(['mail']); expect(checked()).toEqual(['mail']);
});
it('[cg-disabled-value] a checked option that is disabled stays in the value and is not submitted', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ defaultValue: ['fax'], 'onUpdate:modelValue': update })])); expect(checked()).toEqual(['fax']); expect(submitted()).toEqual([]);
  await click('sms'); expect(update.mock.calls).toEqual([[['fax', 'sms']]]); expect(submitted()).toEqual(['channels=sms']);
});
it('[cg-keyboard] leaves Space and Tab to the native checkboxes', async () => {
  await render(() => ofGroup());
  for (const key of [' ', 'Tab', 'ArrowDown']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); box('sms').dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(container.querySelector('[role], [tabindex]')).toBeNull();
});
it('[cg-controlled] shows the value of the application until it changes, and compares lists by content', async () => {
  const update = vi.fn(); const state = reactive({ value: ['mail'] });
  await render(() => h('form', [ofGroup({ modelValue: [...state.value], defaultValue: ['mail'], 'onUpdate:modelValue': update })])); await click('sms');
  expect(update.mock.calls).toEqual([[['mail', 'sms']]]); expect(checked()).toEqual(['mail']);
  state.value = ['mail', 'sms']; await settle(); expect(checked()).toEqual(['mail', 'sms']);
  state.value = ['mail']; await settle(); await reset(); expect(update).toHaveBeenCalledTimes(1);
});
it('[cg-required] an empty required group blocks submission on its first enabled checkbox, which holds the message', async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  await render(() => h('form', { onSubmit }, [ofGroup({ required: true, requiredMessage: 'Choose one' })]));
  expect(boxes().map(input => input.validationMessage)).toEqual(['', 'Choose one', '', '']); expect(boxes().some(input => input.required || input.hasAttribute('aria-required'))).toBe(false); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await submit(); expect(onSubmit).not.toHaveBeenCalled(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await click('app'); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', '']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await submit(); expect(onSubmit).toHaveBeenCalledTimes(1);
  await click('app'); expect(box('mail').validationMessage).toBe('Choose one'); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[cg-required-moves] the message follows the first enabled checkbox, and a disabled group has no rule', async () => {
  const state = reactive<Record<string, unknown>>({ options: options.map(option => ({ ...option, disabled: option.value !== 'app' })) });
  await render(() => h('form', [ofGroup({ required: true, requiredMessage: 'Choose one', ...state })])); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', 'Choose one']);
  state.options = options.map(option => ({ ...option, disabled: false })); await settle(); expect(boxes().map(input => input.validationMessage)).toEqual(['Choose one', '', '', '']);
  state.disabled = true; await settle(); expect(boxes().map(input => input.validationMessage)).toEqual(['', '', '', '']); expect(form().checkValidity()).toBe(true);
  state.disabled = false; state.required = false; await settle(); expect(form().checkValidity()).toBe(true);
});
it('[cg-required-outer] a fieldset around the group that is enabled later brings the rule back without rendering the group', async () => {
  const state = reactive({ locked: true }); await render(() => h('form', [h('fieldset', { disabled: state.locked }, [ofGroup({ required: true, requiredMessage: 'Choose one' })])])); expect(form().checkValidity()).toBe(true);
  state.locked = false; await settle(); expect(form().checkValidity()).toBe(false); expect(box('mail').validationMessage).toBe('Choose one');
});
it('[cg-missing-message] a missing requiredMessage warns once and still blocks submission', async () => {
  await render(() => h('form', [ofGroup({ required: true })]));
  expect(box('mail').validationMessage).toBe(' '); await submit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: CheckboxGroup requires "requiredMessage" when required is set']);
});
it('[cg-reset] a form reset restores the default, reports it once and lifts the invalid state', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ defaultValue: ['mail'], 'onUpdate:modelValue': update, required: true, requiredMessage: 'Choose one' })]));
  await reset(); expect(update).not.toHaveBeenCalled();
  await click('mail'); await submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); update.mockClear();
  await reset(); expect(update.mock.calls).toEqual([[['mail']]]); expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); expect(update).toHaveBeenCalledTimes(1);
});
it('[cg-readonly] a read-only group keeps and submits its value and refuses pointer and Space, then edits again', async () => {
  const update = vi.fn(); const state = reactive({ readonly: true });
  await render(() => h('form', [ofGroup({ defaultValue: ['mail'], readonly: state.readonly, 'onUpdate:modelValue': update })])); await click('mail'); await click('sms');
  expect(checked()).toEqual(['mail']); expect(submitted()).toEqual(['channels=mail']); expect(update).not.toHaveBeenCalled(); expect(box('sms').readOnly).toBe(true); expect(box('sms').getAttribute('aria-disabled')).toBe('true');
  const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); box('sms').dispatchEvent(space); expect(space.defaultPrevented).toBe(true);
  state.readonly = false; await settle(); await click('sms'); expect(update.mock.calls).toEqual([[['mail', 'sms']]]);
});
it('[cg-form] belongs to the form named by form and has no generated name', async () => {
  await render(() => [h('form', { id: 'outer' }), ofGroup({ form: 'outer', defaultValue: ['mail'] }), h(CheckboxGroup, { label: 'Channels', form: 'outer', options, defaultValue: ['mail'] })]);
  expect(submitted()).toEqual(['channels=mail']); expect(boxes().every(input => input.form === form())).toBe(true); expect(boxes().slice(options.length).some(input => input.hasAttribute('name'))).toBe(false);
});
it('[cg-field] a surrounding Field gives the id, the name, the descriptions and required', async () => {
  await render(() => h('form', [h(Field, { label: 'Channels', hint: 'Field hint', required: true }, () => h(CheckboxGroup, { options, requiredMessage: 'Choose one', hint: 'Own hint' }))]));
  const label = container.querySelector('label.hw-label')!;
  expect(group().id).toBe(label.getAttribute('for')); expect(group().getAttribute('aria-labelledby')).toBe(label.id); expect(group().getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Own hint']); expect(box('mail').validationMessage).toBe('Choose one'); expect(warnings()).toEqual([]);
});
it('[cg-cleanup] an unmounted group no longer follows the form', async () => {
  const update = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  await render(() => ofGroup({ form: 'kept', 'onUpdate:modelValue': update })); await click('sms'); app!.unmount(); app = undefined; update.mockClear();
  outer.reset(); await settle(); expect(update).not.toHaveBeenCalled(); outer.remove();
});
it('[cg-ssr] renders on the server and hydrates without a mismatch, with the same ids and a working group', async () => {
  const Application = defineComponent(() => { const value = ref<string[]>(['mail']); return () => h('form', [h(CheckboxGroup, { label: 'Channels', name: 'channels', hint: 'Hint', required: true, requiredMessage: 'Choose one', options, modelValue: value.value, 'onUpdate:modelValue': (next: string[]) => { value.value = next; } }), h('output', value.value.join())]); });
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  container.innerHTML = await renderToString(createSSRApp(Application));
  const before = boxes(), ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(checked()).toEqual(['mail']);
  app = createSSRApp(Application); app.mount(container); await settle();
  expect(boxes()).toEqual(before); expect([...container.querySelectorAll('[id]')].map(element => element.id)).toEqual(ids); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
  await click('sms'); expect(container.querySelector('output')!.textContent).toBe('mail,sms');
});
