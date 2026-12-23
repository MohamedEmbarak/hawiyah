import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const dates = 'locale="en-SA" calendarLabel="Choose a date" openLabel="Open" closeLabel="Close" previousLabel="Previous" nextLabel="Next" calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" supportedRangeLabel="Range" invalidMessage="Invalid" unsupportedMessage="Unsupported"';
const fields: [string, string][] = [
  ['hw-text-field', ''], ['hw-textarea', ''], ['hw-select', '[options]="[]"'], ['hw-password-field', 'showLabel="Show" hideLabel="Hide"'], ['hw-number-field', ''], ['hw-search-field', 'clearLabel="Clear" searchLabel="Search"'],
  ['hw-combobox', '[options]="[]" emptyMessage="None" [getResultsMessage]="text"'], ['hw-date-picker', dates],
  ['hw-identifier-field', 'format="national-id" invalidMessage="Invalid"'],
];
it.each(fields)('[field-appearance] %s renders size and variant, defaults included, and no native size', (tag, attributes) => {
  const control = (root: Element) => root.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')!, text = String;
  const plain = control(page(`<${tag} label="Field" ${attributes} />`, { text }).root); expect([plain.dataset['size'], plain.dataset['variant']]).toEqual(['md', 'outline']);
  const { root, update } = page(`<${tag} label="Field" ${attributes} [size]="size" [variant]="variant" />`, { text, size: 'sm', variant: 'filled' }); const bound = control(root);
  expect([bound.dataset['size'], bound.dataset['variant']]).toEqual(['sm', 'filled']); update({ size: 'lg', variant: 'outline' }); expect([bound.dataset['size'], bound.dataset['variant']]).toEqual(['lg', 'outline']); expect(bound.hasAttribute('size')).toBe(false); expect(bound.hasAttribute('variant')).toBe(false);
});
it('[field-appearance] hw-date-fields writes both on the group and on each of its three inputs', () => {
  const texts = 'label="Date" dayLabel="Day" monthLabel="Month" yearLabel="Year" incompleteMessage="Incomplete" invalidMessage="Invalid" name="date"', looks = (root: Element) => [...root.querySelectorAll<HTMLElement>('fieldset, input:not([type=hidden])')].map(element => [element.dataset['size'], element.dataset['variant']].join(' '));
  expect(looks(page(`<hw-date-fields ${texts} />`).root)).toEqual(Array(4).fill('md outline'));
  const { root, update } = page(`<hw-date-fields ${texts} [size]="size" [variant]="variant" />`, { size: 'sm', variant: 'filled' }); expect(looks(root)).toEqual(Array(4).fill('sm filled'));
  update({ size: 'lg' }); expect(looks(root)).toEqual(Array(4).fill('lg filled')); expect(root.querySelector('fieldset[size], input[size], [type=hidden][data-size]')).toBeNull();
});
it('[field-appearance] sizes the buttons inside a field with it, and leaves other controls without the attributes', () => {
  const { root } = page('<hw-password-field label="Password" showLabel="Show" hideLabel="Hide" size="lg" /><hw-search-field label="Search" clearLabel="Clear" searchLabel="Search" showSearchButton size="lg" /><hw-pin-input label="Code" />');
  expect(['.hw-password-toggle', '.hw-search-submit'].map(selector => root.querySelector<HTMLElement>(selector)!.dataset['size'])).toEqual(['lg', 'lg']);
  const pin = root.querySelector('hw-pin-input input')!; expect(pin.hasAttribute('data-size')).toBe(false); expect(pin.hasAttribute('data-variant')).toBe(false);
});
it('[input-group] renders an addon only for the region that has content', () => {
  const addons = (root: Element) => [...root.querySelector('div.hw-input-group')!.children].map(child => child.className === 'hw-input-addon' ? child.textContent : child.localName);
  const { root, update } = page('<hw-input-group><span hwInputStart>SAR</span><input aria-label="Amount">@if (end) {<span hwInputEnd>.00</span>}</hw-input-group>', { end: true });
  expect(addons(root)).toEqual(['SAR', 'input', '.00']); update({ end: false }); expect(addons(root)).toEqual(['SAR', 'input']);
});
