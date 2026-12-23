import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCombobox } from '../src/combobox.js';
import { createMultiSelect } from '../src/multi-select.js';
import { reach } from '../../core/test/fixtures/reader-focus.js';

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

const labels = ['Dialog', 'Drawer', 'Copy of birth certificate', 'Birth', 'مدرسة', ...Array.from({ length: 10 }, (_, index) => `Item ${index}`)];
function mount(extra = '') {
  const items = labels.map((label, index) => `<li data-hw-value="v${index}"${index === 0 ? ' data-hw-keywords="modal, popup،نافذة"' : ''}${index === 1 ? ' data-hw-keywords="sheet side-panel"' : ''}>${label}</li>`).join('');
  document.body.innerHTML = `<form><div data-combo data-hw-results-message="{count} results"><label for="c">Component</label><input id="c" data-hw-combobox-input ${extra}><input type="hidden" name="c" data-hw-combobox-value><ul data-hw-combobox-list>${items}</ul></div></form>`;
  const root = document.querySelector<HTMLElement>('[data-combo]')!;
  const input = root.querySelector<HTMLInputElement>('[data-hw-combobox-input]')!;
  const list = root.querySelector<HTMLElement>('[data-hw-combobox-list]')!;
  return { root, input, list, controller: createCombobox(root) };
}
const type = (input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
const press = (input: HTMLInputElement, key: string) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); input.dispatchEvent(event); return event.defaultPrevented; };
const active = (root: HTMLElement) => root.querySelector('[data-active]')?.textContent;
const visible = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-hw-value]')].filter(node => !node.hidden).map(node => node.textContent);
/** Gives the list a layout: `rows` option rows of 40px fit in its visible height. */
function layout(list: HTMLElement, rows: number) {
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => rows * 40 + 6 });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { height: (this as HTMLElement).hidden ? 0 : 40 } as DOMRect;
  });
}

describe('vanilla combobox keys', () => {
  it('commits the top visible match with Enter when no option is active', () => {
    const { root, input, controller } = mount();
    reach(input); type(input, 'cert');
    expect(press(input, 'Enter')).toBe(true);
    expect(controller.value).toBe('v2'); expect(input.value).toBe('Copy of birth certificate'); expect(controller.open).toBe(false);
    type(input, 'birth');
    expect(press(input, 'Enter')).toBe(true);
    expect(controller.value).toBe('v3');
    expect(new FormData(root.closest('form')!).get('c')).toBe('v3');
  });
  it('leaves Enter to the form without a typed query, a match or with a committed value', () => {
    const { input, controller } = mount();
    reach(input);
    expect(press(input, 'Enter')).toBe(false);
    type(input, 'missing'); expect(press(input, 'Enter')).toBe(false); expect(controller.value).toBe('');
    controller.select('v1'); controller.show();
    expect(press(input, 'Enter')).toBe(false); expect(controller.value).toBe('v1');
  });
  it('pages the active option by the options visible in the list', () => {
    const { root, input, list, controller } = mount();
    layout(list, 4);
    reach(input);
    expect(press(input, 'PageDown')).toBe(true); expect(active(root)).toBe('Birth');
    expect(press(input, 'PageDown')).toBe(true); expect(active(root)).toBe('Item 2');
    press(input, 'PageDown'); press(input, 'PageDown'); press(input, 'PageDown');
    expect(active(root)).toBe('Item 9');
    expect(press(input, 'PageUp')).toBe(true); expect(active(root)).toBe('Item 5');
    expect(input.getAttribute('aria-activedescendant')).toBe(root.querySelector('[data-active]')!.id);
    expect(controller.value).toBe('');
  });
  it('pages ten options where the list has no layout, and leaves a closed list alone', () => {
    const { root, input, controller } = mount();
    reach(input); controller.close();
    expect(press(input, 'PageDown')).toBe(false); expect(controller.open).toBe(false);
    controller.show();
    press(input, 'PageDown'); expect(active(root)).toBe('Item 4');
  });
  it('leaves Home and End to the caret and returns visual focus to the input', () => {
    const { root, input, controller } = mount();
    reach(input); type(input, 'i');
    expect(press(input, 'Home')).toBe(false);
    press(input, 'ArrowDown'); expect(active(root)).toBe('Dialog');
    expect(press(input, 'End')).toBe(false);
    expect(active(root)).toBeUndefined(); expect(input.hasAttribute('aria-activedescendant')).toBe(false); expect(controller.open).toBe(true);
    press(input, 'ArrowDown'); expect(press(input, 'ArrowLeft')).toBe(false); expect(active(root)).toBeUndefined();
    expect(controller.value).toBe('');
  });
  it('filters by data-hw-keywords without showing them, and folds Arabic letter variants', () => {
    const { root, input } = mount();
    reach(input);
    type(input, 'Modal'); expect(visible(root)).toEqual(['Dialog']);
    type(input, 'popup'); expect(visible(root)).toEqual(['Dialog']);
    type(input, 'نافذه'); expect(visible(root)).toEqual(['Dialog']);
    type(input, 'side-panel'); expect(visible(root)).toEqual(['Drawer']);
    expect(root.querySelector('[data-hw-value="v0"]')!.textContent).toBe('Dialog');
    expect(root.querySelector('[data-hw-combobox-status]')!.textContent).toBe('1 results');
    type(input, 'مدرسه'); expect(visible(root)).toEqual(['مدرسة']);
  });
});

describe('vanilla multi-select keywords', () => {
  it('filters checkbox options by data-hw-keywords as well as their text', () => {
    document.body.innerHTML = `<div data-multi data-hw-results-message="{count} results"><input data-hw-multiselect-search aria-label="Filter">
      <label data-hw-option data-hw-keywords="modal popup"><input type="checkbox" value="dialog">Dialog</label>
      <label data-hw-option><input type="checkbox" value="drawer">Drawer</label></div>`;
    const root = document.querySelector<HTMLElement>('[data-multi]')!;
    const search = root.querySelector<HTMLInputElement>('[data-hw-multiselect-search]')!;
    const controller = createMultiSelect(root);
    const shown = () => [...root.querySelectorAll<HTMLElement>('[data-hw-option]')].filter(node => !node.hidden).map(node => node.textContent?.trim());
    type(search, 'POPUP'); expect(shown()).toEqual(['Dialog']);
    type(search, 'dr'); expect(shown()).toEqual(['Drawer']);
    type(search, ''); expect(shown()).toEqual(['Dialog', 'Drawer']);
    controller.destroy();
  });
});
