// @vitest-environment jsdom
import { act, useState } from 'react';
import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeAll, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { Accordion, Calendar, Carousel, Collapsible, DatePicker, Menu, Pagination, Popover, ToggleGroup } from './src/index.js';
import type { AccordionItem, AccordionProps, CalendarProps, CarouselProps, DatePickerProps, MenuItem, ToggleGroupProps } from './src/index.js';

// React fixtures of the cross-adapter state names, triggers and panels (the same ids in every adapter's state-names test).
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); } });
});
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.useRealTimers(); vi.restoreAllMocks(); });
const warnings = (name: string) => warn.mock.calls.filter(([message]: unknown[]) => String(message).includes(`"${name}"`)).length;
const render = (node: ReactNode) => act(async () => root.render(node));
const click = (selector: string, index = 0) => act(async () => container.querySelectorAll<HTMLElement>(selector)[index]!.click());
const key = (name: string) => act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
const open = () => Array.from(container.querySelectorAll('details'), item => item.open);

describe('carousel index', () => {
  const texts = { label: 'News', previousLabel: 'Previous', nextLabel: 'Next', indicatorsLabel: 'Slides', emptyLabel: 'No slides', getSlideLabel: (position: number, total: number) => `${position} of ${total}` };
  it('[INDEX-01] every change of the index is reported once; a controlled index waits for the application', async () => {
    const changed = vi.fn(); await render(<Carousel {...texts} slides={['A', 'B', 'C']} index={0} onIndexChange={changed} />);
    await click('[data-hw-next]'); expect(changed.mock.calls).toEqual([[1]]); expect(container.querySelector('.hw-carousel-status')!.textContent).toBe('1 of 3');
    await render(<Carousel {...texts} slides={['A', 'B', 'C']} index={2} onIndexChange={changed} />); expect(changed).toHaveBeenCalledOnce(); expect(container.querySelector('.hw-carousel-status')!.textContent).toBe('3 of 3');
  });
  it('[INDEX-02] the carousel stops at the ends unless loop is set', async () => {
    const changed = vi.fn(); await render(<Carousel key="a" {...texts} slides={['A', 'B']} defaultIndex={1} onIndexChange={changed} />);
    await click('[data-hw-next]'); expect(changed).not.toHaveBeenCalled();
    await render(<Carousel key="b" {...texts} slides={['A', 'B']} defaultIndex={1} loop onIndexChange={changed} />); await click('[data-hw-next]'); expect(changed.mock.calls).toEqual([[0]]);
  });
});

describe('collapsible and pagination names', () => {
  it('[OPEN-01] the disclosure has open, the pagination has page; each change is reported once', async () => {
    const opened = vi.fn(); const paged = vi.fn();
    await render(<><Collapsible label="More" defaultOpen onOpenChange={opened}>Body</Collapsible><Pagination label="Pages" previousLabel="Previous" nextLabel="Next" getPageLabel={String} getGapLabel={(start, end) => `${start} to ${end}`} jumpLabel="Page" goLabel="Go" totalPages={5} defaultPage={2} onPageChange={paged} /></>);
    expect(open()).toEqual([true]); expect(opened).not.toHaveBeenCalled(); expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('2');
    await click('[data-hw-page="3"]'); expect(paged.mock.calls).toEqual([[3]]);
  });
});

describe('accordion expanded', () => {
  const items: AccordionItem[] = [{ value: 'a', title: 'A', content: 'Alpha', open: true }, { value: 'b', title: 'B', content: 'Beta' }, { value: 'c', title: 'C', content: 'Gamma' }];
  it('[EXPANDED-01] independent items share one list of open values', async () => {
    const changed = vi.fn(); await render(<Accordion items={items} onExpandedChange={changed} />); expect(open()).toEqual([true, false, false]);
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['a', 'b']]]); expect(open()).toEqual([true, true, false]);
    await click('summary', 0); expect(changed).toHaveBeenLastCalledWith(['b']); expect(changed).toHaveBeenCalledTimes(2);
  });
  it('[EXPANDED-02] exclusive: opening an item reports once, with the one open item', async () => {
    const changed = vi.fn(); await render(<Accordion exclusive items={items} onExpandedChange={changed} />);
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['b']]]); expect(open()).toEqual([false, true, false]);
    await click('summary', 1); expect(changed).toHaveBeenLastCalledWith([]); expect(open()).toEqual([false, false, false]);
  });
  it('[EXPANDED-03] the toggle events of the browser cause no second report', async () => {
    const changed = vi.fn(); await render(<Accordion exclusive items={items} onExpandedChange={changed} />); await click('summary', 1);
    for (const details of container.querySelectorAll('details')) await act(async () => { details.dispatchEvent(new Event('toggle')); });
    expect(changed).toHaveBeenCalledOnce(); expect(open()).toEqual([false, true, false]);
  });
  it('[EXPANDED-04] expanded is controlled, defaultExpanded initial; both win over item.open and neither reports', async () => {
    const changed = vi.fn(); await render(<Accordion key="a" items={items} expanded={['b']} onExpandedChange={changed} />); expect(open()).toEqual([false, true, false]);
    await click('summary', 2); expect(changed.mock.calls).toEqual([[['b', 'c']]]); expect(open()).toEqual([false, true, false]);
    await render(<Accordion key="a" items={items} expanded={['c']} onExpandedChange={changed} />); expect(open()).toEqual([false, false, true]); expect(changed).toHaveBeenCalledOnce();
    await render(<Accordion key="b" items={items} defaultExpanded={[]} onExpandedChange={changed} />); expect(open()).toEqual([false, false, false]); expect(changed).toHaveBeenCalledOnce();
  });
  it('[EXPANDED-05] an item that the browser opens (find in page) is reported', async () => {
    const changed = vi.fn(); await render(<Accordion items={items} onExpandedChange={changed} />); const details = container.querySelectorAll('details')[2]!;
    await act(async () => { details.open = true; details.dispatchEvent(new Event('toggle')); }); expect(changed.mock.calls).toEqual([[['a', 'c']]]); expect(details.open).toBe(true);
  });
  it('[EXPANDED-06] the items show the values that the application keeps of a change', async () => {
    const changed = vi.fn(); const Limited = () => { const [expanded, setExpanded] = useState(['a']); return <Accordion items={items} expanded={expanded} onExpandedChange={next => { changed(next); if (next.length === 1 || next.length === 2) setExpanded(next); }} />; };
    await render(<Limited />); await click('summary', 1); expect(open()).toEqual([true, true, false]); await click('summary', 2); expect(changed).toHaveBeenLastCalledWith(['a', 'b', 'c']); expect(open()).toEqual([true, true, false]);
    await click('summary', 2); expect(changed).toHaveBeenCalledTimes(3); await click('summary', 0); await click('summary', 1); expect(changed).toHaveBeenLastCalledWith([]); expect(open()).toEqual([false, true, false]);
  });
  it('[EXPANDED-07] an item that arrives open is open, until the reader has opened or closed one', async () => {
    const changed = vi.fn(); await render(<Accordion items={[]} onExpandedChange={changed} />); await render(<Accordion items={items} onExpandedChange={changed} />); expect(open()).toEqual([true, false, false]); expect(changed).not.toHaveBeenCalled();
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['a', 'b']]]); await render(<Accordion items={[...items, { value: 'd', title: 'D', content: 'Delta', open: true }]} onExpandedChange={changed} />); expect(open()).toEqual([true, true, false, false]); expect(changed).toHaveBeenCalledOnce();
  });
  it('[EXPANDED-08] two items opened in one task are both open and both reported', async () => {
    const changed = vi.fn(); await render(<Accordion items={items} onExpandedChange={changed} />); await act(async () => { for (const summary of [...container.querySelectorAll('summary')].slice(1)) summary.click(); });
    expect(changed.mock.calls).toEqual([[['a', 'b']], [['a', 'b', 'c']]]); expect(open()).toEqual([true, true, true]);
  });
});

describe('calendar month', () => {
  const texts = { locale: 'en-GB', label: 'Date', previousLabel: 'Previous', nextLabel: 'Next' };
  const day = (date: string) => container.querySelector<HTMLButtonElement>(`button.hw-calendar-day[data-date="${date}"]`)!;
  const [previous, next] = ['Previous', 'Next'].map(name => `button[aria-label="${name}"]`) as [string, string];
  it('[MONTH-01] browsing reports each new month once; a move inside the month reports none', async () => {
    const month = vi.fn(); await render(<Calendar {...texts} defaultValue="2026-10-30" onMonthChange={month} />);
    await click(next); expect(month.mock.calls).toEqual([['2026-11-01']]); await click(previous); expect(month).toHaveBeenLastCalledWith('2026-10-01'); month.mockClear();
    await act(async () => day('2026-10-30').focus()); await key('ArrowRight'); expect(month).not.toHaveBeenCalled(); await key('ArrowRight'); expect(month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-02] choosing a day of the shown month reports the value only; an outside day reports both', async () => {
    const month = vi.fn(); const value = vi.fn(); await render(<Calendar {...texts} defaultValue="2026-10-28" onValueChange={value} onMonthChange={month} />);
    await act(async () => day('2026-10-15').click()); expect(value.mock.calls).toEqual([['2026-10-15']]); expect(month).not.toHaveBeenCalled();
    await act(async () => day('2026-11-01').click()); expect(value).toHaveBeenLastCalledWith('2026-11-01'); expect(month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-03] a value or a month that the application writes reports nothing; a controlled month waits', async () => {
    const month = vi.fn(); await render(<Calendar key="a" {...texts} value="2026-10-28" onMonthChange={month} />); await render(<Calendar key="a" {...texts} value="2027-01-05" onMonthChange={month} />);
    expect(day('2027-01-05')).not.toBeNull(); expect(month).not.toHaveBeenCalled();
    await render(<Calendar key="b" {...texts} month="2026-05-01" onMonthChange={month} />); await click(next); expect(month.mock.calls).toEqual([['2026-06-01']]); expect(day('2026-05-15').classList.contains('hw-calendar-day')).toBe(true);
    expect(day('2026-06-20')).toBeNull(); await render(<Calendar key="b" {...texts} month="2026-06-01" onMonthChange={month} />); expect(day('2026-06-20')).not.toBeNull(); expect(month).toHaveBeenCalledOnce();
  });
  const reset = () => act(async () => { container.querySelector('form')!.reset(); await Promise.resolve(); });
  it('[MONTH-04] defaultMonth is the first month and the month a reset returns to', async () => {
    const month = vi.fn(); await render(<form><Calendar {...texts} name="date" defaultMonth="2026-05-01" onMonthChange={month} /></form>); expect(day('2026-05-20')).not.toBeNull(); expect(month).not.toHaveBeenCalled();
    await click(next); expect(day('2026-06-20')).not.toBeNull(); await reset(); expect(day('2026-05-20')).not.toBeNull(); expect(month.mock.calls).toEqual([['2026-06-01'], ['2026-05-01']]);
  });
  it('[MONTH-05] a reset shows the first month again and reports it once: the given one, else the one of a default value inside min and max, else the one of today', async () => {
    vi.setSystemTime('2026-12-15T12:00:00Z'); const heading = () => container.querySelector('h3')!.textContent;
    const Bound = (props: Partial<CalendarProps>) => { const [value, setValue] = useState('2026-10-28'); return <Calendar {...texts} {...props as object} value={value} onValueChange={setValue} />; };
    for (const [index, [first, reported, Component, props]] of ([
      ['May 2026', '2026-05-01', Calendar, { defaultMonth: '2026-05-01', defaultValue: '2026-10-28' }], ['May 2026', '2026-05-01', Bound, { defaultMonth: '2026-05-01', defaultValue: '2026-10-28' }],
      ['October 2026', '2026-10-28', Calendar, { defaultValue: '2026-10-28' }], ['December 2026', '2026-12-01', Calendar, { defaultValue: '2030-01-15', max: '2027-06-30' }], ['December 2026', '2026-12-01', Calendar, {}],
    ] as const).entries()) {
      const month = vi.fn(); await render(<form key={index}><Component {...texts} {...props} name="date" onMonthChange={month} /></form>); expect(heading()).toBe(first); await click(next); await click('.hw-calendar-day:not([data-outside])', 9); expect(month).toHaveBeenCalledOnce();
      await reset(); expect(heading()).toBe(first); expect(month.mock.calls.slice(1)).toEqual([[reported]]); await reset(); expect(month).toHaveBeenCalledTimes(2);
    }
  });
});

describe('date picker calendar', () => {
  const texts = { locale: 'en-GB', label: 'Date', calendarLabel: 'Choose a date', openLabel: 'Open calendar', closeLabel: 'Close calendar', previousLabel: 'Previous', nextLabel: 'Next', supportedRangeLabel: 'Range', invalidMessage: 'Invalid', unsupportedMessage: 'Unsupported' };
  const system = { calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri' };
  const checked = () => container.querySelector<HTMLInputElement>('.hw-calendar-switch input:checked')!.value;
  it('[SWITCH-01] calendarSwitchable=false renders no switch and asks for none of its texts', async () => {
    await render(<DatePicker {...texts} calendarSwitchable={false} defaultCalendar="islamic-umalqura" />); await click('button[aria-label="Open calendar"]');
    expect(container.querySelector('.hw-calendar-options, .hw-calendar-switch')).toBeNull(); expect(warnings('calendarSystemLabel') + warnings('gregorianLabel') + warnings('hijriLabel')).toBe(0);
  });
  it('[SWITCH-02] calendar is controlled, defaultCalendar initial; a change is reported once', async () => {
    const changed = vi.fn(); await render(<DatePicker key="a" {...texts} {...system} defaultCalendar="islamic-umalqura" onCalendarChange={changed} />); await click('button[aria-label="Open calendar"]'); expect(checked()).toBe('islamic-umalqura');
    await click('.hw-calendar-switch input[value="gregory"]'); expect(changed.mock.calls).toEqual([['gregory']]); expect(checked()).toBe('gregory');
    await render(<DatePicker key="b" {...texts} {...system} calendar="gregory" onCalendarChange={changed} />); await click('button[aria-label="Open calendar"]'); await click('.hw-calendar-switch input[value="islamic-umalqura"]');
    expect(changed).toHaveBeenLastCalledWith('islamic-umalqura'); expect(checked()).toBe('gregory');
  });
});

describe('popover and menu', () => {
  const items: MenuItem[] = [{ value: 'edit', label: 'Edit' }, { value: 'remove', label: 'Remove' }];
  const popover = (props = {}) => <Popover label="Help" trigger={<button type="button">Help</button>} {...props}>Text</Popover>;
  it('[ACTION-01] a menu item reports through onAction only', async () => {
    const action = vi.fn(); await render(<Menu label="Actions" items={items} trigger={<button type="button">Actions</button>} onAction={action} />);
    await click('button'); await click('[role="menuitem"]', 1); expect(action.mock.calls).toEqual([['remove']]); expectTypeOf<MenuItem>().not.toHaveProperty('onSelect');
  });
  it('[TRIGGER-01] the application element is the trigger: it carries the state and takes focus back', async () => {
    await render(popover()); const trigger = container.querySelector<HTMLButtonElement>('button')!; const panel = container.querySelector<HTMLElement>('.hw-popover-panel')!;
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id); expect(trigger.getAttribute('aria-expanded')).toBe('false'); await click('button'); expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await act(async () => { panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); expect(panel.hidden).toBe(true); expect(document.activeElement).toBe(trigger);
  });
  it('[TRIGGER-07] a disabled popover or menu stays closed on an element that ignores the disabled attribute', async () => {
    const changed = vi.fn(); const trigger = <span role="button" tabIndex={0} /> as ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
    await render(<><Popover label="Help" disabled trigger={trigger} onOpenChange={changed}>Text</Popover><Menu label="Actions" disabled items={items} trigger={trigger} onOpenChange={changed} /></>);
    await click('[role="button"]', 0); await click('[role="button"]', 1); expect(changed).not.toHaveBeenCalled(); expect(Array.from(container.querySelectorAll('[role="button"]'), item => item.getAttribute('aria-expanded'))).toEqual(['false', 'false']);
  });
  it('[TRIGGER-08] a click focuses the trigger of a popup, so that Escape closes it in browsers that do not focus a clicked button', async () => {
    await render(<>{popover()}<Menu label="Actions" items={items} trigger={<button type="button">Actions</button>} /></>); const [help, actions] = container.querySelectorAll<HTMLElement>('button[aria-expanded]');
    expect(document.activeElement).toBe(document.body); await act(async () => { help!.click(); }); expect(document.activeElement).toBe(help); expect(help!.getAttribute('aria-expanded')).toBe('true');
    await act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); expect(help!.getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(help);
    await act(async () => { actions!.click(); }); expect(document.activeElement!.getAttribute('role')).toBe('menuitem'); await act(async () => { actions!.click(); }); expect(document.activeElement).toBe(actions);
  });
  it('[PANEL-01] align is written to data-align, start by default', async () => {
    await render(<>{popover()}{popover({ align: 'end' })}<Menu label="Actions" items={items} align="end" trigger={<button type="button">Actions</button>} /></>);
    expect(Array.from(container.querySelectorAll<HTMLElement>('.hw-popover, .hw-menu'), item => item.dataset.align)).toEqual(['start', 'end', 'end']);
  });
  it('[PANEL-02] an open panel beyond the viewport is shifted back; closing removes the shift', async () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320); await render(popover()); const panel = container.querySelector<HTMLElement>('.hw-popover-panel')!; panel.getBoundingClientRect = () => ({ width: 288 }) as DOMRect; panel.parentElement!.getBoundingClientRect = () => ({ left: 100, right: 180 }) as DOMRect;
    await click('button'); expect(panel.style.getPropertyValue('--hw-panel-shift')).toBe('-76px'); await click('button'); expect(panel.hasAttribute('style')).toBe(false);
  });
});

describe('required multiple toggle group', () => {
  const texts = { label: 'Channels', name: 'channel', options: [{ value: 'sms', label: 'SMS' }, { value: 'mail', label: 'Email' }] };
  const form = () => container.querySelector('form')!; const group = () => container.querySelector<HTMLElement>('.hw-toggle-group')!; const input = () => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const check = async () => { let valid = false; await act(async () => { valid = form().checkValidity(); }); return valid; };
  it('[GROUP-01] an empty group blocks submission with the message, is aria-invalid after the attempt and valid again after a choice', async () => {
    await render(<form><ToggleGroup {...texts} multiple required requiredMessage="Choose at least one channel." /></form>); expect(group().hasAttribute('aria-invalid')).toBe(false);
    expect(await check()).toBe(false); expect(input().validationMessage).toBe('Choose at least one channel.'); expect(group().getAttribute('aria-invalid')).toBe('true');
    await click('button', 1); expect(await check()).toBe(true); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(new FormData(form()).getAll('channel')).toEqual(['mail']);
    await click('button', 1); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(await check()).toBe(false);
  });
  it('[GROUP-02] a reset clears the failed state; the constraint input is no tab stop, has no name and hands focus to the first option', async () => {
    await render(<form><ToggleGroup {...texts} multiple required requiredMessage="Choose." /></form>); await check(); expect(input().tabIndex).toBe(-1); expect(input().getAttribute('aria-hidden')).toBe('true'); expect(input().name).toBe('');
    await act(async () => input().focus()); expect(document.activeElement!.textContent).toBe('SMS'); await act(async () => { form().reset(); await Promise.resolve(); }); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(await check()).toBe(false);
  });
  it('[GROUP-03] a missing requiredMessage still blocks submission and warns; a disabled or optional group is not constrained', async () => {
    await render(<form><ToggleGroup {...({ ...texts, multiple: true, required: true } as unknown as ToggleGroupProps)} /></form>); expect(await check()).toBe(false); expect(warnings('requiredMessage')).toBe(1);
    await render(<form><ToggleGroup {...texts} multiple required disabled requiredMessage="Choose." /></form>); expect(await check()).toBe(true);
    await render(<form><ToggleGroup {...texts} multiple /></form>); expect(await check()).toBe(true); expect(input()).toBeNull();
  });
  it('[GROUP-04] a disabled option is not submitted, so it does not satisfy the group', async () => {
    await render(<form><ToggleGroup {...texts} options={[{ value: 'sms', label: 'SMS', disabled: true }, { value: 'mail', label: 'Email' }]} defaultValue={['sms']} multiple required requiredMessage="Choose." /></form>); expect(new FormData(form()).getAll('channel')).toEqual([]); expect(await check()).toBe(false);
    await click('button', 1); expect(await check()).toBe(true); expect(new FormData(form()).getAll('channel')).toEqual(['mail']);
  });
});

it('[TYPE-01] the removed names are gone from the types', () => {
  expectTypeOf<AccordionItem>().not.toHaveProperty('onOpenChange'); expectTypeOf<AccordionItem>().not.toHaveProperty('defaultOpen'); expectTypeOf<AccordionProps>().toHaveProperty('onExpandedChange');
  expectTypeOf<CarouselProps['index']>().toEqualTypeOf<number | undefined>(); expectTypeOf<CalendarProps['onMonthChange']>().toEqualTypeOf<((month: string) => void) | undefined>();
  // HawiyahProvider can give these two, so the types do not ask for them; a name that is not a common text is asked for.
  expectTypeOf<{ multiple: true; required: true; label: string; options: [] }>().toMatchTypeOf<ToggleGroupProps>(); expectTypeOf<DatePickerProps['hijriLabel']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<{ multiple: true; required: true; options: [] }>().not.toMatchTypeOf<ToggleGroupProps>();
  const Controlled = () => { const [index, setIndex] = useState(0); return <Carousel slides={[]} index={index} onIndexChange={setIndex} label="" previousLabel="" nextLabel="" indicatorsLabel="" emptyLabel="" getSlideLabel={String} />; };
  expect(Controlled).toBeTypeOf('function');
});
