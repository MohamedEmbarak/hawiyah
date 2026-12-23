// @vitest-environment jsdom
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, reactive, type App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { NumberField } from '../src/index.js';

let app: App | undefined, warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
function mount(render: () => ReturnType<typeof h>) {
  const container = document.createElement('div'); document.body.append(container); app = createApp({ render }); app.mount(container);
  const button = (name: 'increment' | 'decrement') => container.querySelector<HTMLButtonElement>(`.hw-number-field-${name}`)!;
  return { container, input: container.querySelector('input')!, button, press: async (name: 'increment' | 'decrement') => { button(name).click(); await nextTick(); } };
}
/** One keystroke: a browser reports '' while the text is not a number yet. */
const type = async (input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); await nextTick(); };
const labels = { incrementLabel: 'One more', decrementLabel: 'One fewer' };

it('[nf-empty] holds null while empty or half typed, and reports it once without erasing the text', async () => {
  const changed = vi.fn(), state = reactive({ value: 12 as number | null });
  const { input } = mount(() => h(NumberField, { label: 'Seats', modelValue: state.value, 'onUpdate:modelValue': (value: number | null) => { changed(value); state.value = value; } }));
  expect(input.value).toBe('12');
  await type(input, ''); expect(changed.mock.calls).toEqual([[null]]);
  // What Vue writes on a render is the text the input already holds, so "-" and "1e" stay.
  const writes: string[] = [], native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
  Object.defineProperty(input, 'value', { configurable: true, get() { return native.get!.call(this); }, set(value: string) { if (value !== native.get!.call(this)) writes.push(value); native.set!.call(this, value); } });
  input.dispatchEvent(new Event('input', { bubbles: true })); await nextTick(); expect(changed).toHaveBeenCalledOnce(); expect(writes).toEqual([]);
  await type(input, '-5'); expect(changed.mock.calls).toEqual([[null], [-5]]);
});
it('[nf-typed] keeps 1.0 while 1.05 is typed', async () => {
  const state = reactive({ value: null as number | null });
  const { input } = mount(() => h(NumberField, { label: 'Rate', step: 'any', modelValue: state.value, 'onUpdate:modelValue': (value: number | null) => { state.value = value; } }));
  for (const text of ['1', '1.0', '1.05']) { await type(input, text); expect(input.value).toBe(text); }
});
it('[nf-controlled] follows the bound value without a notification, and shows it again when a change is refused', async () => {
  const changed = vi.fn(), state = reactive({ value: 3 as number | null, hint: '' });
  const { input, press } = mount(() => h(NumberField, { label: 'Seats', hint: state.hint || undefined, modelValue: state.value, 'onUpdate:modelValue': changed, ...labels }));
  await press('increment'); expect(changed.mock.calls).toEqual([[4]]); expect(input.value).toBe('3');
  state.value = 8; await nextTick(); expect(input.value).toBe('8'); state.value = null; await nextTick(); expect(input.value).toBe(''); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-controlled] shows the bound value again after each refused change, typed or stepped', async () => {
  const changed = vi.fn(), state = reactive({ value: 3 as number | null });
  const { input, press } = mount(() => h(NumberField, { label: 'Seats', modelValue: state.value, 'onUpdate:modelValue': changed, ...labels }));
  for (const [value, text, stepped] of [[3, '3', 4], [null, '', 0]] as const) {
    state.value = value; await nextTick(); changed.mockClear();
    await type(input, '5'); expect(input.value).toBe(text); await press('increment'); expect(input.value).toBe(text); await type(input, '7'); expect(input.value).toBe(text);
    expect(changed.mock.calls).toEqual([[5], [stepped], [7]]);
  }
});
it('[nf-reset] reports the default once and submits the value', async () => {
  const changed = vi.fn(); const { container, input, press } = mount(() => h('form', h(NumberField, { label: 'Seats', name: 'seats', defaultValue: 2, 'onUpdate:modelValue': changed, ...labels })));
  const form = container.querySelector('form')!, submitted = () => new FormData(form).get('seats'), reset = async () => { form.reset(); await Promise.resolve(); await nextTick(); };
  await press('increment'); expect(submitted()).toBe('3'); changed.mockClear();
  await reset(); expect(changed.mock.calls).toEqual([[2]]); expect(input.value).toBe('2'); expect(submitted()).toBe('2'); await reset(); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-steps] renders the two named buttons around the input, and only the input without them', async () => {
  const state = reactive({ steps: true });
  const { container, input, button } = mount(() => h(NumberField, { label: 'Seats', size: 'lg', defaultValue: 2, ...(state.steps ? labels : {}) }));
  expect([...container.querySelector('.hw-number-field-control')!.children]).toEqual([button('decrement'), input, button('increment')]);
  expect([button('decrement'), button('increment')].map(item => [item.type, item.getAttribute('aria-label'), item.dataset.variant, item.dataset.size, item.querySelector('[aria-hidden=true]')!.getAttribute('data-icon')])).toEqual([['button', 'One fewer', 'secondary', 'lg', 'minus-sign'], ['button', 'One more', 'secondary', 'lg', 'add-01']]);
  state.steps = false; await nextTick(); expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-number-field-control')).toBeNull(); expect(warnings()).toEqual([]);
});
it('[nf-steps] still follows its form when the buttons appear after the first render', async () => {
  const changed = vi.fn(), state = reactive({ steps: false });
  const { container } = mount(() => h('form', { onSubmit: (event: Event) => event.preventDefault() }, h(NumberField, { label: 'Seats', required: true, 'onUpdate:modelValue': changed, ...(state.steps ? labels : {}) })));
  state.steps = true; await nextTick(); const form = container.querySelector('form')!, input = container.querySelector('input')!, submit = async () => { form.requestSubmit(); await nextTick(); };
  await submit(); expect(input.getAttribute('aria-invalid')).toBe('true'); await type(input, '7'); expect(input.hasAttribute('aria-invalid')).toBe(false);
  form.reset(); await Promise.resolve(); await nextTick(); expect(changed.mock.calls).toEqual([[7], [null]]); expect(input.value).toBe('');
  await submit(); expect(input.getAttribute('aria-invalid')).toBe('true');
});
it('[nf-step-change] steps by step, reports each change once and fires the native change', async () => {
  const changed = vi.fn(), native = vi.fn(); const { input, press, button } = mount(() => h(NumberField, { label: 'Rate', min: 0, step: 0.1, defaultValue: 0.1, onChange: native, 'onUpdate:modelValue': changed, ...labels }));
  button('increment').focus(); await press('increment'); await press('increment'); await press('decrement');
  expect(changed.mock.calls).toEqual([[0.2], [0.3], [0.2]]); expect(input.value).toBe('0.2'); expect(native).toHaveBeenCalledTimes(3); expect(document.activeElement).toBe(button('increment'));
});
it('[nf-step-empty] starts an empty field from min, or from 0', async () => {
  const changed = vi.fn(), state = reactive({ min: 4 as number | undefined }); const { press, input } = mount(() => h(NumberField, { key: String(state.min), label: 'Seats', min: state.min, 'onUpdate:modelValue': changed, ...labels }));
  await press('increment'); expect(changed.mock.calls).toEqual([[4]]); expect(input.value).toBe('4');
  state.min = undefined; await nextTick(); await press('decrement'); expect(changed).toHaveBeenLastCalledWith(0);
});
it('[nf-step-limit] keeps focus on a button that reaches its limit and marks it unavailable', async () => {
  const changed = vi.fn(); const { press, button } = mount(() => h(NumberField, { label: 'Seats', min: 1, max: 2, defaultValue: 1, 'onUpdate:modelValue': changed, ...labels }));
  expect(button('decrement').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').hasAttribute('aria-disabled')).toBe(false);
  button('increment').focus(); await press('increment'); expect(button('increment').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').disabled).toBe(false); expect(document.activeElement).toBe(button('increment'));
  await press('increment'); expect(changed.mock.calls).toEqual([[2]]); expect(button('decrement').hasAttribute('aria-disabled')).toBe(false);
});
it('[nf-step-unavailable] disables the buttons with the field and makes them inert when it is read-only', async () => {
  const changed = vi.fn(), state = reactive({ disabled: true, readonly: false, group: false }); const { container, press, button } = mount(() => h('fieldset', { disabled: state.group }, h(NumberField, { label: 'Seats', defaultValue: 1, disabled: state.disabled, readonly: state.readonly, 'onUpdate:modelValue': changed, ...labels })));
  expect([button('decrement').disabled, button('increment').disabled]).toEqual([true, true]);
  Object.assign(state, { disabled: false, readonly: true }); await nextTick(); expect([button('decrement'), button('increment')].map(item => [item.disabled, item.getAttribute('aria-disabled')])).toEqual([[false, 'true'], [false, 'true']]); await press('increment');
  Object.assign(state, { readonly: false, group: true }); await nextTick(); button('increment').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(changed).not.toHaveBeenCalled(); expect(container.querySelector('input')!.value).toBe('1');
});
it('[nf-step-text] renders no buttons and warns once when one name is missing', async () => {
  const state = reactive({ hint: 'First' }); const { container } = mount(() => h(NumberField, { label: 'Seats', incrementLabel: 'One more', hint: state.hint })); state.hint = 'Again'; await nextTick();
  expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-number-field-control')).toBeNull(); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('decrementLabel');
});
it('[nf-wiring] keeps the label, hint, error, required and invalid state on the input', () => {
  const { container, input } = mount(() => h(NumberField, { label: 'Seats', hint: 'Up to ten', error: 'Enter a number', required: true, min: 1, max: 10, ...labels }));
  expect(container.querySelector('label')!.htmlFor).toBe(input.id); expect(input.required).toBe(true); expect(input.getAttribute('aria-invalid')).toBe('true'); expect([input.min, input.max]).toEqual(['1', '10']);
  expect(input.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Up to ten', 'Enter a number']);
});
it('[nf-rtl] keeps the same order and the Arabic names in a right-to-left document', () => {
  const { container, button } = mount(() => h('div', { dir: 'rtl', lang: 'ar' }, h(NumberField, { label: 'عدد المقاعد', defaultValue: 2, incrementLabel: 'زيادة', decrementLabel: 'إنقاص' })));
  expect([...container.querySelectorAll('button')]).toEqual([button('decrement'), button('increment')]); expect([button('decrement'), button('increment')].map(item => item.getAttribute('aria-label'))).toEqual(['إنقاص', 'زيادة']);
});
it('[nf-ssr] hydrates the server markup without a mismatch and keeps the buttons working', async () => {
  const Application = { render: () => h(NumberField, { label: 'Seats', defaultValue: 2, min: 1, max: 3, ...labels }) };
  const container = document.createElement('div'); container.innerHTML = await renderToString(createSSRApp(Application)); document.body.append(container);
  const input = container.querySelector('input')!, error = vi.spyOn(console, 'error').mockImplementation(() => {}); expect(input.getAttribute('value')).toBe('2');
  app = createSSRApp(Application); app.mount(container); await nextTick(); container.querySelector<HTMLButtonElement>('.hw-number-field-increment')!.click(); await nextTick();
  expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect(container.querySelector('input')).toBe(input); expect(input.value).toBe('3');
});
