import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createNumberField, enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const icon = (name: string) => `<span class="hw-icon" data-icon="${name}" data-size="md" aria-hidden="true"></span>`;
const decrement = `<button type="button" class="hw-button hw-number-field-decrement" data-variant="secondary" data-hw-number-decrement>${icon('minus-sign')}</button>`;
const increment = `<button type="button" class="hw-button hw-number-field-increment" data-variant="secondary" data-hw-number-increment>${icon('add-01')}</button>`;
const markup = (attributes = '', { root = '', before = decrement, after = increment } = {}) => `<form><fieldset><div class="hw-field" data-hw="number-field" ${root}><label class="hw-label" for="seats">Seats</label><div class="hw-number-field-control">${before}<input class="hw-input" type="number" id="seats" name="seats" data-hw-number-input ${attributes}>${after}</div></div></fieldset></form>`;
function mount(html: string) {
  document.body.innerHTML = html;
  const root = document.querySelector<HTMLElement>('[data-hw=number-field]')!, button = (name: 'increment' | 'decrement') => root.querySelector<HTMLButtonElement>(`[data-hw-number-${name}]`)!;
  return { root, form: document.querySelector('form')!, input: root.querySelector('input')!, button };
}
const type = (input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
const labels = { incrementLabel: 'One more', decrementLabel: 'One fewer' };

it('[nf-empty] holds null while empty or half typed, and reports it once', () => {
  const changed = vi.fn(), details: unknown[] = []; const { root, input } = mount(markup('value="12"')); root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  const controller = createNumberField(root, { ...labels, onValueChange: changed }); expect(controller.value).toBe(12);
  type(input, ''); type(input, ''); expect(controller.value).toBeNull(); type(input, '-5'); input.dispatchEvent(new Event('change', { bubbles: true }));
  expect(changed.mock.calls).toEqual([[null], [-5]]); expect(details).toEqual([{ value: null }, { value: -5 }]); controller.destroy();
});
it('[nf-controlled] writes a value from the application without a notification', () => {
  const changed = vi.fn(); const { root, input, button } = mount(markup('value="3" max="8"')); const controller = createNumberField(root, { ...labels, onValueChange: changed });
  controller.setValue(8); expect(input.value).toBe('8'); expect(button('increment').getAttribute('aria-disabled')).toBe('true'); controller.setValue(null); expect(input.value).toBe(''); expect(changed).not.toHaveBeenCalled(); controller.destroy();
});
it('[nf-reset] reports the default once and submits the value', async () => {
  const changed = vi.fn(); const { root, form, input, button } = mount(markup('value="2"')); const controller = createNumberField(root, { ...labels, onValueChange: changed });
  button('increment').click(); expect(new FormData(form).get('seats')).toBe('3'); changed.mockClear();
  form.reset(); await Promise.resolve(); expect(changed.mock.calls).toEqual([[2]]); expect(input.value).toBe('2'); form.reset(); await Promise.resolve(); expect(changed).toHaveBeenCalledOnce(); controller.destroy();
});
it('[nf-steps] names the authored buttons from markup, then the option, then the data attribute, and restores them', () => {
  const { root, button } = mount(markup('', { root: 'data-hw-increment-label="From data" data-hw-decrement-label="Less data"', before: decrement.replace('data-hw-number', 'aria-label="Authored" data-hw-number') })), before = root.outerHTML;
  const controller = createNumberField(root, { incrementLabel: 'From option' }); expect([button('decrement'), button('increment')].map(item => item.getAttribute('aria-label'))).toEqual(['Authored', 'From option']);
  controller.destroy(); expect(root.outerHTML).toBe(before);
  const stop = enhance(document.body); expect(button('increment').getAttribute('aria-label')).toBe('From data'); stop(); expect(root.outerHTML).toBe(before);
});
it('[nf-steps] works on a plain input without buttons', () => {
  const changed = vi.fn(); const { root, input } = mount(markup('', { before: '', after: '' })); const controller = createNumberField(root, { onValueChange: changed }); type(input, '4'); expect(changed.mock.calls).toEqual([[4]]); expect(warnings()).toEqual([]); controller.destroy();
});
it('[nf-step-change] steps by step, reports each change once and fires the native change', () => {
  const changed = vi.fn(), native = vi.fn(); const { root, input, button } = mount(markup('value="0.1" min="0" step="0.1"')); input.addEventListener('change', native); const controller = createNumberField(root, { ...labels, onValueChange: changed });
  button('increment').focus(); button('increment').click(); button('increment').click(); button('decrement').click(); expect(changed.mock.calls).toEqual([[0.2], [0.3], [0.2]]); expect(input.value).toBe('0.2'); expect(native).toHaveBeenCalledTimes(3); expect(document.activeElement).toBe(button('increment')); controller.destroy();
});
it('[nf-step-empty] starts an empty field from min, or from 0', () => {
  for (const [attributes, expected] of [['min="4"', 4], ['', 0]] as const) { const changed = vi.fn(); const { root, button } = mount(markup(attributes)); const controller = createNumberField(root, { ...labels, onValueChange: changed }); button('decrement').click(); expect(changed.mock.calls).toEqual([[expected]]); controller.destroy(); }
});
it('[nf-step-limit] keeps focus on a button that reaches its limit and marks it unavailable', () => {
  const changed = vi.fn(); const { root, button } = mount(markup('value="1" min="1" max="2"')); const controller = createNumberField(root, { ...labels, onValueChange: changed });
  expect(button('decrement').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').hasAttribute('aria-disabled')).toBe(false);
  button('increment').focus(); button('increment').click(); expect(button('increment').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').disabled).toBe(false); expect(document.activeElement).toBe(button('increment'));
  button('increment').click(); expect(changed.mock.calls).toEqual([[2]]); expect(button('decrement').hasAttribute('aria-disabled')).toBe(false); controller.destroy();
});
it('[nf-step-unavailable] disables the buttons with the field and makes them inert when it is read-only', async () => {
  const changed = vi.fn(); const { root, input, button } = mount(markup('value="1" disabled')); const controller = createNumberField(root, { ...labels, onValueChange: changed }), settle = () => new Promise(resolve => setTimeout(resolve));
  expect([button('decrement').disabled, button('increment').disabled]).toEqual([true, true]);
  input.disabled = false; input.readOnly = true; await settle(); expect([button('decrement'), button('increment')].map(item => [item.disabled, item.getAttribute('aria-disabled')])).toEqual([[false, 'true'], [false, 'true']]); button('increment').click();
  input.readOnly = false; document.querySelector('fieldset')!.disabled = true; await settle(); button('increment').dispatchEvent(new MouseEvent('click', { bubbles: true })); expect(changed).not.toHaveBeenCalled(); expect(input.value).toBe('1'); controller.destroy();
});
it('[nf-step-text] warns once for a missing name and for a missing button', () => {
  const { root, button } = mount(markup()); createNumberField(root, { incrementLabel: 'One more' }).destroy(); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('decrementLabel'); expect(button('increment').hasAttribute('aria-label')).toBe(false);
  resetTextWarnings(); warn.mockClear(); createNumberField(mount(markup('', { before: '' })).root, labels).destroy(); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('decrementLabel');
});
it('[nf-rtl] names the buttons in Arabic from data attributes in a right-to-left document', () => {
  const { root, button } = mount(`<div dir="rtl" lang="ar">${markup('', { root: 'data-hw-increment-label="زيادة" data-hw-decrement-label="إنقاص"' })}</div>`); const controller = createNumberField(root); expect([button('decrement'), button('increment')].map(item => item.getAttribute('aria-label'))).toEqual(['إنقاص', 'زيادة']); expect(warnings()).toEqual([]); controller.destroy();
});
it('[nf-cleanup] stops reporting and stepping after destroy', async () => {
  const changed = vi.fn(); const { root, form, input, button } = mount(markup('value="2"')); const controller = createNumberField(root, { ...labels, onValueChange: changed }); controller.destroy();
  button('increment').click(); type(input, '9'); form.reset(); await Promise.resolve(); controller.setValue(5); expect(changed).not.toHaveBeenCalled(); expect(input.value).toBe('2');
});
