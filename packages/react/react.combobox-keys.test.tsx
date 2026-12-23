import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Option } from '@hawiyah/core';
import { Combobox } from './src/combobox.js';
import { reach } from '../core/test/fixtures/reader-focus.js';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
afterEach(async () => { vi.restoreAllMocks(); for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); });

const options: Option[] = [
  { value: 'dialog', label: 'Dialog', keywords: ['modal', 'popup window', 'نافذة'] },
  { value: 'drawer', label: 'Drawer' },
  { value: 'copy', label: 'Copy of birth certificate' },
  { value: 'birth', label: 'Birth' },
  { value: 'school', label: 'مدرسة' },
  ...Array.from({ length: 10 }, (_, index) => ({ value: `item-${index}`, label: `Item ${index}` })),
];
async function mount(onValueChange = vi.fn()) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  await act(() => root.render(<form><Combobox label="Component" name="component" emptyMessage="No match" getResultsMessage={count => `${count} results`} options={options} onValueChange={onValueChange} /></form>));
  const input = container.querySelector<HTMLInputElement>('[role=combobox]')!;
  const list = container.querySelector<HTMLElement>('[role=listbox]')!;
  return { container, input, list, form: container.querySelector('form')! };
}
async function type(input: HTMLInputElement, value: string) {
  await act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); });
}
async function press(input: HTMLInputElement, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  await act(() => { input.dispatchEvent(event); });
  return event.defaultPrevented;
}
const active = (container: HTMLElement) => container.querySelector('[data-active]')?.textContent;
const shown = (container: HTMLElement) => [...container.querySelectorAll('[role=option]')].map(node => node.textContent);
function layout(list: HTMLElement, rows: number) {
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => rows * 40 + 6 });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ height: 40 } as DOMRect);
}

describe('React Combobox keys', () => {
  it('commits the top visible match with Enter when no option is active', async () => {
    const changed = vi.fn();
    const { input, form } = await mount(changed);
    await act(() => reach(input)); await type(input, 'cert');
    expect(await press(input, 'Enter')).toBe(true);
    expect(changed).toHaveBeenLastCalledWith('copy', options[2]);
    expect(input.value).toBe('Copy of birth certificate'); expect(input.getAttribute('aria-expanded')).toBe('false');
    await type(input, 'birth'); expect(await press(input, 'Enter')).toBe(true);
    expect(new FormData(form).get('component')).toBe('birth');
  });
  it('leaves Enter to the form without a typed query, a match or with a committed value', async () => {
    const changed = vi.fn();
    const { input } = await mount(changed);
    await act(() => reach(input));
    expect(await press(input, 'Enter')).toBe(false);
    await type(input, 'missing'); expect(await press(input, 'Enter')).toBe(false);
    await type(input, 'drawer'); await press(input, 'Enter'); await act(() => input.click());
    expect(await press(input, 'Enter')).toBe(false);
    expect(changed.mock.calls.filter(([value]) => value).map(([value]) => value)).toEqual(['drawer']);
  });
  it('pages the active option by the options visible in the list, or by ten without layout', async () => {
    const { container, input, list } = await mount();
    await act(() => reach(input));
    expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 4');
    layout(list, 4);
    expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 8');
    expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 9');
    expect(await press(input, 'PageUp')).toBe(true); expect(active(container)).toBe('Item 5');
    expect(input.getAttribute('aria-activedescendant')).toBe(container.querySelector('[data-active]')!.id);
    await press(input, 'Escape');
    expect(await press(input, 'PageDown')).toBe(false); expect(input.getAttribute('aria-expanded')).toBe('false');
  });
  it('leaves Home and End to the caret and returns visual focus to the input', async () => {
    const { container, input } = await mount();
    await act(() => reach(input));
    expect(await press(input, 'Home')).toBe(false);
    await press(input, 'ArrowDown'); expect(active(container)).toBe('Dialog');
    expect(await press(input, 'End')).toBe(false);
    expect(active(container)).toBeUndefined(); expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await press(input, 'ArrowDown'); expect(await press(input, 'ArrowRight')).toBe(false); expect(active(container)).toBeUndefined();
  });
  it('filters by keywords without rendering them, and folds Arabic letter variants', async () => {
    const { container, input } = await mount();
    await act(() => reach(input));
    await type(input, 'Modal'); expect(shown(container)).toEqual(['Dialog']);
    await type(input, 'popup win'); expect(shown(container)).toEqual(['Dialog']);
    await type(input, 'نافذه'); expect(shown(container)).toEqual(['Dialog']);
    expect(container.textContent).not.toContain('modal');
    expect(container.querySelector('[role=status]')!.textContent).toBe('1 results');
    await type(input, 'مدرسه'); expect(shown(container)).toEqual(['مدرسة']);
  });
});
