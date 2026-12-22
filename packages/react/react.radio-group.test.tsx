import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Field, RadioGroup } from './src/index.js';
import type { RadioGroupProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const options = [
  { value: 'post', label: 'بالبريد', description: 'يصل خلال خمسة أيام عمل' },
  { value: 'branch', label: 'من الفرع' },
  { value: 'courier', label: 'مع مندوب', disabled: true },
];
let container: HTMLDivElement; let root: Root | undefined; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
async function render(node: ReactNode) { root ??= createRoot(container); await act(async () => root!.render(node)); }
const group = () => container.querySelector('fieldset')!;
const radios = () => [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')];
const checked = () => radios().filter(radio => radio.checked).map(radio => radio.value);
const click = async (index: number) => { await act(async () => { radios()[index]!.click(); }); };
const form = () => container.querySelector('form')!;
const submitted = () => [...new FormData(form()).entries()].map(([name, value]) => `${name}=${String(value)}`);
const reset = async () => { await act(async () => { form().reset(); }); };
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const ofGroup = (props: Partial<RadioGroupProps> = {}) => <RadioGroup label="طريقة الاستلام" name="delivery" options={options} {...props as object} />;

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; container.remove(); vi.restoreAllMocks(); });

it('[rg-markup] renders the documented fieldset with Arabic text in a right-to-left page', async () => {
  await render(<div dir="rtl">{ofGroup({ id: 'delivery', defaultValue: 'branch', required: true, hint: 'اختر طريقة واحدة', error: 'اختر طريقة الاستلام', className: 'extra' })}</div>);
  const input = (index: number, extra: string) => `id="delivery-${index}" name="delivery" ${extra}`;
  expect(markup(group())).toBe('<fieldset aria-describedby="delivery-hint delivery-error" aria-invalid="true" class="hw-field hw-radio-group extra" data-orientation="vertical" id="delivery">'
    + '<legend class="hw-label">طريقة الاستلام<span aria-hidden="true" class="hw-required-marker"> *</span></legend><div class="hw-choice-list">'
    + `<label class="hw-choice" for="delivery-0"><input aria-describedby="delivery-0-description" aria-labelledby="delivery-0-label" class="hw-radio" ${input(0, 'required="" type="radio" value="post"')}></input><span id="delivery-0-label">بالبريد</span><span class="hw-choice-description" id="delivery-0-description">يصل خلال خمسة أيام عمل</span></label>`
    + `<label class="hw-choice" for="delivery-1"><input checked="" class="hw-radio" ${input(1, 'required="" type="radio" value="branch"')}></input>من الفرع</label>`
    + `<label class="hw-choice" for="delivery-2"><input class="hw-radio" disabled="" ${input(2, 'required="" type="radio" value="courier"')}></input>مع مندوب</label></div>`
    + '<p class="hw-hint" id="delivery-hint">اختر طريقة واحدة</p><p class="hw-error" id="delivery-error">اختر طريقة الاستلام</p></fieldset>');
  expect(group().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(group().hasAttribute('dir')).toBe(false); expect(warnings()).toEqual([]);
});
it('[rg-orientation] writes the orientation and hides the legend visually on request', async () => {
  await render(ofGroup({ orientation: 'horizontal', labelHidden: true }));
  expect(group().dataset.orientation).toBe('horizontal'); expect(group().firstElementChild!.className).toBe('hw-label hw-sr-only'); expect(group().firstElementChild!.textContent).toBe('طريقة الاستلام');
});
it('[rg-name-attribute] an aria-label or aria-labelledby names the group: no legend and no warning', async () => {
  await render(<><h2 id="heading">Delivery</h2><RadioGroup aria-label="Delivery" options={options} /><RadioGroup aria-labelledby="heading" options={options} /></>);
  const groups = [...container.querySelectorAll('fieldset')];
  expect(groups.map(item => item.querySelector('legend'))).toEqual([null, null]); expect(groups[0]!.getAttribute('aria-label')).toBe('Delivery'); expect(groups[1]!.getAttribute('aria-labelledby')).toBe('heading'); expect(warnings()).toEqual([]);
});
it('[rg-missing-label] a missing label renders no legend and warns once', async () => {
  const props = { options } as unknown as RadioGroupProps;
  await render(<><RadioGroup {...props} /><RadioGroup {...props} label="  " /></>);
  expect(container.querySelector('legend')).toBeNull(); expect(container.querySelector('fieldset[aria-label], fieldset[aria-labelledby]')).toBeNull();
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: RadioGroup requires "label"']);
});
it('[rg-choose] a click chooses one option and reports it once', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ onValueChange })}</form>);
  expect(checked()).toEqual([]); expect(submitted()).toEqual([]);
  await click(0); expect(checked()).toEqual(['post']); await click(1); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await click(1); await click(2);
  expect(onValueChange.mock.calls).toEqual([['post'], ['branch']]);
});
it('[rg-keyboard] leaves the arrow keys and Space to the native radios, which share a generated name', async () => {
  await render(<><RadioGroup label="A" options={options} /><RadioGroup label="B" options={options} /></>);
  const names = [...container.querySelectorAll('fieldset')].map(item => new Set([...item.querySelectorAll('input')].map(input => input.name)));
  expect(names.map(set => set.size)).toEqual([1, 1]); expect([...names[0]!][0]).toBeTruthy(); expect([...names[0]!][0]).not.toBe([...names[1]!][0]);
  for (const key of ['ArrowDown', 'ArrowLeft', ' ']) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(event); expect(event.defaultPrevented).toBe(false); }
  expect(container.querySelector('[role], [tabindex]')).toBeNull();
});
it('[rg-name-empty] an empty name is no name: the radios still form one group', async () => {
  await render(ofGroup({ id: 'delivery', name: '' })); expect(radios().map(radio => radio.name)).toEqual(['delivery', 'delivery', 'delivery']);
});
it('[rg-controlled] shows the value of the application until it changes', async () => {
  const onValueChange = vi.fn(); const view = (value: string) => ofGroup({ value, onValueChange });
  await render(<form>{view('post')}</form>); await click(1);
  expect(onValueChange.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['post']);
  await render(<form>{view('branch')}</form>); expect(checked()).toEqual(['branch']); expect(onValueChange).toHaveBeenCalledTimes(1);
  await render(<form>{view('')}</form>); expect(checked()).toEqual([]);
});
it('[rg-form] the native radios carry form, required and disabled', async () => {
  await render(<><form id="outer" />{ofGroup({ form: 'outer', required: true, defaultValue: 'post' })}</>);
  expect(radios().every(radio => radio.form === form() && radio.required)).toBe(true); expect(group().hasAttribute('form')).toBe(false); expect(submitted()).toEqual(['delivery=post']);
  await render(<><form id="outer" />{ofGroup({ form: 'outer', disabled: true })}</>);
  expect(group().disabled).toBe(true); expect(radios().every(radio => radio.disabled)).toBe(true); expect(submitted()).toEqual([]);
});
it('[rg-reset] a form reset restores the default and reports it once', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ defaultValue: 'branch', onValueChange })}</form>);
  await reset(); expect(onValueChange).not.toHaveBeenCalled(); expect(checked()).toEqual(['branch']);
  await click(0); onValueChange.mockClear(); await reset();
  expect(onValueChange.mock.calls).toEqual([['branch']]); expect(checked()).toEqual(['branch']); expect(submitted()).toEqual(['delivery=branch']);
  await reset(); expect(onValueChange).toHaveBeenCalledTimes(1);
});
it('[rg-reset-controlled] after a reset the group shows the value the application keeps', async () => {
  const onValueChange = vi.fn();
  await render(<form>{ofGroup({ value: 'post', onValueChange })}</form>); await reset();
  expect(onValueChange.mock.calls).toEqual([['']]); expect(checked()).toEqual(['post']); expect(submitted()).toEqual(['delivery=post']);
});
it('[rg-invalid] a failed submission marks the fieldset until the value is valid or the form resets', async () => {
  await render(<form>{ofGroup({ required: true })}</form>);
  expect(group().hasAttribute('aria-invalid')).toBe(false);
  await act(async () => { form().requestSubmit(); }); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(container.querySelector('.hw-error')).toBeNull();
  await click(1); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await reset(); await act(async () => { form().requestSubmit(); }); expect(group().getAttribute('aria-invalid')).toBe('true');
  await reset(); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-controlled] stays invalid while the application keeps the empty value, and clears when it sets one', async () => {
  const view = (value: string) => <form>{ofGroup({ required: true, value })}</form>;
  await render(view('')); await act(async () => { form().requestSubmit(); }); await click(1);
  expect(checked()).toEqual([]); expect(group().getAttribute('aria-invalid')).toBe('true');
  await render(view('branch')); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-invalid-disabled] a group that is disabled after a failed submission is no longer invalid', async () => {
  const view = (disabled: boolean) => <form>{ofGroup({ required: true, disabled })}</form>;
  await render(view(false)); await act(async () => { form().requestSubmit(); }); expect(group().getAttribute('aria-invalid')).toBe('true');
  await render(view(true)); expect(group().hasAttribute('aria-invalid')).toBe(false); await render(view(false)); expect(group().hasAttribute('aria-invalid')).toBe(false);
});
it('[rg-describe] joins the ids of the application, the hint and the error, in that order', async () => {
  await render(<><p id="note">Note</p>{ofGroup({ id: 'g', 'aria-describedby': 'note', hint: 'Hint' })}</>);
  expect(group().getAttribute('aria-describedby')).toBe('note g-hint'); expect(group().hasAttribute('aria-invalid')).toBe(false);
  await render(<><p id="note">Note</p>{ofGroup({ id: 'g', 'aria-describedby': 'note', hint: 'Hint', error: 'Error' })}</>);
  expect(group().getAttribute('aria-describedby')).toBe('note g-hint g-error'); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(container.querySelector('.hw-error')!.hasAttribute('role')).toBe(false);
});
it('[rg-readonly] a read-only group keeps its value in the form and refuses pointer and keyboard, then edits again', async () => {
  const onValueChange = vi.fn(); const view = (readOnly: boolean) => <form>{ofGroup({ defaultValue: 'post', readOnly, onValueChange })}</form>;
  await render(view(true)); expect(radios().every(radio => radio.readOnly && radio.getAttribute('aria-disabled') === 'true')).toBe(true); expect(radios()[0]!.disabled).toBe(false);
  await click(1); expect(checked()).toEqual(['post']); expect(onValueChange).not.toHaveBeenCalled(); expect(submitted()).toEqual(['delivery=post']);
  const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); radios()[0]!.dispatchEvent(arrow); expect(arrow.defaultPrevented).toBe(true);
  await render(view(false)); await click(1); expect(checked()).toEqual(['branch']); expect(onValueChange.mock.calls).toEqual([['branch']]);
});
it('[rg-field] a surrounding Field gives the id, the name, the descriptions, required and the invalid state', async () => {
  const props = { options, hint: 'Own hint' } as unknown as RadioGroupProps;
  await render(<Field controlId="city" label="City" hint="Field hint" error="Choose a city" required><RadioGroup {...props} /></Field>);
  expect(group().id).toBe('city'); expect(group().getAttribute('aria-labelledby')).toBe('city-label'); expect(container.querySelector('legend')).toBeNull(); expect(group().getAttribute('aria-invalid')).toBe('true'); expect(radios().every(radio => radio.required)).toBe(true);
  const described = group().getAttribute('aria-describedby')!.split(' ');
  expect(described.map(id => document.getElementById(id)!.textContent)).toEqual(['Field hint', 'Choose a city', 'Own hint']);
  const ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(new Set(ids).size).toBe(ids.length); expect(warnings()).toEqual([]);
});
it('[rg-native] passes native attributes and the ref to the fieldset', async () => {
  const ref = vi.fn(); await render(ofGroup({ ref, 'data-testid': 'delivery', title: 'Delivery' } as Partial<RadioGroupProps>));
  expect(ref).toHaveBeenLastCalledWith(group()); expect(group().dataset.testid).toBe('delivery'); expect(group().title).toBe('Delivery');
});
it('[rg-cleanup] an unmounted group no longer follows the form', async () => {
  const onValueChange = vi.fn(); const outer = document.createElement('form'); outer.id = 'kept'; document.body.append(outer);
  await render(<StrictMode>{ofGroup({ form: 'kept', onValueChange })}</StrictMode>); await click(0); await act(async () => root!.unmount()); root = undefined; onValueChange.mockClear();
  outer.reset(); await Promise.resolve(); await Promise.resolve(); expect(onValueChange).not.toHaveBeenCalled(); outer.remove();
});
it('[rg-ssr] renders on the server and hydrates without a mismatch, with the same ids and a working group', async () => {
  function Application() { const [value, setValue] = useState('post'); return <form><RadioGroup label="Delivery" name="delivery" hint="Hint" options={options} value={value} onValueChange={setValue} /><RadioGroup label="Other" options={options} defaultValue="branch" required /><output>{value}</output></form>; }
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined); const recoverable = vi.fn();
  container.innerHTML = renderToString(<StrictMode><Application /></StrictMode>);
  const before = radios(), ids = [...container.querySelectorAll('[id]')].map(element => element.id); expect(before.filter(radio => radio.checked).map(radio => radio.value)).toEqual(['post', 'branch']);
  await act(async () => { root = hydrateRoot(container, <StrictMode><Application /></StrictMode>, { onRecoverableError: recoverable }); });
  expect(radios()).toEqual(before); expect([...container.querySelectorAll('[id]')].map(element => element.id)).toEqual(ids); expect(error).not.toHaveBeenCalled(); expect(recoverable).not.toHaveBeenCalled();
  await click(1); expect(container.querySelector('output')!.textContent).toBe('branch');
});
