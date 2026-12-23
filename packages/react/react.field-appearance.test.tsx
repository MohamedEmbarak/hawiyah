import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { DateFields, IdentifierField } from './src/index.js';
import { Combobox, DatePicker, InputGroup, NumberField, PasswordField, PinInput, SearchField, Select, Textarea, TextField } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); });
async function mount(content: ReactNode) { const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); roots.push(root); await act(() => root.render(content)); return { container, render: (next: ReactNode) => act(() => root.render(next)) }; }
type Appearance = { size?: 'sm' | 'md' | 'lg'; variant?: 'outline' | 'filled' };
const dates = { locale: 'en-SA', calendarLabel: 'Choose a date', openLabel: 'Open', closeLabel: 'Close', previousLabel: 'Previous', nextLabel: 'Next', calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', supportedRangeLabel: 'Range', invalidMessage: 'Invalid', unsupportedMessage: 'Unsupported' };
const fields: Record<string, (appearance: Appearance) => ReactNode> = {
  TextField: appearance => <TextField label="Field" {...appearance} />, Textarea: appearance => <Textarea label="Field" {...appearance} />, Select: appearance => <Select label="Field" options={[{ value: 'a', label: 'A' }]} {...appearance} />,
  PasswordField: appearance => <PasswordField label="Field" showLabel="Show" hideLabel="Hide" {...appearance} />, NumberField: appearance => <NumberField label="Field" {...appearance} />, SearchField: appearance => <SearchField label="Field" clearLabel="Clear" searchLabel="Search" showSearchButton {...appearance} />,
  Combobox: appearance => <Combobox label="Field" options={[]} emptyMessage="None" getResultsMessage={String} {...appearance} />, DatePicker: appearance => <DatePicker label="Field" {...dates} {...appearance} />,
  IdentifierField: appearance => <IdentifierField label="Field" format="national-id" invalidMessage="Invalid" {...appearance} />,
};
for (const [name, field] of Object.entries(fields)) it(`[field-appearance] ${name} renders size and variant, defaults included, and no native size`, async () => {
  const { container, render } = await mount(field({})); const control = container.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')!;
  expect([control.dataset.size, control.dataset.variant]).toEqual(['md', 'outline']);
  await render(field({ size: 'sm', variant: 'filled' })); expect([control.dataset.size, control.dataset.variant]).toEqual(['sm', 'filled']); expect(control.hasAttribute('size')).toBe(false); expect(control.hasAttribute('variant')).toBe(false);
});
it('[field-appearance] DateFields writes both on the group and on each of its three inputs', async () => {
  const field = (appearance: Appearance) => <DateFields label="Date" dayLabel="Day" monthLabel="Month" yearLabel="Year" incompleteMessage="Incomplete" invalidMessage="Invalid" name="date" {...appearance} />; const { container, render } = await mount(field({}));
  const looks = () => [...container.querySelectorAll<HTMLElement>('fieldset, input:not([type=hidden])')].map(element => [element.dataset.size, element.dataset.variant].join(' ')); expect(looks()).toEqual(Array(4).fill('md outline'));
  await render(field({ size: 'lg', variant: 'filled' })); expect(looks()).toEqual(Array(4).fill('lg filled')); expect(container.querySelector('[size], [variant], [type=hidden][data-size]')).toBeNull();
});
it('[field-appearance] sizes the buttons inside a field with it, and leaves other controls without the attributes', async () => {
  const { container } = await mount(<><PasswordField label="Password" showLabel="Show" hideLabel="Hide" size="lg" /><SearchField label="Search" clearLabel="Clear" searchLabel="Search" showSearchButton size="lg" /><PinInput label="Code" /></>);
  expect(['.hw-password-toggle', '.hw-search-submit'].map(selector => container.querySelector<HTMLElement>(selector)!.dataset.size)).toEqual(['lg', 'lg']);
  const pin = container.querySelector('.hw-pin-input input, input.hw-pin-input') ?? [...container.querySelectorAll('input')].at(-1)!; expect(pin.hasAttribute('data-size')).toBe(false); expect(pin.hasAttribute('data-variant')).toBe(false);
});
it('[input-group] renders an addon only for the region that has content', async () => {
  const addons = (root: Element) => [...root.querySelector('.hw-input-group')!.children].map(child => child.className === 'hw-input-addon' ? child.textContent : child.localName);
  const { container, render } = await mount(<InputGroup start="SAR" end=".00"><input aria-label="Amount" /></InputGroup>); expect(addons(container)).toEqual(['SAR', 'input', '.00']);
  await render(<InputGroup start={0}><input aria-label="Amount" /></InputGroup>); expect(addons(container)).toEqual(['0', 'input']);
  await render(<InputGroup start={false} end=""><input aria-label="Amount" /></InputGroup>); expect(addons(container)).toEqual(['input']);
});
