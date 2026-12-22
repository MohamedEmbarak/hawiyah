import '@angular/compiler';
import { resetTextWarnings } from '@hawiyah/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
function mount<T extends object>(template: string, state: T) {
  const mounted = page(template, state), { root, fixture } = mounted;
  const button = (name: 'increment' | 'decrement') => root.querySelector<HTMLButtonElement>(`.hw-number-field-${name}`)!;
  return { ...mounted, button, input: root.querySelector('input')!, press: (name: 'increment' | 'decrement') => { button(name).click(); fixture.detectChanges(); } };
}
/** One keystroke: a browser reports '' while the text is not a number yet. */
const type = (fixture: { detectChanges(): void }, input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); fixture.detectChanges(); };
const labels = 'incrementLabel="One more" decrementLabel="One fewer"';

it('[nf-empty] holds null while empty or half typed, and reports it once', () => {
  const changed = vi.fn(); const { fixture, input } = mount(`<hw-number-field label="Seats" [value]="12" (valueChange)="changed($event)" />`, { changed });
  expect(input.value).toBe('12'); type(fixture, input, ''); type(fixture, input, ''); expect(changed.mock.calls).toEqual([[null]]); type(fixture, input, '-5'); expect(changed.mock.calls).toEqual([[null], [-5]]);
});
it('[nf-typed] keeps 1.0 while 1.05 is typed', () => {
  const { fixture, input } = mount(`<hw-number-field label="Rate" step="any" [(value)]="value" />`, { value: null as number | null });
  for (const text of ['1', '1.0', '1.05']) { type(fixture, input, text); expect(input.value).toBe(text); }
});
it('[nf-controlled] follows the bound value without a notification', () => {
  const changed = vi.fn(); const { input, update } = mount(`<hw-number-field label="Seats" [value]="value" (valueChange)="changed($event)" ${labels} />`, { value: 3 as number | null, changed });
  update({ value: 8 }); expect(input.value).toBe('8'); update({ value: null }); expect(input.value).toBe(''); expect(changed).not.toHaveBeenCalled();
});
it('[nf-reset] reports the default once and submits the value', async () => {
  const changed = vi.fn(); const { root, input, press, fixture } = mount(`<form ngNoForm><hw-number-field label="Seats" name="seats" [value]="2" (valueChange)="changed($event)" ${labels} /></form>`, { changed });
  const form = root.querySelector('form')!, submitted = () => new FormData(form).get('seats'), reset = async () => { form.reset(); await Promise.resolve(); fixture.detectChanges(); };
  press('increment'); expect(submitted()).toBe('3'); changed.mockClear(); await reset(); expect(changed.mock.calls).toEqual([[2]]); expect(input.value).toBe('2'); expect(submitted()).toBe('2'); await reset(); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-steps] renders the two named buttons around the input, and only the input without them', () => {
  const { root, input, button, update } = mount(`<hw-number-field label="Seats" size="lg" [value]="2" [incrementLabel]="more" [decrementLabel]="fewer" />`, { more: 'One more', fewer: 'One fewer' });
  expect([...root.querySelector('.hw-number-field-control')!.children]).toEqual([button('decrement'), input, button('increment')]);
  expect([button('decrement'), button('increment')].map(item => [item.type, item.getAttribute('aria-label'), item.dataset.variant, item.dataset.size, item.querySelector('[aria-hidden=true]')!.getAttribute('data-icon')])).toEqual([['button', 'One fewer', 'secondary', 'lg', 'minus-sign'], ['button', 'One more', 'secondary', 'lg', 'add-01']]);
  update({ more: '', fewer: '' }); expect(root.querySelector('button')).toBeNull(); expect(root.querySelector('.hw-number-field-control')).toBeNull(); expect(root.querySelector('input')!.value).toBe('2'); expect(warnings()).toEqual([]);
});
it('[nf-steps] still follows its form when the buttons appear after the first render', async () => {
  const changed = vi.fn(); const { root, fixture, update } = mount(`<form ngNoForm (submit)="$event.preventDefault()"><hw-number-field label="Seats" required [incrementLabel]="more" [decrementLabel]="fewer" (valueChange)="changed($event)" /></form>`, { changed, more: '', fewer: '' });
  update({ more: 'One more', fewer: 'One fewer' }); const form = root.querySelector('form')!, input = root.querySelector('input')!, submit = () => { form.requestSubmit(); fixture.detectChanges(); };
  submit(); expect(input.getAttribute('aria-invalid')).toBe('true'); type(fixture, input, '7'); expect(input.hasAttribute('aria-invalid')).toBe(false);
  form.reset(); await Promise.resolve(); fixture.detectChanges(); expect(changed.mock.calls).toEqual([[7], [null]]); expect(input.value).toBe('');
  submit(); expect(input.getAttribute('aria-invalid')).toBe('true');
});
it('[nf-step-change] steps by step, reports each change once and fires the native change', () => {
  const changed = vi.fn(), native = vi.fn(); const { input, press, button } = mount(`<hw-number-field label="Rate" [min]="0" [step]="0.1" [value]="0.1" (valueChange)="changed($event)" ${labels} />`, { changed }); input.addEventListener('change', native);
  button('increment').focus(); press('increment'); press('increment'); press('decrement'); expect(changed.mock.calls).toEqual([[0.2], [0.3], [0.2]]); expect(input.value).toBe('0.2'); expect(native).toHaveBeenCalledTimes(3); expect(document.activeElement).toBe(button('increment'));
});
it('[nf-step-empty] starts an empty field from min, or from 0', () => {
  for (const [attributes, expected] of [['[min]="4"', 4], ['', 0]] as const) { const changed = vi.fn(); const { press } = mount(`<hw-number-field label="Seats" ${attributes} (valueChange)="changed($event)" ${labels} />`, { changed }); press('decrement'); expect(changed.mock.calls).toEqual([[expected]]); }
});
it('[nf-step-limit] keeps focus on a button that reaches its limit and marks it unavailable', () => {
  const changed = vi.fn(); const { press, button } = mount(`<hw-number-field label="Seats" [min]="1" [max]="2" [value]="1" (valueChange)="changed($event)" ${labels} />`, { changed });
  expect(button('decrement').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').hasAttribute('aria-disabled')).toBe(false);
  button('increment').focus(); press('increment'); expect(button('increment').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').disabled).toBe(false); expect(document.activeElement).toBe(button('increment'));
  press('increment'); expect(changed.mock.calls).toEqual([[2]]); expect(button('decrement').hasAttribute('aria-disabled')).toBe(false);
});
it('[nf-step-unavailable] disables the buttons with the field and makes them inert when it is read-only', () => {
  const changed = vi.fn(); const { input, press, button, update } = mount(`<fieldset [disabled]="group"><hw-number-field label="Seats" [value]="1" [disabled]="disabled" [readOnly]="readOnly" (valueChange)="changed($event)" ${labels} /></fieldset>`, { changed, group: false, disabled: true, readOnly: false });
  expect([button('decrement').disabled, button('increment').disabled]).toEqual([true, true]);
  update({ disabled: false, readOnly: true }); expect([button('decrement'), button('increment')].map(item => [item.disabled, item.getAttribute('aria-disabled')])).toEqual([[false, 'true'], [false, 'true']]); press('increment');
  update({ readOnly: false, group: true }); button('increment').dispatchEvent(new MouseEvent('click', { bubbles: true })); expect(changed).not.toHaveBeenCalled(); expect(input.value).toBe('1');
});
it('[nf-step-text] renders no buttons and warns once when one name is missing', () => {
  const { root, update } = mount(`<hw-number-field label="Seats" incrementLabel="One more" [hint]="hint" />`, { hint: 'First' }); update({ hint: 'Again' });
  expect(root.querySelector('button')).toBeNull(); expect(root.querySelector('.hw-number-field-control')).toBeNull(); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('decrementLabel');
});
it('[nf-wiring] keeps the label, hint, error, required and invalid state on the input', () => {
  const { root, input } = mount(`<hw-number-field label="Seats" hint="Up to ten" error="Enter a number" required [min]="1" [max]="10" ${labels} />`, {});
  expect(root.querySelector('label')!.htmlFor).toBe(input.id); expect(input.required).toBe(true); expect(input.getAttribute('aria-invalid')).toBe('true'); expect([input.min, input.max]).toEqual(['1', '10']);
  expect(input.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent!.trim())).toEqual(['Up to ten', 'Enter a number']);
});
it('[nf-rtl] keeps the same order and the Arabic names in a right-to-left document', () => {
  const { root, button } = mount(`<div dir="rtl" lang="ar"><hw-number-field label="عدد المقاعد" [value]="2" incrementLabel="زيادة" decrementLabel="إنقاص" /></div>`, {});
  expect([...root.querySelectorAll('button')]).toEqual([button('decrement'), button('increment')]); expect([button('decrement'), button('increment')].map(item => item.getAttribute('aria-label'))).toEqual(['إنقاص', 'زيادة']);
});
