import { act, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { Combobox, InputGroup, NumberField, PasswordField, SearchField, Select, Textarea, TextField } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; document.body.replaceChildren(); });
async function mount(node: React.ReactNode) {
  const host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  await act(async () => root!.render(node));
  return { host, render: (next: React.ReactNode) => act(async () => root!.render(next)) };
}
const options = [{ value: 'riyadh', label: 'الرياض' }, { value: 'jeddah', label: 'جدة' }];
const fields: [string, ComponentType<Record<string, unknown>>, Record<string, unknown>, string][] = [
  ['TextField', TextField as ComponentType, {}, 'نص'],
  ['Textarea', Textarea as ComponentType, {}, 'نص'],
  ['Select', Select as ComponentType, { options }, 'jeddah'],
  ['NumberField', NumberField as ComponentType, {}, '12'],
  ['PasswordField', PasswordField as unknown as ComponentType, { showLabel: 'إظهار', hideLabel: 'إخفاء' }, 'نص'],
  ['SearchField', SearchField as unknown as ComponentType, { clearLabel: 'مسح' }, 'نص'],
  ['Combobox', Combobox as unknown as ComponentType, { options, getResultsMessage: (count: number) => `${count}`, emptyMessage: 'لا نتائج' }, 'نص'],
];

describe('the wrapper of a field without a visible label', () => {
  it.each(fields)('[field-late-message] %s keeps its control, focus and text when the first message appears', async (_name, Component, props, text) => {
    const named = { ...props, 'aria-label': 'الاسم' };
    const { host, render } = await mount(<Component {...named} error={undefined} />);
    const control = host.querySelector<HTMLInputElement>('.hw-input, .hw-textarea, .hw-select')!;
    await act(async () => { control.focus(); });
    const prototype = control instanceof HTMLTextAreaElement ? HTMLTextAreaElement : control instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
    await act(async () => { Object.getOwnPropertyDescriptor(prototype.prototype, 'value')!.set!.call(control, text); control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true })); });
    await render(<Component {...named} error="هذا الاسم مستخدم" />);
    expect(host.querySelector('.hw-input, .hw-textarea, .hw-select')).toBe(control);
    expect(document.activeElement).toBe(control);
    expect(control.value).toBe(text);
    const error = host.querySelector('.hw-error')!;
    expect(error.textContent).toBe('هذا الاسم مستخدم');
    expect(control.getAttribute('aria-describedby')).toContain(error.id);
    await render(<Component {...named} error={undefined} />);
    expect(document.activeElement).toBe(control);
  });

  it('[field-bare] a control without label, hint and error stands without a wrapper, as a group needs it', async () => {
    const { host } = await mount(<InputGroup start="https://"><TextField aria-label="الموقع" /></InputGroup>);
    expect(host.querySelector('.hw-input')!.parentElement!.className).toBe('hw-input-group');
  });
});
