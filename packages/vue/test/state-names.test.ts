import { afterEach, beforeAll, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, reactive, shallowReactive } from 'vue';
import { renderToString } from '@vue/server-renderer';
import type { App, VNode } from 'vue';
import { formatCalendarDate, resetTextWarnings } from '@hawiyah/core';
import { Accordion, Calendar, Carousel, Collapsible, ContentNavigation, DatePicker, Menu, Pagination, Popover, ToggleGroup } from '../src/index.js';
import type { AccordionItem, CarouselSlide, MenuItem } from '../src/index.js';

// Vue fixtures of the cross-adapter state names, triggers and panels (the same ids in every adapter's state-names test).
const apps: App[] = []; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); } });
});
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.useRealTimers(); vi.restoreAllMocks(); });
const warnings = (name: string) => warn.mock.calls.filter(([message]: unknown[]) => String(message).includes(`"${name}"`)).length;
function render(node: () => VNode) {
  container = document.createElement('div'); document.body.append(container);
  const app = createApp(defineComponent(() => node)); apps.push(app); app.mount(container);
}
const click = async (selector: string, index = 0) => { container.querySelectorAll<HTMLElement>(selector)[index]!.click(); await nextTick(); };
const key = async (name: string) => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await nextTick(); };
const open = () => Array.from(container.querySelectorAll('details'), item => item.open);

describe('carousel index', () => {
  const texts = { label: 'News', previousLabel: 'Previous', nextLabel: 'Next', indicatorsLabel: 'Slides', emptyLabel: 'No slides', getSlideLabel: (position: number, total: number) => `${position} of ${total}` };
  const slides = ['A', 'B', 'C'].map(id => ({ id, content: `Slide ${id}` }));
  const status = () => container.querySelector('.hw-carousel-status')!.textContent;
  it('[INDEX-01] every change of the index is reported once; a controlled index waits for the application', async () => {
    const changed = vi.fn(); const state = reactive({ index: 0 }); render(() => h(Carousel, { ...texts, slides, index: state.index, 'onUpdate:index': changed }));
    await click('[data-hw-next]'); expect(changed.mock.calls).toEqual([[1]]); expect(status()).toBe('1 of 3'); state.index = 2; await nextTick(); expect(changed).toHaveBeenCalledOnce(); expect(status()).toBe('3 of 3');
  });
  it('[INDEX-02] the carousel stops at the ends unless loop is set', async () => {
    const changed = vi.fn(); render(() => h(Carousel, { ...texts, slides, defaultIndex: 2, 'onUpdate:index': changed })); await click('[data-hw-next]'); expect(changed).not.toHaveBeenCalled();
    render(() => h(Carousel, { ...texts, slides, defaultIndex: 2, loop: true, 'onUpdate:index': changed })); await click('[data-hw-next]'); expect(changed.mock.calls).toEqual([[0]]);
  });
  it('[INDEX-03] one slide slot renders every slide with its item and index', () => {
    render(() => h(Carousel, { ...texts, slides }, { slide: ({ item, index }: { item: { id: string }; index: number }) => h('p', `${index}:${item.id}`) }));
    expect(Array.from(container.querySelectorAll('.hw-carousel-slide'), item => item.innerHTML)).toEqual(['<p>0:A</p>', '<p>1:B</p>', '<p>2:C</p>']);
  });
});

describe('collapsible, pagination and content navigation names', () => {
  it('[OPEN-01] the disclosure has open, the pagination has page; each change is reported once', async () => {
    const opened = vi.fn(); const paged = vi.fn(); const state = reactive({ page: 2 });
    render(() => h('div', [h(Collapsible, { label: 'More', defaultOpen: true, 'onUpdate:open': opened }, () => 'Body'), h(Pagination, { label: 'Pages', previousLabel: 'Previous', nextLabel: 'Next', getPageLabel: String, getGapLabel: (start: number, end: number) => `${start} to ${end}`, jumpLabel: 'Page', goLabel: 'Go', totalPages: 5, page: state.page, 'onUpdate:page': paged })]));
    expect(open()).toEqual([true]); expect(opened).not.toHaveBeenCalled(); await click('[data-hw-page="3"]'); expect(paged.mock.calls).toEqual([[3]]); expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('2');
    state.page = 4; await nextTick(); expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('4'); expect(paged).toHaveBeenCalledOnce();
    const details = container.querySelector('details')!; details.open = false; details.dispatchEvent(new Event('toggle')); await nextTick(); expect(opened.mock.calls).toEqual([[false]]);
  });
  it('[OPEN-02] the content navigation reports the section as update:current and has no property for it', () => {
    expect((ContentNavigation as unknown as { emits: object }).emits).toEqual({ 'update:current': expect.any(Function), 'update:open': expect.any(Function) }); expect((ContentNavigation as unknown as { props: object }).props).not.toHaveProperty('current');
  });
});

describe('accordion expanded', () => {
  const items: AccordionItem[] = [{ value: 'a', title: 'A', content: 'Alpha', open: true }, { value: 'b', title: 'B', content: 'Beta' }, { value: 'c', title: 'C', content: 'Gamma' }];
  it('[EXPANDED-01] independent items share one list of open values', async () => {
    const changed = vi.fn(); render(() => h(Accordion, { items, 'onUpdate:expanded': changed })); expect(open()).toEqual([true, false, false]);
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['a', 'b']]]); expect(open()).toEqual([true, true, false]);
    await click('summary', 0); expect(changed).toHaveBeenLastCalledWith(['b']); expect(changed).toHaveBeenCalledTimes(2);
  });
  it('[EXPANDED-02] exclusive: opening an item reports once, with the one open item', async () => {
    const changed = vi.fn(); render(() => h(Accordion, { exclusive: true, items, 'onUpdate:expanded': changed }));
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['b']]]); expect(open()).toEqual([false, true, false]);
    await click('summary', 1); expect(changed).toHaveBeenLastCalledWith([]); expect(open()).toEqual([false, false, false]);
  });
  it('[EXPANDED-03] the toggle events of the browser cause no second report', async () => {
    const changed = vi.fn(); render(() => h(Accordion, { exclusive: true, items, 'onUpdate:expanded': changed })); await click('summary', 1);
    for (const details of container.querySelectorAll('details')) details.dispatchEvent(new Event('toggle')); await nextTick();
    expect(changed).toHaveBeenCalledOnce(); expect(open()).toEqual([false, true, false]);
  });
  it('[EXPANDED-04] expanded is controlled, defaultExpanded initial; both win over item.open and neither reports', async () => {
    const changed = vi.fn(); const state = reactive({ expanded: ['b'] }); render(() => h(Accordion, { items, expanded: state.expanded, 'onUpdate:expanded': changed })); expect(open()).toEqual([false, true, false]);
    await click('summary', 2); expect(changed.mock.calls).toEqual([[['b', 'c']]]); expect(open()).toEqual([false, true, false]);
    state.expanded = ['c']; await nextTick(); expect(open()).toEqual([false, false, true]); expect(changed).toHaveBeenCalledOnce();
    render(() => h(Accordion, { items, defaultExpanded: [], 'onUpdate:expanded': changed })); expect(open()).toEqual([false, false, false]); expect(changed).toHaveBeenCalledOnce();
  });
  it('[EXPANDED-05] an item that the browser opens (find in page) is reported', async () => {
    const changed = vi.fn(); render(() => h(Accordion, { items, 'onUpdate:expanded': changed })); const details = container.querySelectorAll('details')[2]!;
    details.open = true; details.dispatchEvent(new Event('toggle')); await nextTick(); expect(changed.mock.calls).toEqual([[['a', 'c']]]); expect(details.open).toBe(true);
  });
  it('[EXPANDED-06] the items show the values that the application keeps of a change', async () => {
    const changed = vi.fn(); const state = reactive({ expanded: ['a'] }); render(() => h(Accordion, { items, expanded: state.expanded, 'onUpdate:expanded': (next: string[]) => { changed(next); if (next.length === 1 || next.length === 2) state.expanded = next; } }));
    await click('summary', 1); expect(open()).toEqual([true, true, false]); await click('summary', 2); expect(changed).toHaveBeenLastCalledWith(['a', 'b', 'c']); expect(open()).toEqual([true, true, false]);
    await click('summary', 2); expect(changed).toHaveBeenCalledTimes(3); await click('summary', 0); await click('summary', 1); expect(changed).toHaveBeenLastCalledWith([]); expect(open()).toEqual([false, true, false]);
  });
  it('[EXPANDED-07] an item that arrives open is open, until the reader has opened or closed one', async () => {
    const changed = vi.fn(); const state = shallowReactive<{ items: AccordionItem[] }>({ items: [] }); render(() => h(Accordion, { items: state.items, 'onUpdate:expanded': changed })); state.items = items; await nextTick(); expect(open()).toEqual([true, false, false]); expect(changed).not.toHaveBeenCalled();
    await click('summary', 1); expect(changed.mock.calls).toEqual([[['a', 'b']]]); state.items = [...items, { value: 'd', title: 'D', content: 'Delta', open: true }]; await nextTick(); expect(open()).toEqual([true, true, false, false]); expect(changed).toHaveBeenCalledOnce();
  });
  it('[EXPANDED-08] two items opened in one task are both open and both reported', async () => {
    const changed = vi.fn(); render(() => h(Accordion, { items, 'onUpdate:expanded': changed })); for (const summary of [...container.querySelectorAll('summary')].slice(1)) summary.click(); await nextTick();
    expect(changed.mock.calls).toEqual([[['a', 'b']], [['a', 'b', 'c']]]); expect(open()).toEqual([true, true, true]);
  });
});

describe('calendar month', () => {
  const texts = { locale: 'en-GB', label: 'Date', previousLabel: 'Previous', nextLabel: 'Next' };
  const day = (date: string) => [...container.querySelectorAll<HTMLButtonElement>('button.hw-calendar-day')].find(button => button.getAttribute('aria-label') === formatCalendarDate(date, { locale: 'en-GB', calendar: 'gregory', dateStyle: 'full' }))!;
  const [previous, next] = ['Previous', 'Next'].map(name => `button[aria-label="${name}"]`) as [string, string];
  it('[MONTH-01] browsing reports each new month once; a move inside the month reports none', async () => {
    const month = vi.fn(); render(() => h(Calendar, { ...texts, defaultValue: '2026-10-30', 'onUpdate:month': month }));
    await click(next); expect(month.mock.calls).toEqual([['2026-11-01']]); await click(previous); expect(month).toHaveBeenLastCalledWith('2026-10-01'); month.mockClear();
    day('2026-10-30').focus(); await key('ArrowRight'); expect(month).not.toHaveBeenCalled(); await key('ArrowRight'); expect(month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-02] choosing a day of the shown month reports the value only; an outside day reports both', async () => {
    const month = vi.fn(); const value = vi.fn(); render(() => h(Calendar, { ...texts, defaultValue: '2026-10-28', 'onUpdate:modelValue': value, 'onUpdate:month': month }));
    day('2026-10-15').click(); await nextTick(); expect(value.mock.calls).toEqual([['2026-10-15']]); expect(month).not.toHaveBeenCalled();
    day('2026-11-01').click(); await nextTick(); expect(value).toHaveBeenLastCalledWith('2026-11-01'); expect(month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-03] a value or a month that the application writes reports nothing; a controlled month waits', async () => {
    const month = vi.fn(); const state = reactive({ value: '2026-10-28', month: '2026-05-01' }); render(() => h(Calendar, { ...texts, modelValue: state.value, 'onUpdate:month': month }));
    state.value = '2027-01-05'; await nextTick(); expect(day('2027-01-05')).toBeDefined(); expect(month).not.toHaveBeenCalled();
    render(() => h(Calendar, { ...texts, month: state.month, 'onUpdate:month': month })); await click(next); expect(month.mock.calls).toEqual([['2026-06-01']]); expect(day('2026-06-20')).toBeUndefined();
    state.month = '2026-06-01'; await nextTick(); expect(day('2026-06-20')).toBeDefined(); expect(month).toHaveBeenCalledOnce();
  });
  it('[MONTH-04] defaultMonth is the first month and the month a reset returns to', async () => {
    const month = vi.fn(); render(() => h('form', [h(Calendar, { ...texts, name: 'date', defaultMonth: '2026-05-01', 'onUpdate:month': month })])); expect(day('2026-05-20')).toBeDefined(); expect(month).not.toHaveBeenCalled();
    await click(next); expect(day('2026-06-20')).toBeDefined(); container.querySelector('form')!.reset(); await nextTick(); await nextTick(); expect(day('2026-05-20')).toBeDefined(); expect(month.mock.calls).toEqual([['2026-06-01'], ['2026-05-01']]);
  });
  it('[MONTH-05] a reset shows the first month again and reports it once: the given one, else the one of a default value inside min and max, else the one of today', async () => {
    vi.setSystemTime('2026-12-15T12:00:00Z'); const heading = () => container.querySelector('.hw-calendar-heading > :first-child')!.textContent; const reset = async () => { container.querySelector('form')!.reset(); await nextTick(); await nextTick(); };
    for (const [first, reported, bound, props] of [
      ['May 2026', '2026-05-01', false, { defaultMonth: '2026-05-01', defaultValue: '2026-10-28' }], ['May 2026', '2026-05-01', true, { defaultMonth: '2026-05-01', defaultValue: '2026-10-28' }],
      ['October 2026', '2026-10-28', false, { defaultValue: '2026-10-28' }], ['December 2026', '2026-12-01', false, { defaultValue: '2030-01-15', max: '2027-06-30' }], ['December 2026', '2026-12-01', false, {}],
    ] as const) {
      const month = vi.fn(); const state = reactive({ value: '2026-10-28' }); render(() => h('form', [h(Calendar, { ...texts, ...props, ...(bound ? { modelValue: state.value } : {}), name: 'date', 'onUpdate:modelValue': (value: string) => { state.value = value; }, 'onUpdate:month': month })])); expect(heading()).toBe(first);
      await click(next); await click('.hw-calendar-day:not([data-outside="true"])', 9); expect(month).toHaveBeenCalledOnce(); await reset(); expect(heading()).toBe(first); expect(month.mock.calls.slice(1)).toEqual([[reported]]); await reset(); expect(month).toHaveBeenCalledTimes(2);
    }
  });
});

describe('date picker calendar', () => {
  const texts = { locale: 'en-GB', label: 'Date', calendarLabel: 'Choose a date', openLabel: 'Open calendar', closeLabel: 'Close calendar', previousLabel: 'Previous', nextLabel: 'Next', rangeLabel: 'Range', invalidMessage: 'Invalid', unsupportedMessage: 'Unsupported' };
  const system = { calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri' };
  const checked = () => container.querySelector<HTMLInputElement>('.hw-calendar-switch input:checked')!.value;
  it('[SWITCH-01] calendarSwitchable=false renders no switch and asks for none of its texts', async () => {
    render(() => h(DatePicker, { ...texts, calendarSwitchable: false, defaultCalendar: 'islamic-umalqura' })); await click('button[aria-label="Open calendar"]');
    expect(container.querySelector('.hw-calendar-options, .hw-calendar-switch')).toBeNull(); expect(warnings('calendarSystemLabel') + warnings('gregorianLabel') + warnings('hijriLabel')).toBe(0);
  });
  it('[SWITCH-02] calendar is controlled, defaultCalendar initial; a change is reported once', async () => {
    const changed = vi.fn(); render(() => h(DatePicker, { ...texts, ...system, defaultCalendar: 'islamic-umalqura', 'onUpdate:calendar': changed })); await click('button[aria-label="Open calendar"]'); expect(checked()).toBe('islamic-umalqura');
    await click('.hw-calendar-switch input[value="gregory"]'); expect(changed.mock.calls).toEqual([['gregory']]); expect(checked()).toBe('gregory');
    render(() => h(DatePicker, { ...texts, ...system, calendar: 'gregory', 'onUpdate:calendar': changed })); await click('button[aria-label="Open calendar"]'); await click('.hw-calendar-switch input[value="islamic-umalqura"]');
    expect(changed).toHaveBeenLastCalledWith('islamic-umalqura'); await nextTick(); expect(checked()).toBe('gregory');
  });
});

describe('popover and menu', () => {
  const items: MenuItem[] = [{ value: 'edit', label: 'Edit' }, { value: 'remove', label: 'Remove' }];
  type Trigger = { attrs: Record<string, unknown>; open: boolean };
  const own = ({ attrs, open }: Trigger) => h('button', { type: 'button', class: 'own', ...attrs }, open ? 'Hide' : 'Show');
  it('[ACTION-01] a menu item reports through action only', async () => {
    const action = vi.fn(); render(() => h(Menu, { label: 'Actions', triggerLabel: 'Actions', items, onAction: action })); await click('button'); await click('[role="menuitem"]', 1);
    expect(action.mock.calls).toEqual([['remove']]); expectTypeOf<MenuItem>().not.toHaveProperty('onSelect');
  });
  it('[TRIGGER-01] the application element is the trigger: it carries the state and takes focus back', async () => {
    render(() => h(Popover, { label: 'Help' }, { trigger: own, default: () => 'Text' })); const trigger = container.querySelector<HTMLButtonElement>('button')!; const panel = container.querySelector<HTMLElement>('.hw-popover-panel')!;
    expect(container.querySelectorAll('button')).toHaveLength(1); expect([trigger.className, trigger.textContent]).toEqual(['own', 'Show']); expect(warnings('triggerLabel')).toBe(0);
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id); expect(trigger.getAttribute('aria-expanded')).toBe('false'); await click('button'); expect(trigger.getAttribute('aria-expanded')).toBe('true'); expect(trigger.textContent).toBe('Hide');
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await nextTick(); expect(panel.hidden).toBe(true); expect(document.activeElement).toBe(trigger);
  });
  it('[TRIGGER-02] a menu on the application element opens with the pointer and the arrow keys and returns focus', async () => {
    render(() => h(Menu, { label: 'Actions', items }, { trigger: own })); const trigger = container.querySelector<HTMLButtonElement>('.own')!; const menu = container.querySelector<HTMLElement>('[role="menu"]')!;
    expect([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-controls'), trigger.getAttribute('aria-expanded')]).toEqual(['menu', menu.id, 'false']);
    trigger.focus(); await key('ArrowUp'); await nextTick(); expect(document.activeElement!.textContent).toBe('Remove'); await key('Escape'); expect(menu.hidden).toBe(true); expect(document.activeElement).toBe(trigger);
    await click('.own'); await nextTick(); expect(document.activeElement!.textContent).toBe('Edit'); await click('[role="menuitem"]'); expect(document.activeElement).toBe(trigger);
  });
  it('[TRIGGER-03] disabled reaches the application element; without it, its own disabled state stands', () => {
    render(() => h('div', [h(Popover, { label: 'Help', disabled: true }, { trigger: own }), h(Menu, { label: 'Actions', items }, { trigger: ({ attrs }: Trigger) => h('button', { disabled: true, ...attrs }, 'Own') })]));
    expect(Array.from(container.querySelectorAll<HTMLButtonElement>('.hw-popover > button, .hw-menu > button'), button => button.disabled)).toEqual([true, true]);
  });
  it('[TRIGGER-04] without a trigger of its own the packaged button needs triggerLabel', () => {
    render(() => h(Popover, { label: 'Help', triggerLabel: 'Help' })); expect(container.querySelector('button.hw-button')!.textContent).toBe('Help'); expect(warnings('triggerLabel')).toBe(0);
    render(() => h(Popover, { label: 'Help' })); expect(container.querySelector('button.hw-button')!.textContent).toBe(''); expect(warnings('triggerLabel')).toBe(1);
  });
  it('[TRIGGER-05] the server renders the trigger with its state', async () => {
    const html = await renderToString(createSSRApp(defineComponent(() => () => h(Popover, { label: 'Help' }, { trigger: own })))); expect(html).toMatch(/<button type="button" class="own" aria-expanded="false" aria-controls="[^"]+"/u);
  });
  it('[TRIGGER-07] a disabled popover or menu stays closed on an element that ignores the disabled attribute', async () => {
    const changed = vi.fn(); const trigger = ({ attrs }: Trigger) => h('span', { role: 'button', tabindex: 0, ...attrs });
    render(() => h('div', [h(Popover, { label: 'Help', disabled: true, 'onUpdate:open': changed }, { trigger }), h(Menu, { label: 'Actions', disabled: true, items, 'onUpdate:open': changed }, { trigger })]));
    await click('[role="button"]', 0); await click('[role="button"]', 1); expect(changed).not.toHaveBeenCalled(); expect(Array.from(container.querySelectorAll('[role="button"]'), item => item.getAttribute('aria-expanded'))).toEqual(['false', 'false']);
  });
  it('[TRIGGER-08] a click focuses the trigger of a popup, so that Escape closes it in browsers that do not focus a clicked button', async () => {
    render(() => h('div', [h(Popover, { label: 'Help' }, { trigger: own }), h(Menu, { label: 'Actions', triggerLabel: 'Actions', items })])); const [help, actions] = container.querySelectorAll<HTMLElement>('button[aria-expanded]');
    expect(document.activeElement).toBe(document.body); help!.click(); await nextTick(); expect(document.activeElement).toBe(help); expect(help!.getAttribute('aria-expanded')).toBe('true');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await nextTick(); expect(help!.getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(help);
    actions!.click(); await nextTick(); expect(document.activeElement!.getAttribute('role')).toBe('menuitem'); actions!.click(); await nextTick(); expect(document.activeElement).toBe(actions);
  });
  it('[PANEL-01] align is written to data-align, start by default', () => {
    render(() => h('div', [h(Popover, { label: 'Help', triggerLabel: 'Help' }), h(Popover, { label: 'Help', triggerLabel: 'Help', align: 'end' }), h(Menu, { label: 'Actions', triggerLabel: 'Actions', items, align: 'end' })]));
    expect(Array.from(container.querySelectorAll<HTMLElement>('.hw-popover, .hw-menu'), item => item.dataset.align)).toEqual(['start', 'end', 'end']);
  });
  it('[PANEL-02] an open panel beyond the viewport is shifted back; closing removes the shift', async () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320); render(() => h(Popover, { label: 'Help' }, { trigger: own })); const panel = container.querySelector<HTMLElement>('.hw-popover-panel')!; panel.getBoundingClientRect = () => ({ width: 288 }) as DOMRect; panel.parentElement!.getBoundingClientRect = () => ({ left: 100, right: 180 }) as DOMRect;
    await click('button'); expect(panel.style.getPropertyValue('--hw-panel-shift')).toBe('-76px'); await click('button'); expect(panel.hasAttribute('style')).toBe(false);
  });
});

describe('required multiple toggle group', () => {
  const texts = { label: 'Channels', name: 'channel', options: [{ value: 'sms', label: 'SMS' }, { value: 'mail', label: 'Email' }], multiple: true };
  const form = () => container.querySelector('form')!; const group = () => container.querySelector<HTMLElement>('.hw-toggle-group')!; const input = () => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const check = async () => { const valid = form().checkValidity(); await nextTick(); return valid; };
  it('[GROUP-01] an empty group blocks submission with the message, is aria-invalid after the attempt and valid again after a choice', async () => {
    render(() => h('form', [h(ToggleGroup, { ...texts, required: true, requiredMessage: 'Choose at least one channel.' })])); expect(group().hasAttribute('aria-invalid')).toBe(false);
    expect(await check()).toBe(false); expect(input().validationMessage).toBe('Choose at least one channel.'); expect(group().getAttribute('aria-invalid')).toBe('true');
    await click('button', 1); await nextTick(); expect(await check()).toBe(true); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(new FormData(form()).getAll('channel')).toEqual(['mail']);
    await click('button', 1); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(await check()).toBe(false);
  });
  it('[GROUP-02] a reset clears the failed state; the constraint input is no tab stop, has no name and hands focus to the first option', async () => {
    render(() => h('form', [h(ToggleGroup, { ...texts, required: true, requiredMessage: 'Choose.' })])); await check(); expect(input().tabIndex).toBe(-1); expect(input().getAttribute('aria-hidden')).toBe('true'); expect(input().name).toBe('');
    input().focus(); expect(document.activeElement!.textContent).toBe('SMS'); form().reset(); await nextTick(); await nextTick(); expect(group().hasAttribute('aria-invalid')).toBe(false); expect(await check()).toBe(false);
  });
  it('[GROUP-03] a missing requiredMessage still blocks submission and warns; a disabled or optional group is not constrained', async () => {
    render(() => h('form', [h(ToggleGroup, { ...texts, required: true })])); expect(await check()).toBe(false); expect(warnings('requiredMessage')).toBe(1);
    render(() => h('form', [h(ToggleGroup, { ...texts, required: true, disabled: true, requiredMessage: 'Choose.' })])); expect(await check()).toBe(true);
    render(() => h('form', [h(ToggleGroup, texts)])); expect(await check()).toBe(true); expect(input()).toBeNull();
  });
  it('[GROUP-04] a disabled option is not submitted, so it does not satisfy the group', async () => {
    render(() => h('form', [h(ToggleGroup, { ...texts, options: [{ value: 'sms', label: 'SMS', disabled: true }, { value: 'mail', label: 'Email' }], defaultValue: ['sms'], required: true, requiredMessage: 'Choose.' })])); expect(new FormData(form()).getAll('channel')).toEqual([]); expect(await check()).toBe(false);
    await click('button', 1); await nextTick(); expect(await check()).toBe(true); expect(new FormData(form()).getAll('channel')).toEqual(['mail']);
  });
});

it('[TYPE-01] the removed names are gone from the types', () => {
  type Props<C extends abstract new (...args: never) => { $props: object }> = InstanceType<C>['$props'];
  expectTypeOf<Props<typeof Carousel>>().not.toHaveProperty('modelValue'); expectTypeOf<Props<typeof Carousel>>().not.toHaveProperty('wrap'); expectTypeOf<Props<typeof Collapsible>>().not.toHaveProperty('modelValue');
  expectTypeOf<Props<typeof Pagination>>().not.toHaveProperty('modelValue'); expectTypeOf<Props<typeof Accordion>>().not.toHaveProperty('onToggle'); // v-model:expanded binds a plain ref<string[]>.
  expectTypeOf<NonNullable<Props<typeof Accordion>['onUpdate:expanded']>>().parameter(0).toEqualTypeOf<string[]>(); expectTypeOf<Props<typeof DatePicker>>().not.toHaveProperty('month');
  expectTypeOf<Props<typeof ContentNavigation>>().not.toHaveProperty('onCurrentChange');
  // The application's own slides may have further fields; a misspelled field of a slide is an error.
  expectTypeOf<{ id: string; image: string }>().toExtend<CarouselSlide>();
  // @ts-expect-error contnt is no field of a slide
  const slide: CarouselSlide = { id: 'a', contnt: 'A' }; expect(slide.id).toBe('a');
});
