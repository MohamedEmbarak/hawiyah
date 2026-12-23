// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { createApp, createCommentVNode, h, nextTick, reactive, type App, type Component } from 'vue';
import { DateFields, IdentifierField } from '../src/index.js';
import { Combobox, DatePicker, InputGroup, NumberField, PasswordField, PinInput, SearchField, Select, Textarea, TextField } from '../src/index.js';

let app: App | undefined;
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); });
function mount(render: () => ReturnType<typeof h>) { const container = document.createElement('div'); document.body.append(container); app = createApp({ render }); app.mount(container); return container; }
const dates = { locale: 'en-SA', calendarLabel: 'Choose a date', openLabel: 'Open', closeLabel: 'Close', previousLabel: 'Previous', nextLabel: 'Next', calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', supportedRangeLabel: 'Range', invalidMessage: 'Invalid', unsupportedMessage: 'Unsupported' };
const fields: [string, Component, Record<string, unknown>][] = [
  ['TextField', TextField, {}], ['Textarea', Textarea, {}], ['Select', Select, { options: [{ value: 'a', label: 'A' }] }], ['PasswordField', PasswordField, { showLabel: 'Show', hideLabel: 'Hide' }], ['NumberField', NumberField, {}],
  ['SearchField', SearchField, { clearLabel: 'Clear', searchLabel: 'Search' }], ['Combobox', Combobox, { options: [], emptyMessage: 'None', getResultsMessage: String }], ['DatePicker', DatePicker, dates],
  ['IdentifierField', IdentifierField, { format: 'national-id', invalidMessage: 'Invalid' }],
];
it.each(fields)('[field-appearance] %s renders size and variant, defaults included, and no native size', async (_name, component, props) => {
  const state = reactive<Record<string, string>>({}); const container = mount(() => h(component, { label: 'Field', ...props, ...state })); const control = container.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')!;
  expect([control.dataset.size, control.dataset.variant]).toEqual(['md', 'outline']);
  Object.assign(state, { size: 'sm', variant: 'filled' }); await nextTick(); expect([control.dataset.size, control.dataset.variant]).toEqual(['sm', 'filled']); expect(control.hasAttribute('size')).toBe(false); expect(control.hasAttribute('variant')).toBe(false);
});
it('[field-appearance] DateFields writes both on the group and on each of its three inputs', async () => {
  const state = reactive<Record<string, string>>({}); const container = mount(() => h(DateFields, { label: 'Date', dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', incompleteMessage: 'Incomplete', invalidMessage: 'Invalid', name: 'date', ...state }));
  const looks = () => [...container.querySelectorAll<HTMLElement>('fieldset, input:not([type=hidden])')].map(element => [element.dataset.size, element.dataset.variant].join(' ')); expect(looks()).toEqual(Array(4).fill('md outline'));
  Object.assign(state, { size: 'lg', variant: 'filled' }); await nextTick(); expect(looks()).toEqual(Array(4).fill('lg filled')); expect(container.querySelector('[size], [variant], [type=hidden][data-size]')).toBeNull();
});
it('[field-appearance] sizes the buttons inside a field with it, and leaves other controls without the attributes', () => {
  const container = mount(() => h('div', [h(PasswordField, { label: 'Password', showLabel: 'Show', hideLabel: 'Hide', size: 'lg' }), h(SearchField, { label: 'Search', clearLabel: 'Clear', searchLabel: 'Search', showSearchButton: true, size: 'lg' }), h(PinInput, { label: 'Code' })]));
  expect(['.hw-password-toggle', '.hw-search-submit'].map(selector => container.querySelector<HTMLElement>(selector)!.dataset.size)).toEqual(['lg', 'lg']);
  const pin = [...container.querySelectorAll('input')].at(-1)!; expect(pin.hasAttribute('data-size')).toBe(false); expect(pin.hasAttribute('data-variant')).toBe(false);
});
it('[input-group] renders an addon only for the region that has content', async () => {
  const addons = (root: Element) => [...root.querySelector('.hw-input-group')!.children].map(child => child.className === 'hw-input-addon' ? child.textContent : child.localName);
  const state = reactive({ end: true });
  // What a template compiles a slot with a false v-if to: a comment.
  const container = mount(() => h(InputGroup, null, { start: () => ['SAR'], end: () => [state.end ? h('span', '.00') : createCommentVNode('v-if', true)], default: () => h('input', { 'aria-label': 'Amount' }) }));
  expect(addons(container)).toEqual(['SAR', 'input', '.00']); state.end = false; await nextTick(); expect(addons(container)).toEqual(['SAR', 'input']);
});
