import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { birthDate, birthDateMarkup, fieldMarkup } from '../core/test/fixtures/field-markup.js';
import { leaveWindow, press, release } from '../core/test/fixtures/press.js';
import { DateFields, Field, type DateFieldsProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(async () => { for (const root of roots.splice(0)) await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]).split('. ')[0]);

async function mount(node: ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); roots.push(root);
  await act(async () => root.render(node));
  return { host, group: host.querySelector('fieldset')!, form: host.querySelector('form')!, render: (next: ReactNode) => act(async () => root.render(next)) };
}
const input = (part: string) => document.querySelector<HTMLInputElement>(`[data-part=${part}] input`)!;
const texts = () => ['day', 'month', 'year'].map(part => input(part).value);
const write = (element: HTMLInputElement, text: string) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, text); element.dispatchEvent(new Event('input', { bubbles: true })); };
const type = (part: string, text: string) => act(async () => { input(part).focus(); write(input(part), text); });
const typeDate = async (...date: string[]) => { await type('day', date[0]!); await type('month', date[1]!); await type('year', date[2]!); };
const leave = () => act(async () => { (document.activeElement as HTMLElement).blur(); });
const submitted = (form: HTMLFormElement) => new FormData(form).get('dob');
const invalidParts = () => ['day', 'month', 'year'].filter(part => input(part).getAttribute('aria-invalid') === 'true');
const message = () => document.querySelector('.hw-error');

describe('DateFields', () => {
  it('[df-markup] renders the documented markup and names the group and its three inputs', async () => {
    const { group } = await mount(<DateFields {...birthDate} id="dob" name="dob" required hint="مثال: 5 3 1990" />);
    expect(fieldMarkup(group)).toBe(birthDateMarkup);
    expect(['day', 'month', 'year'].map(part => input(part).labels![0]!.textContent)).toEqual(['اليوم', 'الشهر', 'السنة']);
    expect(input('day').hasAttribute('placeholder')).toBe(false); expect(warnings()).toEqual([]);
  });

  it('[df-name] takes its name from aria-label, from a surrounding Field, or from a hidden legend', async () => {
    const { group, render } = await mount(<DateFields {...birthDate} label={undefined} aria-label="تاريخ الإصدار" />);
    expect(group.getAttribute('aria-label')).toBe('تاريخ الإصدار'); expect(group.querySelector('legend')).toBeNull();
    await render(<DateFields {...birthDate} labelHidden />);
    expect(document.querySelector('legend')!.className).toBe('hw-label hw-sr-only');
    await render(<Field label="تاريخ الانتهاء" hint="كما في الوثيقة"><DateFields {...birthDate} label={undefined as never} /></Field>);
    const nested = document.querySelector('fieldset')!;
    expect(document.getElementById(nested.getAttribute('aria-labelledby')!)!.textContent).toBe('تاريخ الانتهاء');
    expect(document.getElementById(nested.getAttribute('aria-describedby')!)!.textContent).toBe('كما في الوثيقة'); expect(warnings()).toEqual([]);
  });

  it('[df-value] reports the ISO date once the three texts are a date, and an empty string once they are none', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><DateFields {...birthDate} name="dob" onValueChange={changed} /></form>);
    await type('day', '5'); await type('month', '3'); await type('year', '199');
    expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('');
    await type('year', '1990'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(submitted(form)).toBe('1990-03-05');
    await type('day', '05'); expect(changed).toHaveBeenCalledTimes(1); expect(texts()).toEqual(['05', '3', '1990']);
    await type('day', '35'); expect(changed.mock.calls).toEqual([['1990-03-05'], ['']]); expect(texts()).toEqual(['35', '3', '1990']); expect(submitted(form)).toBe('');
  });

  it('[df-digits] turns Arabic and Persian digits into Latin digits and keeps the caret', async () => {
    const changed = vi.fn(); await mount(<DateFields {...birthDate} onValueChange={changed} />);
    await typeDate('\u0660\u0665', '\u06f3', '\u0661\u0669\u0669\u0660'); expect(texts()).toEqual(['05', '3', '1990']); expect(changed).toHaveBeenLastCalledWith('1990-03-05');
    await act(async () => { const year = input('year'); year.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(year, '1\u066690'); year.setSelectionRange(2, 2); year.dispatchEvent(new Event('input', { bubbles: true })); });
    expect([input('year').value, input('year').selectionStart]).toEqual(['1690', 2]);
  });

  it('[df-compose] leaves a composed text alone until its composition ends', async () => {
    await mount(<DateFields {...birthDate} />); const day = input('day');
    await act(async () => { day.focus(); day.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); write(day, '\u0661'); }); expect(day.value).toBe('\u0661');
    await act(async () => { day.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); }); expect(day.value).toBe('1');
  });

  it('[df-stay] never moves focus to the next input', async () => {
    await mount(<DateFields {...birthDate} />); await type('day', '12'); expect(document.activeElement).toBe(input('day'));
  });

  it('[df-commit] reports a violation when focus leaves the group, on the input to correct, until the draft changes', async () => {
    const { group } = await mount(<><DateFields {...birthDate} id="dob" hint="مثال" aria-describedby="note" /><p id="note">ملاحظة</p></>);
    await typeDate('31', '2', '1990'); expect(input('day').validationMessage).toBe(birthDate.invalidMessage);
    expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    await act(async () => input('month').focus()); expect(message()).toBeNull();
    await leave();
    expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(message()!.getAttribute('role')).toBe('alert');
    expect(group.getAttribute('aria-describedby')).toBe('note dob-hint dob-error'); expect(group.hasAttribute('aria-invalid')).toBe(false);
    await type('day', ''); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    await leave(); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['day']);
    await type('day', '28'); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
    // The same mistake made again is reported when focus leaves again, not while it is typed.
    await type('day', '31'); await leave(); expect(message()).not.toBeNull(); await type('day', '28'); await type('day', '31'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]);
    await act(async () => { for (const part of ['day', 'month', 'year']) write(input(part), ''); }); await leave(); expect(message()).toBeNull();
  });

  it('[df-press] keeps its message back until a press outside is over, and for a press on the label of another input', async () => {
    const { host } = await mount(<><DateFields {...birthDate} /><button>التالي</button></>); const next = host.querySelector('button')!, label = input('month').labels![0]!;
    await type('day', '31'); await act(async () => press(label)); expect(document.activeElement).toBe(document.body); await act(() => release(label, input('month'))); expect(message()).toBeNull();
    await act(async () => press(next)); expect(message()).toBeNull(); await act(() => release(next)); expect(message()!.textContent).toBe(birthDate.incompleteMessage); expect(invalidParts()).toEqual(['month']);
  });

  it('[df-window] reports nothing when another window takes the focus', async () => {
    await mount(<DateFields {...birthDate} />); await type('day', '31'); const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    await act(async () => { leaveWindow(input('day')); }); expect(message()).toBeNull(); focused.mockRestore(); await leave(); expect(message()).not.toBeNull();
  });

  it('[df-label] a click on the label of a surrounding Field moves focus to the first input', async () => {
    await mount(<Field label="تاريخ الانتهاء"><DateFields {...birthDate} label={undefined} /></Field>);
    await act(async () => document.querySelector('label')!.click()); expect(document.activeElement).toBe(input('day'));
  });

  it('[df-range] reports a date outside min and max with invalidMessage and never submits it', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><DateFields {...birthDate} name="dob" min="1900-01-01" max="2026-10-15" onValueChange={changed} /></form>);
    await typeDate('16', '10', '2026'); await leave();
    expect(message()!.textContent).toBe(birthDate.invalidMessage); expect(invalidParts()).toEqual(['day']); expect(submitted(form)).toBe(''); expect(changed).not.toHaveBeenCalled();
    await type('day', '15'); expect(submitted(form)).toBe('2026-10-15');
  });

  it('[df-controlled] shows the bound value until the application changes it', async () => {
    const changed = vi.fn(); const { render } = await mount(<DateFields {...birthDate} value="1990-03-05" onValueChange={changed} />);
    await type('year', '1991'); expect(changed.mock.calls).toEqual([['1991-03-05']]); expect(texts()).toEqual(['5', '3', '1990']);
    await render(<DateFields {...birthDate} value="2001-12-31" onValueChange={changed} />); expect(texts()).toEqual(['31', '12', '2001']); expect(changed).toHaveBeenCalledTimes(1);
    const Bound = () => { const [date, setDate] = useState(''); return <><DateFields {...birthDate} value={date} onValueChange={setDate} /><output>{date}</output></>; };
    await render(<Bound />); await typeDate('05', '3', '1990'); expect(document.querySelector('output')!.textContent).toBe('1990-03-05'); expect(texts()).toEqual(['05', '3', '1990']);
    await type('year', '199'); expect(document.querySelector('output')!.textContent).toBe(''); expect(texts()).toEqual(['05', '3', '199']);
  });

  it('[df-replace] drops the typed texts once the application gives another value, and reports nothing the reader did not enter', async () => {
    const shared = { ...birthDate, min: '1990-01-01' } as const; const { render } = await mount(<DateFields {...shared} value="" />);
    await typeDate('31', '2', '1990'); await leave(); expect(message()).not.toBeNull();
    await render(<DateFields {...shared} value="1980-01-01" />); expect(texts()).toEqual(['1', '1', '1980']); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('year').validity.customError).toBe(true);
    await render(<DateFields {...shared} value="" />); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(input('day').validity.valid).toBe(true);
  });

  it('[df-calendar] writes a valid value in the new calendar and reports texts that become a date', async () => {
    const changed = vi.fn(); const shared = { ...birthDate, name: 'dob', min: '1900-01-01', onValueChange: changed } as const;
    const { form, render } = await mount(<form><DateFields {...shared} defaultValue="2025-06-26" /></form>); expect(texts()).toEqual(['26', '6', '2025']);
    await render(<form><DateFields {...shared} defaultValue="2025-06-26" calendar="islamic-umalqura" /></form>); expect(texts()).toEqual(['1', '1', '1447']); expect(changed).not.toHaveBeenCalled(); expect(submitted(form)).toBe('2025-06-26');
    await render(<form><DateFields {...shared} defaultValue="2025-06-26" /></form>); await typeDate('2', '1', '1447'); await leave(); expect(message()).not.toBeNull(); expect(changed).toHaveBeenLastCalledWith(''); changed.mockClear();
    await render(<form><DateFields {...shared} defaultValue="2025-06-26" calendar="islamic-umalqura" /></form>);
    expect(texts()).toEqual(['2', '1', '1447']); expect(changed.mock.calls).toEqual([['2025-06-27']]); expect(submitted(form)).toBe('2025-06-27'); expect(message()).toBeNull();
  });

  it('[df-unsupported] names a date outside the Umm al-Qura table, also one the application holds', async () => {
    const { form, render } = await mount(<form><DateFields key="typed" {...birthDate} calendar="islamic-umalqura" name="dob" /></form>);
    await typeDate('1', '1', '1990'); await leave(); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['year']); expect(submitted(form)).toBe('');
    expect([...message()!.querySelectorAll('bdi[dir=ltr]')].map(node => node.textContent)).toEqual(['1924-08-01', '2077-11-16']);
    await render(<form><DateFields key="held" {...birthDate} calendar="islamic-umalqura" name="dob" value="1920-01-01" /></form>);
    expect(texts()).toEqual(['', '', '']); expect(message()!.textContent).toBe(birthDate.unsupportedMessage); expect(invalidParts()).toEqual(['day']); expect(form.checkValidity()).toBe(false);
  });

  it('[df-required] blocks an empty submission with requiredMessage and marks the group after it only', async () => {
    const { form } = await mount(<form><DateFields {...birthDate} name="dob" required /></form>);
    await act(async () => input('day').focus()); await leave(); expect(invalidParts()).toEqual([]); expect(message()).toBeNull();
    let valid = true; await act(async () => { valid = form.checkValidity(); });
    expect(valid).toBe(false); expect(input('day').validationMessage).toBe(birthDate.requiredMessage); expect(invalidParts()).toEqual(['day']); expect(message()!.textContent).toBe(birthDate.requiredMessage);
    await type('day', '5'); expect(invalidParts()).toEqual(['month']); expect(message()!.textContent).toBe(birthDate.incompleteMessage);
    await type('month', '3'); await type('year', '1990'); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(form.checkValidity()).toBe(true);
    await type('day', ''); await act(async () => { form.checkValidity(); }); expect(message()).not.toBeNull(); await act(async () => { form.reset(); }); expect(message()).toBeNull(); expect(invalidParts()).toEqual([]); expect(input('day').validationMessage).toBe(birthDate.requiredMessage);
  });

  it('[df-error] shows the error of the application on the group and before its own message', async () => {
    const { group } = await mount(<DateFields {...birthDate} id="dob" error="التاريخ لا يطابق الهوية." />);
    expect(group.getAttribute('aria-invalid')).toBe('true'); expect(group.getAttribute('aria-describedby')).toBe('dob-error'); expect(message()!.hasAttribute('role')).toBe(false); expect(invalidParts()).toEqual([]);
    await typeDate('31', '2', '1990'); await leave(); expect(document.querySelectorAll('.hw-error')).toHaveLength(1); expect(message()!.textContent).toBe('التاريخ لا يطابق الهوية.'); expect(invalidParts()).toEqual(['day']);
  });

  it('[df-reset] a form reset restores the default and reports it once', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><DateFields {...birthDate} name="dob" defaultValue="1990-03-05" onValueChange={changed} /></form>);
    await type('month', '13'); await leave(); expect(message()).not.toBeNull(); changed.mockClear();
    await act(async () => { form.reset(); }); expect(texts()).toEqual(['5', '3', '1990']); expect(submitted(form)).toBe('1990-03-05'); expect(changed.mock.calls).toEqual([['1990-03-05']]); expect(message()).toBeNull(); expect(form.checkValidity()).toBe(true);
    await act(async () => { form.reset(); }); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[df-reset] clears rejected texts when the default is empty, and reports nothing', async () => {
    const changed = vi.fn(); const { form } = await mount(<form><DateFields {...birthDate} name="dob" onValueChange={changed} /></form>); await type('day', '31'); await type('month', '2'); await leave(); expect(message()).not.toBeNull();
    await act(async () => { form.reset(); }); expect(texts()).toEqual(['', '', '']); expect(message()).toBeNull(); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-form] follows form, readOnly and disabled', async () => {
    const { render } = await mount(<><form id="apply" /><DateFields {...birthDate} name="dob" form="apply" readOnly defaultValue="1990-03-05" /></>); const form = document.querySelector('form')!;
    expect(submitted(form)).toBe('1990-03-05'); expect(['day', 'month', 'year'].every(part => input(part).readOnly && input(part).form === form)).toBe(true);
    await render(<><form id="apply" /><DateFields {...birthDate} name="dob" form="apply" disabled defaultValue="1990-03-05" /></>); expect(submitted(form)).toBeNull(); expect(input('day').matches(':disabled')).toBe(true);
  });

  it('[df-readonly] submits the date a read-only group shows, also outside min and max', async () => {
    const changed = vi.fn(); const { form, render } = await mount(<form><DateFields {...birthDate} name="dob" readOnly min="1990-01-01" defaultValue="1980-01-01" onValueChange={changed} /></form>);
    expect(texts()).toEqual(['1', '1', '1980']); expect(submitted(form)).toBe('1980-01-01'); expect(form.checkValidity()).toBe(true);
    await render(<form><DateFields {...birthDate} name="dob" min="1990-01-01" defaultValue="1980-01-01" onValueChange={changed} /></form>); expect(submitted(form)).toBe(''); expect(form.checkValidity()).toBe(false);
    await type('year', '1981'); await render(<form><DateFields {...birthDate} name="dob" readOnly min="1990-01-01" defaultValue="1980-01-01" onValueChange={changed} /></form>); expect(submitted(form)).toBe(''); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-readonly] reports nothing when the reader passes through a read-only group', async () => {
    const { render } = await mount(<DateFields {...birthDate} />); await type('day', '31'); await render(<DateFields {...birthDate} readOnly />);
    await act(async () => input('day').focus()); await leave(); expect(message()).toBeNull(); expect(texts()).toEqual(['31', '', '']);
  });

  it('[df-ids] keeps its own ids apart from those of a surrounding Field and of a second group', async () => {
    const { host } = await mount(<><Field controlId="dob" label="تاريخ الانتهاء" hint="كما في الوثيقة"><DateFields {...birthDate} label={undefined} hint="مثال" error="خطأ" /></Field><DateFields {...birthDate} hint="مثال" /><DateFields {...birthDate} hint="مثال" /></>);
    const ids = [...host.querySelectorAll('[id]')].map(node => node.id); expect(new Set(ids).size).toBe(ids.length); expect(host.querySelector('fieldset')!.id).toBe('dob');
    expect(host.querySelector('fieldset')!.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['كما في الوثيقة', 'مثال', 'خطأ']);
  });

  it('[df-autofill] splits bday for the Gregorian calendar and accepts three filled inputs', async () => {
    const changed = vi.fn(); const { render } = await mount(<DateFields {...birthDate} autoComplete="bday" onValueChange={changed} />);
    expect(['day', 'month', 'year'].map(part => input(part).autocomplete)).toEqual(['bday-day', 'bday-month', 'bday-year']);
    await act(async () => { write(input('day'), '05'); write(input('month'), '03'); write(input('year'), '1990'); }); expect(changed.mock.calls).toEqual([['1990-03-05']]);
    await render(<DateFields {...birthDate} autoComplete="bday" calendar="islamic-umalqura" />); expect(input('day').hasAttribute('autocomplete')).toBe(false);
  });

  it('[df-refill] accepts a script that fills the three inputs in one go over another date', async () => {
    const changed = vi.fn(); const Bound = () => { const [date, setDate] = useState('1980-01-01'); return <DateFields {...birthDate} name="dob" value={date} onValueChange={next => { changed(next); setDate(next); }} />; };
    const { form } = await mount(<form><Bound /></form>); await act(async () => { write(input('day'), '01'); write(input('month'), '02'); write(input('year'), '2001'); });
    expect(changed).toHaveBeenLastCalledWith('2001-02-01'); expect(texts()).toEqual(['01', '02', '2001']); expect(submitted(form)).toBe('2001-02-01');
    changed.mockClear(); await act(async () => { write(input('day'), '30'); write(input('month'), '02'); write(input('year'), '2002'); }); expect(changed.mock.calls).toEqual([['']]);
  });

  it('[df-text] renders nothing for a missing text, warns once, and still blocks submission', async () => {
    const Missing = DateFields as unknown as (props: Partial<DateFieldsProps>) => ReactNode;
    await mount(<><Missing required defaultValue="" /><Missing required defaultValue="" /></>);
    expect(warnings().sort()).toEqual(['dayLabel', 'incompleteMessage', 'invalidMessage', 'label', 'monthLabel', 'requiredMessage', 'yearLabel'].map(name => `Hawiyah: DateFields requires "${name}"${name === 'requiredMessage' ? ' when required is set' : ''}`));
    expect(document.querySelector('legend')).toBeNull(); expect(document.querySelector('.hw-label')).toBeNull(); expect(input('day').validationMessage).toBe(' ');
    let valid = true; await act(async () => { valid = input('day').checkValidity(); }); expect(valid).toBe(false); expect(input('day').getAttribute('aria-invalid')).toBe('true'); expect(message()).toBeNull();
  });

  it('[df-empty-label] renders no legend for an empty label beside another name', async () => {
    const { group } = await mount(<DateFields {...birthDate} label="" aria-label="تاريخ الإصدار" />); expect(group.querySelector('legend')).toBeNull(); expect(warnings()).toEqual([]);
  });

  it('[df-cleanup] stops following the form after it is removed', async () => {
    const changed = vi.fn(); const { form, render } = await mount(<form><DateFields {...birthDate} onValueChange={changed} /></form>); await typeDate('5', '3', '1990'); changed.mockClear();
    await render(<form />); await act(async () => { form.reset(); }); expect(changed).not.toHaveBeenCalled();
  });

  it('[df-ssr] renders on the server and hydrates without a mismatch', async () => {
    const node = <div dir="rtl"><DateFields {...birthDate} name="dob" required calendar="islamic-umalqura" defaultValue="2025-06-26" hint="مثال" autoComplete="bday" /></div>;
    const html = renderToString(node); expect(html).toContain('value="1447"'); expect(html).toContain('value="2025-06-26"');
    const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); const server = [...host.querySelectorAll('*')]; const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => { roots.push(hydrateRoot(host, node)); });
    expect(error).not.toHaveBeenCalled(); expect([...host.querySelectorAll('*')].every((element, index) => element === server[index])).toBe(true); error.mockRestore();
    await type('day', '2'); expect(host.querySelector<HTMLInputElement>('[type=hidden]')!.value).toBe('2025-06-27');
  });
});
