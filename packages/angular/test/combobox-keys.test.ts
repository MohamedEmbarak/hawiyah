import '@angular/compiler';
import { supplyText } from './fixtures/texts';
import { text } from './fixtures/application-text';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HwComboboxComponent, type Option } from '@hawiyah/angular';
import { reach } from '../../core/test/fixtures/reader-focus';
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { vi.restoreAllMocks(); TestBed.resetTestingModule(); document.body.replaceChildren(); });

const options: Option[] = [
  { value: 'dialog', label: 'Dialog', keywords: ['modal', 'popup window', 'نافذة'] },
  { value: 'drawer', label: 'Drawer' },
  { value: 'copy', label: 'Copy of birth certificate' },
  { value: 'birth', label: 'Birth' },
  { value: 'school', label: 'مدرسة' },
  ...Array.from({ length: 10 }, (_, index) => ({ value: `item-${index}`, label: `Item ${index}` })),
];
function mount() {
  const fixture = TestBed.createComponent(HwComboboxComponent); supplyText(fixture, text.combobox);
  const form = document.createElement('form'); form.append(fixture.nativeElement); document.body.append(form);
  fixture.componentRef.setInput('label', 'Component'); fixture.componentRef.setInput('name', 'component'); fixture.componentRef.setInput('controlId', 'component');
  fixture.componentRef.setInput('options', options); fixture.detectChanges();
  const changed = vi.fn(); fixture.componentInstance.registerOnChange(changed);
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, changed, form, root, input: root.querySelector<HTMLInputElement>('[role=combobox]')!, list: root.querySelector<HTMLElement>('[role=listbox]')! };
}
function type(fixture: ComponentFixture<HwComboboxComponent>, input: HTMLInputElement, value: string) { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); fixture.detectChanges(); }
function press(fixture: ComponentFixture<HwComboboxComponent>, input: HTMLInputElement, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  input.dispatchEvent(event); fixture.detectChanges();
  return event.defaultPrevented;
}
const active = (root: HTMLElement) => root.querySelector('[data-active]')?.textContent;
const shown = (root: HTMLElement) => [...root.querySelectorAll('[role=option]')].map(node => node.textContent);
function layout(list: HTMLElement, rows: number) {
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => rows * 40 + 6 });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ height: 40 } as DOMRect);
}

describe('Angular hw-combobox keys', () => {
  it('commits the top visible match with Enter when no option is active', () => {
    const { fixture, changed, form, input } = mount();
    reach(input); fixture.detectChanges(); type(fixture, input, 'cert');
    expect(press(fixture, input, 'Enter')).toBe(true);
    expect(changed).toHaveBeenLastCalledWith('copy');
    expect(input.value).toBe('Copy of birth certificate'); expect(input.getAttribute('aria-expanded')).toBe('false');
    type(fixture, input, 'birth'); expect(press(fixture, input, 'Enter')).toBe(true);
    expect(new FormData(form).get('component')).toBe('birth');
  });
  it('leaves Enter to the form without a typed query, a match or with a committed value', () => {
    const { fixture, changed, input } = mount();
    reach(input); fixture.detectChanges();
    expect(press(fixture, input, 'Enter')).toBe(false);
    type(fixture, input, 'missing'); expect(press(fixture, input, 'Enter')).toBe(false);
    type(fixture, input, 'drawer'); press(fixture, input, 'Enter'); input.click(); fixture.detectChanges();
    expect(press(fixture, input, 'Enter')).toBe(false);
    expect(changed.mock.calls.filter(([value]) => value).map(([value]) => value)).toEqual(['drawer']);
  });
  it('pages the active option by the options visible in the list, or by ten without layout', () => {
    const { fixture, root, input, list } = mount();
    reach(input); fixture.detectChanges();
    expect(press(fixture, input, 'PageDown')).toBe(true); expect(active(root)).toBe('Item 4');
    layout(list, 4);
    expect(press(fixture, input, 'PageDown')).toBe(true); expect(active(root)).toBe('Item 8');
    expect(press(fixture, input, 'PageDown')).toBe(true); expect(active(root)).toBe('Item 9');
    expect(press(fixture, input, 'PageUp')).toBe(true); expect(active(root)).toBe('Item 5');
    expect(input.getAttribute('aria-activedescendant')).toBe(root.querySelector('[data-active]')!.id);
    press(fixture, input, 'Escape');
    expect(press(fixture, input, 'PageDown')).toBe(false); expect(input.getAttribute('aria-expanded')).toBe('false');
  });
  it('leaves Home and End to the caret and returns visual focus to the input', () => {
    const { fixture, root, input } = mount();
    reach(input); fixture.detectChanges();
    expect(press(fixture, input, 'Home')).toBe(false);
    press(fixture, input, 'ArrowDown'); expect(active(root)).toBe('Dialog');
    expect(press(fixture, input, 'End')).toBe(false);
    expect(active(root)).toBeUndefined(); expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    press(fixture, input, 'ArrowDown'); expect(press(fixture, input, 'ArrowRight')).toBe(false); expect(active(root)).toBeUndefined();
  });
  it('filters by keywords without rendering them, and folds Arabic letter variants', () => {
    const { fixture, root, input } = mount();
    reach(input); fixture.detectChanges();
    type(fixture, input, 'Modal'); expect(shown(root)).toEqual(['Dialog']);
    type(fixture, input, 'popup win'); expect(shown(root)).toEqual(['Dialog']);
    type(fixture, input, 'نافذه'); expect(shown(root)).toEqual(['Dialog']);
    expect(root.textContent).not.toContain('modal');
    expect(root.querySelector('[role=status]')!.textContent).toBe('1 results available');
    type(fixture, input, 'مدرسه'); expect(shown(root)).toEqual(['مدرسة']);
  });
});
