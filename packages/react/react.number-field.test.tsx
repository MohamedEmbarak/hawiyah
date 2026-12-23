import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NumberField } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
async function mount(content: ReactNode) {
  const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); roots.push(root);
  await act(() => root.render(content));
  const input = container.querySelector('input')!, button = (name: 'increment' | 'decrement') => container.querySelector<HTMLButtonElement>(`.hw-number-field-${name}`)!;
  return { container, input, button, render: (next: ReactNode) => act(() => root.render(next)), press: (name: 'increment' | 'decrement') => act(() => button(name).click()) };
}
const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
/** One keystroke: a browser reports '' while the text is not a number yet. */
const type = (input: HTMLInputElement, value: string) => act(() => { native.set!.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); });
const labels = { incrementLabel: 'One more', decrementLabel: 'One fewer' };

it('[nf-empty] holds null while empty or half typed, and reports it once without erasing the text', async () => {
  const changed = vi.fn(), native_ = vi.fn();
  function Host() { const [value, setValue] = useState<number | null>(12); return <NumberField label="Seats" value={value} onChange={native_} onValueChange={next => { changed(next); setValue(next); }} />; }
  const { input } = await mount(<Host />);
  expect(input.value).toBe('12');
  const writes: string[] = [];
  const tracked = Object.getOwnPropertyDescriptor(input, 'value')!;
  Object.defineProperty(input, 'value', { configurable: true, get() { return tracked.get!.call(this); }, set(value: string) { writes.push(value); tracked.set!.call(this, value); } });
  await type(input, ''); expect(changed.mock.calls).toEqual([[null]]);
  // "-" and then "-1e": still no number, so nothing new to report and nothing written over the text.
  await act(() => { input.dispatchEvent(new Event('input', { bubbles: true })); }); expect(changed).toHaveBeenCalledOnce(); expect(writes).toEqual([]);
  await type(input, '-5'); expect(changed.mock.calls).toEqual([[null], [-5]]); expect(writes).toEqual([]); expect(native_).toHaveBeenCalled();
});
it('[nf-empty] an uncontrolled field that was emptied stays empty when it renders again', async () => {
  const changed = vi.fn(), field = (hint: string) => <NumberField label="Seats" hint={hint} defaultValue={3} max={3} {...labels} onValueChange={changed} />;
  const { input, button, render } = await mount(field('One')); const more = () => button('increment').getAttribute('aria-disabled'); expect(more()).toBe('true');
  await type(input, ''); expect(changed.mock.calls).toEqual([[null]]); expect(more()).toBeNull();
  await render(field('Two')); expect(input.value).toBe(''); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-typed] keeps 1.0 while 1.05 is typed', async () => {
  function Host() { const [value, setValue] = useState<number | null>(null); return <NumberField label="Rate" step="any" value={value} onValueChange={setValue} />; }
  const { input } = await mount(<Host />);
  for (const text of ['1', '1.0', '1.05']) { await type(input, text); expect(input.value).toBe(text); }
});
it('[nf-controlled] follows the bound value without a notification, and shows it again when a change is refused', async () => {
  const changed = vi.fn(); const { input, render, press } = await mount(<NumberField label="Seats" value={3} onValueChange={changed} {...labels} />);
  await press('increment'); expect(changed.mock.calls).toEqual([[4]]); expect(input.value).toBe('3');
  await render(<NumberField label="Seats" value={8} onValueChange={changed} {...labels} />); expect(input.value).toBe('8');
  await render(<NumberField label="Seats" value={null} onValueChange={changed} {...labels} />); expect(input.value).toBe(''); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-controlled] shows the bound value again after each refused change, typed or stepped', async () => {
  const changed = vi.fn(); const { input, press, render } = await mount(<NumberField label="Seats" value={3} onValueChange={changed} {...labels} />);
  for (const [value, text, stepped] of [[3, '3', 4], [null, '', 0]] as const) {
    await render(<NumberField label="Seats" value={value} onValueChange={changed} {...labels} />); changed.mockClear();
    await type(input, '5'); expect(input.value).toBe(text); await press('increment'); expect(input.value).toBe(text); await type(input, '7'); expect(input.value).toBe(text);
    expect(changed.mock.calls).toEqual([[5], [stepped], [7]]);
  }
});
it('[nf-reset] reports the default once and submits the value', async () => {
  const changed = vi.fn(); const { container, input, press } = await mount(<form><NumberField label="Seats" name="seats" defaultValue={2} onValueChange={changed} {...labels} /></form>);
  const form = container.querySelector('form')!, submitted = () => new FormData(form).get('seats');
  await press('increment'); expect(submitted()).toBe('3'); changed.mockClear();
  await act(async () => { form.reset(); await Promise.resolve(); }); expect(changed.mock.calls).toEqual([[2]]); expect(input.value).toBe('2'); expect(submitted()).toBe('2');
  await act(async () => { form.reset(); await Promise.resolve(); }); expect(changed).toHaveBeenCalledOnce();
});
it('[nf-steps] renders the two named buttons around the input, and only the input without them', async () => {
  const { container, input, button, render } = await mount(<NumberField label="Seats" size="lg" defaultValue={2} {...labels} />);
  const control = container.querySelector('.hw-number-field-control')!;
  expect([...control.children]).toEqual([button('decrement'), input, button('increment')]);
  expect([button('decrement'), button('increment')].map(item => [item.type, item.getAttribute('aria-label'), item.dataset.variant, item.dataset.size, item.querySelector('[aria-hidden=true]')!.getAttribute('data-icon')])).toEqual([['button', 'One fewer', 'secondary', 'lg', 'minus-sign'], ['button', 'One more', 'secondary', 'lg', 'add-01']]);
  await render(<NumberField label="Seats" size="lg" defaultValue={2} />); expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-number-field-control')).toBeNull(); expect(warnings()).toEqual([]);
});
it('[nf-steps] still follows its form when the buttons appear after the first render', async () => {
  const changed = vi.fn(), content = (steps: boolean) => <form onSubmit={event => event.preventDefault()}><NumberField label="Seats" required onValueChange={changed} {...(steps ? labels : {})} /></form>;
  const { container, render } = await mount(content(false)); await render(content(true));
  const form = container.querySelector('form')!, input = container.querySelector('input')!, submit = () => act(() => form.requestSubmit());
  await submit(); expect(input.getAttribute('aria-invalid')).toBe('true'); await type(input, '7'); expect(input.hasAttribute('aria-invalid')).toBe(false);
  await act(async () => { form.reset(); await Promise.resolve(); }); expect(changed.mock.calls).toEqual([[7], [null]]); expect(input.value).toBe('');
  await submit(); expect(input.getAttribute('aria-invalid')).toBe('true');
});
it('[nf-step-change] steps by step, reports each change once and fires the native change', async () => {
  const changed = vi.fn(), native_ = vi.fn(); const { input, press, button } = await mount(<NumberField label="Rate" min={0} step={0.1} defaultValue={0.1} onChange={native_} onValueChange={changed} {...labels} />);
  button('increment').focus(); await press('increment'); await press('increment'); await press('decrement');
  expect(changed.mock.calls).toEqual([[0.2], [0.3], [0.2]]); expect(input.value).toBe('0.2'); expect(native_).toHaveBeenCalled(); expect(document.activeElement).toBe(button('increment'));
});
it('[nf-step-empty] starts an empty field from min, or from 0', async () => {
  const changed = vi.fn(); const { press, render, input } = await mount(<NumberField key="min" label="Seats" min={4} onValueChange={changed} {...labels} />);
  await press('increment'); expect(changed.mock.calls).toEqual([[4]]); expect(input.value).toBe('4');
  await render(<NumberField key="none" label="Seats" onValueChange={changed} {...labels} />); await press('decrement'); expect(changed).toHaveBeenLastCalledWith(0);
});
it('[nf-step-limit] keeps focus on a button that reaches its limit and marks it unavailable', async () => {
  const changed = vi.fn(); const { press, button } = await mount(<NumberField label="Seats" min={1} max={2} defaultValue={1} onValueChange={changed} {...labels} />);
  expect(button('decrement').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').hasAttribute('aria-disabled')).toBe(false);
  button('increment').focus(); await press('increment'); expect(button('increment').getAttribute('aria-disabled')).toBe('true'); expect(button('increment').disabled).toBe(false); expect(document.activeElement).toBe(button('increment'));
  await press('increment'); expect(changed.mock.calls).toEqual([[2]]); expect(button('decrement').hasAttribute('aria-disabled')).toBe(false);
});
it('[nf-step-unavailable] disables the buttons with the field and makes them inert when it is read-only', async () => {
  const changed = vi.fn(); const { container, press, button, render } = await mount(<NumberField label="Seats" defaultValue={1} disabled onValueChange={changed} {...labels} />);
  expect([button('decrement').disabled, button('increment').disabled]).toEqual([true, true]);
  await render(<NumberField label="Seats" defaultValue={1} readOnly onValueChange={changed} {...labels} />); expect([button('decrement'), button('increment')].map(item => [item.disabled, item.getAttribute('aria-disabled')])).toEqual([[false, 'true'], [false, 'true']]); await press('increment');
  await render(<fieldset disabled><NumberField label="Seats" defaultValue={1} onValueChange={changed} {...labels} /></fieldset>); await act(() => { button('increment').dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  expect(changed).not.toHaveBeenCalled(); expect(container.querySelector('input')!.value).toBe('1');
});
it('[nf-step-text] renders no buttons and warns once when one name is missing', async () => {
  const { container, render } = await mount(<NumberField label="Seats" incrementLabel="One more" />);
  await render(<NumberField label="Seats" incrementLabel="One more" hint="Again" />);
  expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-number-field-control')).toBeNull(); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('decrementLabel');
});
it('[nf-wiring] keeps the label, hint, error, required and invalid state on the input', async () => {
  const { container, input } = await mount(<NumberField label="Seats" hint="Up to ten" error="Enter a number" required min={1} max={10} {...labels} />);
  expect(container.querySelector('label')!.htmlFor).toBe(input.id); expect(input.required).toBe(true); expect(input.getAttribute('aria-invalid')).toBe('true'); expect([input.min, input.max]).toEqual(['1', '10']);
  expect(input.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Up to ten', 'Enter a number']);
});
it('[nf-rtl] keeps the same order and the Arabic names in a right-to-left document', async () => {
  const { container, button } = await mount(<div dir="rtl" lang="ar"><NumberField label="عدد المقاعد" defaultValue={2} incrementLabel="زيادة" decrementLabel="إنقاص" /></div>);
  expect([...container.querySelectorAll('button')]).toEqual([button('decrement'), button('increment')]); expect([button('decrement'), button('increment')].map(item => item.getAttribute('aria-label'))).toEqual(['إنقاص', 'زيادة']);
});
it('[nf-ssr] hydrates the server markup without a mismatch and keeps the buttons working', async () => {
  const application = <NumberField label="Seats" defaultValue={2} min={1} max={3} {...labels} />;
  const container = document.createElement('div'); container.innerHTML = renderToString(application); document.body.append(container);
  const input = container.querySelector('input')!, error = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(input.getAttribute('value')).toBe('2');
  let root!: ReturnType<typeof hydrateRoot>; await act(() => { root = hydrateRoot(container, application); }); roots.push(root);
  await act(() => container.querySelector<HTMLButtonElement>('.hw-number-field-increment')!.click());
  expect(error).not.toHaveBeenCalled(); expect(container.querySelector('input')).toBe(input); expect(input.value).toBe('3');
});
