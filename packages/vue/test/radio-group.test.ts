import { createApp, createSSRApp, defineComponent, h, nextTick, reactive, ref, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Field, RadioGroup } from '../src/index.js';

const options = [
  { value: 'post', label: 'بالبريد', description: 'يصل خلال خمسة أيام عمل' },
  { value: 'branch', label: 'من الفرع' },
  { value: 'courier', label: 'مع مندوب', disabled: true },
];
let app: App | undefined; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
/** The model is written back to the inputs on the tick after an event or a reset. */
const settle = async () => { await Promise.resolve(); await nextTick(); await nextTick(); };
async function render(view: () => VNodeChild) { app = createApp(defineComponent(() => () => h('div', [view()]))); app.mount(container); await settle(); }
const group = () => container.querySelector('fieldset')!;
const radios = () => [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')];
const checked = () => radios().filter(radio => radio.checked).map(radio => radio.value);
const click = async (index: number) => { radios()[index]!.click(); await settle(); };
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
const ofGroup = (props: Record<string, unknown> = {}) => h(RadioGroup, { label: 'طريقة الاستلام', name: 'delivery', options, ...props });

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(() => { app?.unmount(); app = undefined; container.remove(); vi.restoreAllMocks(); });

it('[rg-markup] renders the documented fieldset with Arabic text in a right-to-left page', async () => {
  await render(() => h('div', { dir: 'rtl' }, [ofGroup({ id: 'delivery', defaultValue: 'branch', required: true, hint: 'اختر طريقة واحدة', error: 'اختر طريقة الاستلام', class: 'extra' })]));
  const input = (index: number, extra: string) => `id="delivery-${index}" name="delivery" ${extra}`;
  expect(markup(group())).toBe('<fieldset aria-describedby="delivery-hint delivery-error" aria-invalid="true" class="extra hw-field hw-radio-group" data-orientation="vertical" id="delivery">'
    + '<legend class="hw-label">طريقة الاستلام<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + `<label class="hw-choice" for="delivery-0"><input aria-describedby="delivery-0-description" aria-labelledby="delivery-0-label" class="hw-radio" ${input(0, 'required="" type="radio" value="post"')}></input><span id="delivery-0-label">بالبريد</span><span class="hw-choice-description" id="delivery-0-description">يصل خلال خمسة أيام عمل</span></label>`
    + `<label class="hw-choice" for="delivery-1"><input checked="" class="hw-radio" ${input(1, 'required="" type="radio" value="branch"')}></input>من الفرع</label>`
    + `<label class="hw-choice" for="delivery-2"><input class="hw-radio" disabled="" ${input(2, 'required="" type="radio" value="courier"')}></input>مع مندوب</label></div>`
    + '<p class="hw-hint" id="delivery-hint">اختر طريقة واحدة</p><p class="hw-error" id="delivery-error">اختر طريقة الاستلام</p></fieldset>');
  expect(checked()).toEqual(['branch']); expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false); expect(warnings()).toEqual([]);
});
it('[rg-orientation] writes the orientation and hides the legend visually on request', async () => {
  await render(() => ofGroup({ orientation: 'horizontal', labelHidden: true }));
  expect(group().dataset.orientation).toBe('horizontal'); expect(group().firstElementChild!.className).toBe('hw-label hw-sr-only'); expect(group().firstElementChild!.textContent).toBe('طريقة الاستلام');
});
it('[rg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning', async () => {
  await render(() => [h('h2', { id: 'heading' }, 'Delivery'), h(RadioGroup, { 'aria-label': 'Delivery', options }), h(RadioGroup, { 'aria-labelledby': 'heading', options })]);
  const groups = [...container.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend'))).toEqual([null, null]); expect(groups[0]!.getAttribute('aria-label')).toBe('Delivery'); expect(groups[1]!.getAttribute('aria-labelledby')).toBe('heading'); expect(warnings()).toEqual([]);
});
it('[rg-missing-label] a missing label renders no legend and warns once', async () => {
  await render(() => [h(RadioGroup, { options }), h(RadioGroup, { options, label: '  ' })]);
  expect(container.querySelector('legend')).toBeNull(); expect(container.querySelector('fieldset[aria-label], fieldset[aria-labelledby]')).toBeNull();
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: RadioGroup requires "label"']);
});
it('[rg-choose] a click chooses one option and reports it once', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ 'onUpdate:modelValue': update })]));
  expect(checked()).toEqual([]); expect(submitted()).toEqual([]);
  await click(0); expect(checked()).toEqual(['post']); await click(1); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await click(1); await click(2);
  expect(update.mock.calls).toEqual([['post'], ['branch']]);
});
it('[rg-keyboard] leaves the arrow keys and Space to the native radios, which share a generated name', async () => {
  await render(() => [h(RadioGroup, { label: 'A', options }), h(RadioGroup, { label: 'B', options })]);
  const names = [...container.querySelectorAll('fieldset')].map(item => new Set([...item.querySelectorAll('input')].map(input => input.name)));
  expect(names.map(set => set.size)).toEqual([1, 1]); expect([...names[0]!][0]).toBeTruthy(); expect([...names[0]!][0]).not.toBe([...names[1]!][0]);
  for (const key of ['ArrowDown', 'ArrowLeft', ' ']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(container.querySelector('[role], [tabindex]')).toBeNull();
});
it('[rg-name-empty] an empty name is no name: the radios still form one group', async () => {
  await render(() => ofGroup({ id: 'delivery', name: '' })); expect(radios().map(radio => radio.name)).toEqual(['delivery', 'delivery', 'delivery']);
});
it('[rg-controlled] shows the value of the application until it changes', async () => {
  const update = vi.fn(); const state = reactive({ value: 'post' });
  await render(() => h('form', [ofGroup({ modelValue: state.value, 'onUpdate:modelValue': update })])); await click(1);
  expect(update.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['post']);
  state.value = 'branch'; await settle(); expect(checked()).toEqual(['branch']); expect(update).toHaveBeenCalledTimes(1);
  state.value = ''; await settle(); expect(checked()).toEqual([]);
});
it('[rg-form] the native radios carry form, required and disabled', async () => {
  const state = reactive({ disabled: false });
  await render(() => [h('form', { id: 'outer' }), ofGroup({ form: 'outer', required: true, defaultValue: 'post', disabled: state.disabled })]);
  expect(radios().every(radio => radio.form === form() && radio.required)).toBe(true); expect(group().hasAttribute('form')).toBe(false); expect(submitted()).toEqual(['delivery=post']);
  state.disabled = true; await settle(); expect(group().disabled).toBe(true); expect(radios().every(radio => radio.disabled)).toBe(true); expect(submitted()).toEqual([]);
});
it('[rg-reset] a form reset restores the default and reports it once', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ defaultValue: 'branch', 'onUpdate:modelValue': update })]));
  await reset(); expect(update).not.toHaveBeenCalled(); expect(checked()).toEqual(['branch']);
  await click(0); update.mockClear(); await reset();
  expect(update.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await reset(); expect(update).toHaveBeenCalledTimes(1);
});
it('[rg-reset-controlled] after a reset the group shows the value the application keeps', async () => {
  const update = vi.fn();
  await render(() => h('form', [ofGroup({ modelValue: 'post', 'onUpdate:modelValue': update })])); await reset();
  expect(update.mock.calls).toEqual([['']]); expect(checked()).toEqual(['post']); expect(submitted()).toEqual(['delivery=post']);
});
it('[rg-invalid] a failed submission marks the fieldset until the value is valid or the form resets', async () => {
  await render(() => h('form', [ofGroup({ required: true })]));
  expect(group().hasAttribute('aria-invalid')).toBe(false);
  await submit(); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(container.querySelector('.hw-error')).toBeNull();
  await click(1); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); await submit(); expect(group().getAttribute('aria-invalid')).toBe('true');
  await reset(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-controlled] stays invalid while the application keeps the empty value, and clears when it sets one', async () => {
  const state = reactive({ value: '' });
  await render(() => h('form', [ofGroup({ required: true, modelValue: state.value })])); await submit(); await click(1);
  expect(checked()).toEqual([]); expect(group().getAttribute('aria-invalid')).toBe('true');
  state.value = 'branch'; await settle(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-disabled] a group that is disabled after a failed submission is no longer invalid', async () => {
  const state = reactive({ disabled: false }); await render(() => h('form', [ofGroup({ required: true, disabled: state.disabled })]));
  form().requestSubmit(); await settle(); expect(group().getAttribute('aria-invalid')).toBe('true');
  state.disabled = true; await settle(); expect(group().hasAttribute('aria-invalid')).toBe(false); state.disabled = false; await settle(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-describe] joins the ids of the application, the hint and the error, in that order', async () => {
  const state = reactive<{ error?: string }>({});
  await render(() => [h('p', { id: 'note' }, 'Note'), ofGroup({ id: 'g', 'aria-describedby': 'note', hint: 'Hint', error: state.error })]);
  expect(group().getAttribute('aria-describedby')).toBe('note g-hint'); expect(group().hasAttribute('aria-invalid')).toBe(false);
  state.error = 'Error'; await settle();
  expect(group().getAttribute('aria-describedby')).toBe('note g-hint g-error'); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(container.querySelector('.hw-error')!.hasAttribute('role')).toBe(false);
});
it('[rg-readonly] a read-only group keeps its value in the form and refuses pointer and keyboard, then edits again', async () => {
  const update = vi.fn(); const state = reactive({ readonly: true });
  await render(() => h('form', [ofGroup({ defaultValue: 'post', readonly: state.readonly, 'onUpdate:modelValue': update })]));
  expect(radios().every(radio => radio.readOnly && radio.getAttribute('aria-disabled') === 'true')).toBe(true); expect(radios()[0]!.disabled).toBe(false);
  await click(1); expect(checked()).toEqual(['post']); expect(update).not.toHaveBeenCalled(); expect(submitted()).toEqual(['delivery=post']);
  const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(arrow); expect(arrow.defaultPrevented).toBe(true);
  state.readonly = false; await settle(); expect(radios()[0]!.hasAttribute('aria-disabled')).toBe(false); await click(1); expect(checked()).toEqual(['branch']); expect(update.mock.calls).toEqual([['branch']]);
});
it('[rg-field] a surrounding Field gives the id, the name, the descriptions, required and the invalid state', async () => {
  await render(() => h(Field, { id: 'city', label: 'City', hint: 'Field hint', error: 'Choose a city', required: true }, () => h(RadioGroup, { options, hint: 'Own hint' })));
  const label = container.querySelector('label.hw-label')!;
  expect(group().getAttribute('aria-labelledby')).toBe(label.id); expect(label.getAttribute('for')).toBe(group().id); expect(container.querySelector('legend')).toBeNull(); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(radios().every(radio => radio.required)).toBe(true);
  const described = group().getAttribute('aria-describedby')!.split(' ');
  expect(described.map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Choose a city', 'Own hint']);
  const ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(new Set(ids).size).toBe(ids.length); expect(warnings()).toEqual([]);
});
it('[rg-native] passes native attributes and listeners to the fieldset', async () => {
  const onFocusin = vi.fn(); await render(() => ofGroup({ 'data-testid': 'delivery', title: 'Delivery', onFocusin }));
  expect(group().dataset.testid).toBe('delivery'); expect(group().title).toBe('Delivery'); radios()[0]!.focus(); expect(onFocusin).toHaveBeenCalledTimes(1);
});
it('[rg-cleanup] an unmounted group no longer follows the form', async () => {
  const update = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  await render(() => ofGroup({ form: 'kept', 'onUpdate:modelValue': update })); await click(0); app!.unmount(); app = undefined; update.mockClear();
  outer.reset(); await settle(); expect(update).not.toHaveBeenCalled(); outer.remove();
});
it('[rg-ssr] renders on the server and hydrates without a mismatch, with the same ids and a working group', async () => {
  const Application = defineComponent(() => { const value = ref('post'); return () => h('form', [h(RadioGroup, { label: 'Delivery', name: 'delivery', hint: 'Hint', options, modelValue: value.value, 'onUpdate:modelValue': (next: string) => { value.value = next; } }), h(RadioGroup, { label: 'Other', options, defaultValue: 'branch', required: true }), h('output', value.value)]); });
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  container.innerHTML = await renderToString(createSSRApp(Application));
  const before = radios(), ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(before.filter(radio => radio.checked).map(radio => radio.value)).toEqual(['post', 'branch']);
  app = createSSRApp(Application); app.mount(container); await settle();
  expect(radios()).toEqual(before); expect([...container.querySelectorAll('[id]')].map(element => element.id)).toEqual(ids); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
  await click(1); expect(container.querySelector('output')!.textContent).toBe('branch');
});
