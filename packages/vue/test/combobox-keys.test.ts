import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Option } from '@hawiyah/core';
import { Combobox } from '../src/combobox.js';
import { comboboxText } from './texts.js';
import { reach } from '../../core/test/fixtures/reader-focus.js';

const apps: App[] = [];
afterEach(() => { vi.restoreAllMocks(); apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });

const options: Option[] = [
  { value: 'dialog', label: 'Dialog', keywords: ['modal', 'popup window', 'نافذة'] },
  { value: 'drawer', label: 'Drawer' },
  { value: 'copy', label: 'Copy of birth certificate' },
  { value: 'birth', label: 'Birth' },
  { value: 'school', label: 'مدرسة' },
  ...Array.from({ length: 10 }, (_, index) => ({ value: `item-${index}`, label: `Item ${index}` })),
];
function mount(changed = vi.fn()) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render: () => h('form', {}, h(Combobox, { ...comboboxText, label: 'Component', name: 'component', options, 'onUpdate:modelValue': changed })) });
  apps.push(app); app.mount(container);
  return { container, input: container.querySelector<HTMLInputElement>('[role=combobox]')!, list: container.querySelector<HTMLElement>('[role=listbox]')!, form: container.querySelector('form')! };
}
async function type(input: HTMLInputElement, value: string) { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); await nextTick(); }
async function press(input: HTMLInputElement, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  input.dispatchEvent(event); await nextTick();
  return event.defaultPrevented;
}
const active = (container: HTMLElement) => container.querySelector('[data-active]')?.textContent;
const shown = (container: HTMLElement) => [...container.querySelectorAll('[role=option]')].map(node => node.textContent);
function layout(list: HTMLElement, rows: number) {
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => rows * 40 + 6 });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ height: 40 } as DOMRect);
}

describe('Vue Combobox keys', () => {
  it('commits the top visible match with Enter when no option is active', async () => {
    const changed = vi.fn();
    const { input, form } = mount(changed);
    reach(input); await nextTick(); await type(input, 'cert');
    expect(await press(input, 'Enter')).toBe(true);
    expect(changed).toHaveBeenLastCalledWith('copy');
    expect(input.value).toBe('Copy of birth certificate'); expect(input.getAttribute('aria-expanded')).toBe('false');
    await type(input, 'birth'); expect(await press(input, 'Enter')).toBe(true);
    expect(new FormData(form).get('component')).toBe('birth');
  });
  it('leaves Enter to the form without a typed query, a match or with a committed value', async () => {
    const changed = vi.fn();
    const { input } = mount(changed);
    reach(input); await nextTick();
    expect(await press(input, 'Enter')).toBe(false);
    await type(input, 'missing'); expect(await press(input, 'Enter')).toBe(false);
    await type(input, 'drawer'); await press(input, 'Enter'); input.click(); await nextTick();
    expect(await press(input, 'Enter')).toBe(false);
    expect(changed.mock.calls.filter(([value]) => value).map(([value]) => value)).toEqual(['drawer']);
  });
  it('pages the active option by the options visible in the list, or by ten without layout, and keeps it in view', async () => {
    const scrolled: string[] = [];
    (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView = function (this: Element) { scrolled.push(this.textContent ?? ''); };
    try {
      const { container, input, list } = mount();
      reach(input); await nextTick();
      expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 4');
      layout(list, 4);
      expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 8');
      expect(await press(input, 'PageDown')).toBe(true); expect(active(container)).toBe('Item 9');
      expect(await press(input, 'PageUp')).toBe(true); expect(active(container)).toBe('Item 5');
      expect(input.getAttribute('aria-activedescendant')).toBe(container.querySelector('[data-active]')!.id);
      expect(scrolled).toEqual(['Item 4', 'Item 8', 'Item 9', 'Item 5']);
      await press(input, 'Escape');
      expect(await press(input, 'PageDown')).toBe(false); expect(input.getAttribute('aria-expanded')).toBe('false');
    } finally { delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView; }
  });
  it('leaves Home and End to the caret and returns visual focus to the input', async () => {
    const { container, input } = mount();
    reach(input); await nextTick();
    expect(await press(input, 'Home')).toBe(false);
    await press(input, 'ArrowDown'); expect(active(container)).toBe('Dialog');
    expect(await press(input, 'End')).toBe(false);
    expect(active(container)).toBeUndefined(); expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await press(input, 'ArrowDown'); expect(await press(input, 'ArrowLeft')).toBe(false); expect(active(container)).toBeUndefined();
  });
  it('filters by keywords without rendering them, and folds Arabic letter variants', async () => {
    const { container, input } = mount();
    reach(input); await nextTick();
    await type(input, 'Modal'); expect(shown(container)).toEqual(['Dialog']);
    await type(input, 'popup win'); expect(shown(container)).toEqual(['Dialog']);
    await type(input, 'نافذه'); expect(shown(container)).toEqual(['Dialog']);
    expect(container.textContent).not.toContain('modal');
    expect(container.querySelector('[role=status]')!.textContent).toBe('1 results available');
    await type(input, 'مدرسه'); expect(shown(container)).toEqual(['مدرسة']);
  });
});
