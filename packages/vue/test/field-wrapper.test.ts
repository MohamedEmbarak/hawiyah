import { createApp, h, nextTick, reactive, type App, type Component, type VNodeChild } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { comboboxText, datePickerText, tagInputText } from './texts';
import { Combobox, DatePicker, InputGroup, NumberField, PasswordField, PinInput, SearchField, Select, Slider, TagInput, Textarea, TextField } from '../src/index.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
async function mount(render: () => VNodeChild) {
  const host = document.createElement('div'); document.body.append(host); const app = createApp({ render }); apps.push(app); app.mount(host); await nextTick();
  return host;
}
const settle = async () => { await nextTick(); await nextTick(); };
const options = [{ value: 'riyadh', label: 'الرياض' }, { value: 'jeddah', label: 'جدة' }];
const fields: [string, Component, Record<string, unknown>, string][] = [
  ['TextField', TextField, {}, 'نص'],
  ['Textarea', Textarea, {}, 'نص'],
  ['Select', Select, { options }, 'jeddah'],
  ['NumberField', NumberField, {}, '12'],
  ['Slider', Slider, {}, '12'],
  ['PasswordField', PasswordField, { showLabel: 'إظهار', hideLabel: 'إخفاء' }, 'نص'],
  ['SearchField', SearchField, { clearLabel: 'مسح' }, 'نص'],
  ['PinInput', PinInput, {}, '123'],
  ['TagInput', TagInput, tagInputText, 'نص'],
  ['Combobox', Combobox, { ...comboboxText, options }, 'نص'],
  ['DatePicker', DatePicker, datePickerText, '2026-01-31'],
];
const controlOf = (host: Element) => host.querySelector<HTMLInputElement>('input:not([type="hidden"]), textarea, select')!;
const type = async (control: HTMLInputElement, text: string, init: InputEventInit = {}) => {
  control.value = text; control.dispatchEvent(new InputEvent('input', { bubbles: true, ...init }));
  if (control.localName === 'select') control.dispatchEvent(new Event('change', { bubbles: true }));
  await settle();
};

describe('the wrapper of a field without a visible label', () => {
  it.each(fields)('[field-late-message] %s keeps its control, focus and text when the first message appears', async (_name, component, props, text) => {
    const state = reactive({ error: undefined as string | undefined });
    const host = await mount(() => h(component, { ...props, 'aria-label': 'الاسم', error: state.error }));
    const control = controlOf(host);
    control.focus(); await type(control, text);
    state.error = 'هذا الاسم مستخدم'; await settle();
    expect(controlOf(host)).toBe(control);
    expect(document.activeElement).toBe(control);
    expect(control.value).toBe(text);
    const error = host.querySelector('.hw-error')!;
    expect(error.textContent).toBe('هذا الاسم مستخدم');
    expect(control.getAttribute('aria-describedby')).toContain(error.id);
    state.error = undefined; await settle();
    expect(document.activeElement).toBe(control);
  });

  it('[field-own-message] DatePicker keeps the focus when its own message is the first one', async () => {
    const host = await mount(() => h(DatePicker, { ...datePickerText, 'aria-label': 'التاريخ' }));
    const control = controlOf(host);
    control.focus(); await type(control, '2026-13');
    expect(host.querySelector('.hw-error')?.textContent).toBe(datePickerText.invalidMessage);
    expect(controlOf(host)).toBe(control);
    expect(document.activeElement).toBe(control);
  });

  it('[field-bare] a control without label, hint and error stands without a wrapper, as a group needs it', async () => {
    const host = await mount(() => h(InputGroup, { start: 'https://' }, () => h(TextField, { 'aria-label': 'الموقع' })));
    expect(host.querySelector('.hw-input')!.parentElement!.className).toBe('hw-input-group');
  });
});

describe('a change the application refuses', () => {
  const refused: [string, Component, Record<string, unknown>, unknown, string, string][] = [
    ['TextField', TextField, {}, 'قديم', 'جديد', 'قديم'],
    ['Textarea', Textarea, {}, 'قديم', 'جديد', 'قديم'],
    ['PasswordField', PasswordField, { showLabel: 'إظهار', hideLabel: 'إخفاء' }, 'قديم', 'جديد', 'قديم'],
    ['SearchField', SearchField, { clearLabel: 'مسح' }, 'قديم', 'جديد', 'قديم'],
    ['PinInput', PinInput, {}, '12', '123', '12'],
    ['NumberField', NumberField, {}, 1, '2', '1'],
    ['Slider', Slider, {}, 10, '20', '10'],
  ];
  it.each(refused)('[value-refused] %s shows the bound value again', async (_name, component, props, modelValue, typed, shown) => {
    const asked: unknown[] = [];
    const host = await mount(() => h(component, { ...props, label: 'الاسم', modelValue, 'onUpdate:modelValue': (value: unknown) => asked.push(value) }));
    const control = controlOf(host);
    expect(control.value).toBe(shown);
    await type(control, typed);
    expect(asked).toHaveLength(1);
    expect(control.value).toBe(shown);
  });

  it('[value-refused-composition] text in composition stays until the composition ends', async () => {
    const host = await mount(() => h(TextField, { label: 'الاسم', modelValue: 'قديم' }));
    const control = controlOf(host);
    await type(control, 'قديم ج', { isComposing: true });
    expect(control.value).toBe('قديم ج');
    control.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); await settle();
    expect(control.value).toBe('قديم');
  });

  it('[value-changed] text that the application changes is shown as it is bound', async () => {
    const state = reactive({ value: 'a' });
    const host = await mount(() => h(TextField, { label: 'الاسم', modelValue: state.value, 'onUpdate:modelValue': (value: string) => { state.value = value.toUpperCase().slice(0, 2); } }));
    const control = controlOf(host);
    await type(control, 'ab'); expect(control.value).toBe('AB');
    await type(control, 'ABc'); expect(control.value).toBe('AB');
  });
});
