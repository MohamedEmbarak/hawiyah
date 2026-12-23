import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

// Angular fixtures of the cross-adapter state names, triggers and panels (the same ids in every adapter's state-names test).
beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () { if (!this.open) return; this.open = false; this.dispatchEvent(new Event('close')); };
});
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.useRealTimers(); vi.restoreAllMocks(); });
type View = ReturnType<typeof page>;
const click = ({ root, fixture }: View, selector: string, index = 0) => { root.querySelectorAll<HTMLElement>(selector)[index]!.click(); fixture.detectChanges(); };
const press = ({ fixture }: View, key: string) => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); fixture.detectChanges(); };
const open = ({ root }: View) => Array.from(root.querySelectorAll('details'), item => item.open);

describe('carousel index', () => {
  const template = (attributes: string) => `<hw-carousel label="News" previousLabel="Previous" nextLabel="Next" indicatorsLabel="Slides" emptyLabel="No slides" [getSlideLabel]="name" [slides]="slides" (indexChange)="changed($event)" ${attributes} />`;
  const state = () => ({ slides: ['A', 'B', 'C'].map(id => ({ id, title: id })), name: (position: number, total: number) => `${position} of ${total}`, changed: vi.fn(), index: 0 });
  const status = ({ root }: View) => root.querySelector('.hw-carousel-status')!.textContent;
  it('[INDEX-01] every change of the index is reported once; a value of the application is not', () => {
    const data = state(); const view = page(template('[index]="index"'), data); click(view, '[data-hw-next]'); expect(data.changed.mock.calls).toEqual([[1]]);
    view.update({ index: 2 }); expect(status(view)).toBe('3 of 3'); expect(data.changed).toHaveBeenCalledOnce();
  });
  it('[INDEX-02] the carousel stops at the ends unless loop is set', () => {
    const data = state(); click(page(template('[index]="2"'), data), '[data-hw-next]'); expect(data.changed).not.toHaveBeenCalled(); click(page(template('[index]="2" loop'), data), '[data-hw-next]'); expect(data.changed.mock.calls).toEqual([[0]]);
  });
  it('[INDEX-03] one slide template renders every slide with its item and index', () => {
    const view = page(`${template('[slideTemplate]="slide"')}<ng-template #slide let-item let-index="index"><p>{{ index }}:{{ item.id }}</p></ng-template>`, state());
    expect(Array.from(view.root.querySelectorAll('.hw-carousel-slide p'), item => item.textContent)).toEqual(['0:A', '1:B', '2:C']);
  });
});

it('[OPEN-01] the disclosure has open, the pagination has page; each change is reported once', () => {
  const state = { opened: vi.fn(), paged: vi.fn(), name: String, gap: (start: number, end: number) => `${start} to ${end}` };
  const view = page(`<hw-collapsible label="More" open (openChange)="opened($event)">Body</hw-collapsible><hw-pagination label="Pages" previousLabel="Previous" nextLabel="Next" jumpLabel="Page" goLabel="Go" [getPageLabel]="name" [getGapLabel]="gap" [totalPages]="5" [page]="2" (pageChange)="paged($event)" />`, state);
  expect(open(view)).toEqual([true]); expect(state.opened).not.toHaveBeenCalled(); expect(view.root.querySelector('[aria-current="page"]')!.textContent).toBe('2'); click(view, '[data-hw-page="3"]'); expect(state.paged.mock.calls).toEqual([[3]]);
});

describe('accordion expanded', () => {
  const state = () => ({ items: [{ value: 'a', title: 'A', content: 'Alpha', open: true }, { value: 'b', title: 'B', content: 'Beta' }, { value: 'c', title: 'C', content: 'Gamma' }], changed: vi.fn(), expanded: undefined as readonly string[] | undefined });
  const mount = (attributes = '', values = {}) => { const data = { ...state(), ...values }; return { ...page(`<hw-accordion [items]="items" [expanded]="expanded" (expandedChange)="changed($event)" ${attributes} />`, data), changed: data.changed }; };
  it('[EXPANDED-01] independent items share one list of open values', () => {
    const view = mount(); expect(open(view)).toEqual([true, false, false]); click(view, 'summary', 1); expect(view.changed.mock.calls).toEqual([[['a', 'b']]]); expect(open(view)).toEqual([true, true, false]);
    click(view, 'summary', 0); expect(view.changed).toHaveBeenLastCalledWith(['b']); expect(view.changed).toHaveBeenCalledTimes(2);
  });
  it('[EXPANDED-02] exclusive: opening an item reports once, with the one open item', () => {
    const view = mount('exclusive'); click(view, 'summary', 1); expect(view.changed.mock.calls).toEqual([[['b']]]); expect(open(view)).toEqual([false, true, false]);
    click(view, 'summary', 1); expect(view.changed).toHaveBeenLastCalledWith([]); expect(open(view)).toEqual([false, false, false]);
  });
  it('[EXPANDED-03] the toggle events of the browser cause no second report', () => {
    const view = mount('exclusive'); click(view, 'summary', 1); for (const details of view.root.querySelectorAll('details')) details.dispatchEvent(new Event('toggle')); view.fixture.detectChanges();
    expect(view.changed).toHaveBeenCalledOnce(); expect(open(view)).toEqual([false, true, false]);
  });
  it('[EXPANDED-04] expanded wins over item.open; a value of the application is not reported, and [(expanded)] binds both ways', () => {
    const view = mount('', { expanded: ['b'] }); expect(open(view)).toEqual([false, true, false]); view.update({ expanded: ['c'] }); expect(open(view)).toEqual([false, false, true]); expect(view.changed).not.toHaveBeenCalled();
    click(view, 'summary', 0); expect(view.changed.mock.calls).toEqual([[['c', 'a']]]);
    const both = page(`<hw-accordion [items]="items" [(expanded)]="expanded" />{{ expanded?.join() }}`, state()); click(both, 'summary', 2); expect(both.root.textContent).toContain('a,c');
  });
  it('[EXPANDED-05] an item that the browser opens (find in page) is reported', () => {
    const view = mount(); const details = view.root.querySelectorAll('details')[2]!; details.open = true; details.dispatchEvent(new Event('toggle')); view.fixture.detectChanges();
    expect(view.changed.mock.calls).toEqual([[['a', 'c']]]); expect(details.open).toBe(true);
  });
  it('[EXPANDED-06] the items show the values that the application keeps of a change', () => {
    const changed = vi.fn(); const data = { ...state(), expanded: ['a'] as readonly string[], keep(this: { expanded: readonly string[] }, next: string[]) { changed(next); this.expanded = next.length === 1 || next.length === 2 ? next : [...this.expanded]; } };
    const view = page('<hw-accordion [items]="items" [expanded]="expanded" (expandedChange)="keep($event)" />', data); click(view, 'summary', 1); expect(open(view)).toEqual([true, true, false]); click(view, 'summary', 2); expect(changed).toHaveBeenLastCalledWith(['a', 'b', 'c']); expect(open(view)).toEqual([true, true, false]);
    click(view, 'summary', 2); expect(changed).toHaveBeenCalledTimes(3); click(view, 'summary', 0); click(view, 'summary', 1); expect(changed).toHaveBeenLastCalledWith([]); expect(open(view)).toEqual([false, true, false]);
  });
  it('[EXPANDED-07] an item that arrives open is open, until the reader has opened or closed one', () => {
    const view = mount('', { items: [] }); const { items } = state(); view.update({ items } as never); expect(open(view)).toEqual([true, false, false]); expect(view.changed).not.toHaveBeenCalled();
    click(view, 'summary', 1); expect(view.changed.mock.calls).toEqual([[['a', 'b']]]); view.update({ items: [...items, { value: 'd', title: 'D', content: 'Delta', open: true }] } as never); expect(open(view)).toEqual([true, true, false, false]); expect(view.changed).toHaveBeenCalledOnce();
  });
  it('[EXPANDED-08] two items opened in one task are both open and both reported', () => {
    const view = mount(); for (const summary of [...view.root.querySelectorAll('summary')].slice(1)) summary.click(); view.fixture.detectChanges();
    expect(view.changed.mock.calls).toEqual([[['a', 'b']], [['a', 'b', 'c']]]); expect(open(view)).toEqual([true, true, true]);
  });
});

describe('calendar month', () => {
  const mount = (attributes: string, values = {}) => { const data = { month: vi.fn(), chosen: vi.fn(), value: '2026-10-28', ...values }; return { ...page(`<form><hw-calendar label="Date" locale="en-GB" direction="ltr" previousLabel="Previous" nextLabel="Next" ${attributes} (monthChange)="month($event)" (valueChange)="chosen($event)" /></form>`, data), ...data }; };
  const day = ({ root }: View, date: string) => root.querySelector<HTMLButtonElement>(`.hw-calendar-day[data-date="${date}"]`)!;
  it('[MONTH-01] browsing reports each new month once; a move inside the month reports none', () => {
    const view = mount('value="2026-10-30"'); click(view, '.hw-calendar-next'); expect(view.month.mock.calls).toEqual([['2026-11-01']]); click(view, '.hw-calendar-prev'); expect(view.month).toHaveBeenLastCalledWith('2026-10-01'); view.month.mockClear();
    day(view, '2026-10-30').focus(); press(view, 'ArrowRight'); expect(view.month).not.toHaveBeenCalled(); press(view, 'ArrowRight'); expect(view.month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-02] choosing a day of the shown month reports the value only; an outside day reports both', () => {
    const view = mount('value="2026-10-28"'); day(view, '2026-10-15').click(); view.fixture.detectChanges(); expect(view.chosen.mock.calls).toEqual([['2026-10-15']]); expect(view.month).not.toHaveBeenCalled();
    day(view, '2026-11-01').click(); view.fixture.detectChanges(); expect(view.chosen).toHaveBeenLastCalledWith('2026-11-01'); expect(view.month.mock.calls).toEqual([['2026-11-01']]);
  });
  it('[MONTH-03] a value or a month that the application writes reports nothing', () => {
    const view = mount('[value]="value"'); view.update({ value: '2027-01-05' }); expect(day(view, '2027-01-05')).not.toBeNull(); expect(view.month).not.toHaveBeenCalled();
    const bound = mount('[month]="shown"', { shown: '2026-05-01' }); bound.update({ shown: '2026-06-01' } as never); expect(day(bound, '2026-06-20')).not.toBeNull(); expect(bound.month).not.toHaveBeenCalled();
  });
  it('[MONTH-04] the first month is the month a reset returns to', async () => {
    const view = mount('month="2026-05-01"'); click(view, '.hw-calendar-next'); view.root.querySelector('form')!.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges();
    expect(day(view, '2026-05-20')).not.toBeNull(); expect(view.month.mock.calls).toEqual([['2026-06-01'], ['2026-05-01']]);
  });
  it('[MONTH-05] a reset shows the first month again and reports it once: the given one, else the one of an initial value inside min and max, else the one of today', async () => {
    vi.setSystemTime('2026-12-15T12:00:00Z');
    for (const [first, reported, attributes] of [
      ['May 2026', '2026-05-01', 'month="2026-05-01" value="2026-10-28"'], ['May 2026', '2026-05-01', 'month="2026-05-01" [(value)]="value"'], ['October 2026', '2026-10-28', 'value="2026-10-28"'],
      ['December 2026', '2026-12-01', 'value="2030-01-15" max="2027-06-30"'], ['December 2026', '2026-12-01', ''],
    ] as const) {
      const view = mount(attributes); const heading = () => view.root.querySelector('h3')!.textContent; const reset = async () => { view.root.querySelector('form')!.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); };
      expect(heading()).toBe(first); click(view, '.hw-calendar-next'); click(view, '.hw-calendar-day:not([data-outside="true"])', 9); expect(view.month).toHaveBeenCalledOnce();
      await reset(); expect(heading()).toBe(first); expect(view.month.mock.calls.slice(1)).toEqual([[reported]]); await reset(); expect(view.month).toHaveBeenCalledTimes(2);
    }
  });
});

describe('date picker calendar', () => {
  const texts = 'label="Date" locale="en-GB" calendarLabel="Choose a date" openLabel="Open calendar" closeLabel="Close" previousLabel="Previous" nextLabel="Next" rangeLabel="Range" invalidMessage="Invalid" unsupportedMessage="Unsupported"';
  it('[SWITCH-01] calendarSwitchable=false renders no switch and asks for none of its texts', () => {
    const { root } = page(`<hw-date-picker ${texts} [calendarSwitchable]="false" calendar="islamic-umalqura" />`); expect(root.querySelector('.hw-calendar-options, .hw-calendar-switch')).toBeNull();
  });
  it('[SWITCH-02] a change of the calendar is reported once; the texts of the switch are required while it is shown', () => {
    const state = { changed: vi.fn() }; const view = page(`<hw-date-picker ${texts} calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" (calendarChange)="changed($event)" />`, state);
    const hijri = view.root.querySelector<HTMLInputElement>('.hw-calendar-switch input[value="islamic-umalqura"]')!; hijri.click(); view.fixture.detectChanges(); expect(state.changed.mock.calls).toEqual([['islamic-umalqura']]);
    const warnings = missingTextWarnings(); page(`<hw-date-picker ${texts} />`); expect(warnings.map(warning => /"(\w+)"/u.exec(warning)![1]).sort()).toEqual(['calendarSystemLabel', 'gregorianLabel', 'hijriLabel']);
  });
});

describe('popover and menu', () => {
  const items = [{ value: 'edit', label: 'Edit' }, { value: 'remove', label: 'Remove' }];
  const popover = '<hw-popover label="Help"><button type="button" class="own" hwPopoverTrigger>Help</button>Text</hw-popover>';
  it('[ACTION-01] a menu item reports through action only', () => {
    const state = { items, action: vi.fn() }; const view = page('<hw-menu label="Actions" triggerLabel="Actions" [items]="items" (action)="action($event)" />', state); click(view, 'button'); click(view, '[role="menuitem"]', 1); expect(state.action.mock.calls).toEqual([['remove']]);
  });
  it('[TRIGGER-01] the application element is the trigger: it carries the state and takes focus back', () => {
    const view = page(popover); const trigger = view.root.querySelector<HTMLButtonElement>('.own')!; const panel = view.root.querySelector<HTMLElement>('.hw-popover-panel')!; expect(view.root.querySelectorAll('button')).toHaveLength(1); expect(trigger.parentElement!.className).toBe('hw-popover'); expect(panel.textContent).toBe('Text');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id); expect(trigger.getAttribute('aria-expanded')).toBe('false'); click(view, '.own'); expect(trigger.getAttribute('aria-expanded')).toBe('true'); expect(panel.hidden).toBe(false);
    trigger.focus(); press(view, 'Escape'); expect(panel.hidden).toBe(true); expect(trigger.getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(trigger);
  });
  it('[TRIGGER-02] a menu on the application element opens with the pointer and the arrow keys and returns focus', () => {
    const view = page('<hw-menu label="Actions" [items]="items"><button type="button" class="own" hwMenuTrigger>Actions</button></hw-menu>', { items }); const trigger = view.root.querySelector<HTMLButtonElement>('.own')!; const menu = view.root.querySelector<HTMLElement>('[role="menu"]')!;
    expect([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-controls'), trigger.getAttribute('aria-expanded')]).toEqual(['menu', menu.id, 'false']); expect(view.root.querySelectorAll('.hw-menu > button')).toHaveLength(1);
    trigger.focus(); press(view, 'ArrowUp'); expect(document.activeElement!.textContent).toBe('Remove'); press(view, 'Escape'); expect(menu.hidden).toBe(true); expect(document.activeElement).toBe(trigger);
    click(view, '.own'); expect(document.activeElement!.textContent).toBe('Edit'); click(view, '[role="menuitem"]'); expect(document.activeElement).toBe(trigger);
  });
  it('[TRIGGER-03] disabled reaches the application element; its own disabled and loading states stand', () => {
    const view = page(`<hw-popover label="A" [disabled]="off"><button hwButton hwPopoverTrigger [loading]="busy" loadingMessage="Loading" [disabled]="own">A</button></hw-popover><hw-menu label="B" [items]="[]" [disabled]="off"><button hwMenuTrigger disabled>B</button></hw-menu>`, { off: false, busy: false, own: false });
    const [first, second] = view.root.querySelectorAll('button'); expect([first!.disabled, second!.disabled]).toEqual([false, true]);
    // A button that loads can still be reached, and opens nothing.
    view.update({ busy: true }); first!.click(); expect(['aria-disabled', 'aria-expanded'].map(name => first!.getAttribute(name))).toEqual(['true', 'false']); expect(first!.disabled).toBe(false);
    view.update({ off: true }); view.update({ busy: false }); expect(first!.disabled).toBe(true); view.update({ off: false }); expect([first!.disabled, second!.disabled]).toEqual([false, true]); view.update({ own: true }); expect(first!.disabled).toBe(true);
  });
  it('[TRIGGER-04] without a trigger of its own the packaged button needs triggerLabel', () => {
    const view = page(`<hw-popover label="Help" triggerLabel="Help">@if (own) {<button type="button" class="own" hwPopoverTrigger>Own</button>}Text</hw-popover>`, { own: true }); expect(view.root.querySelector('button.hw-button')).toBeNull();
    view.update({ own: false }); expect(view.root.querySelector('button.hw-button')!.textContent).toBe('Help'); const warnings = missingTextWarnings(); page('<hw-popover label="Help" />'); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"triggerLabel" when no hwPopoverTrigger is given');
  });
  it('[TRIGGER-05] Escape closes the inner of two nested popovers with triggers of their own', () => {
    const view = page(`<hw-popover label="Outer"><button type="button" class="outer" hwPopoverTrigger>Outer</button><hw-popover label="Inner"><button type="button" class="inner" hwPopoverTrigger>Inner</button>Text</hw-popover></hw-popover>`); click(view, '.outer'); click(view, '.inner');
    const panels = () => Array.from(view.root.querySelectorAll<HTMLElement>('.hw-popover-panel'), panel => panel.hidden); expect(panels()).toEqual([false, false]); view.root.querySelector<HTMLElement>('.inner')!.focus(); press(view, 'Escape'); expect(panels()).toEqual([false, true]); press(view, 'Escape'); expect(panels()).toEqual([true, true]);
  });
  it('[TRIGGER-06] a trigger that replaces another one stays the trigger, in either order of the two blocks', () => {
    for (const [tag, directive] of [['hw-popover', 'hwPopoverTrigger'], ['hw-menu', 'hwMenuTrigger']] as const) for (const first of [true, false]) {
      const warnings = missingTextWarnings(); const view = page(`<${tag} label="Help">@if (first) {<button type="button" class="one" ${directive}>One</button>}@if (!first) {<button type="button" class="two" ${directive}>Two</button>}</${tag}>`, { first }); view.update({ first: !first });
      expect(Array.from(view.root.querySelectorAll('button'), button => button.className)).toEqual([first ? 'two' : 'one']); expect(warnings).toEqual([]); vi.restoreAllMocks();
    }
  });
  it('[TRIGGER-08] a click focuses the trigger of a popup, so that Escape closes it in browsers that do not focus a clicked button', () => {
    const view = page(`${popover}<hw-menu label="Actions" triggerLabel="Actions" [items]="items" />`, { items: [{ value: 'edit', label: 'Edit' }] }); const [help, actions] = view.root.querySelectorAll<HTMLElement>('button[aria-expanded]');
    expect(document.activeElement).toBe(document.body); help!.click(); view.update({}); expect(document.activeElement).toBe(help); expect(help!.getAttribute('aria-expanded')).toBe('true');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); view.update({}); expect(help!.getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(help);
    actions!.click(); view.update({}); expect(document.activeElement!.getAttribute('role')).toBe('menuitem'); actions!.click(); view.update({}); expect(document.activeElement).toBe(actions);
  });
  it('[PANEL-01] align is written to data-align, start by default', () => {
    const view = page('<hw-popover label="Help" triggerLabel="Help" /><hw-popover label="Help" triggerLabel="Help" align="end" /><hw-menu label="Actions" triggerLabel="Actions" align="end" />'); expect(Array.from(view.root.querySelectorAll<HTMLElement>('.hw-popover, .hw-menu'), item => item.dataset['align'])).toEqual(['start', 'end', 'end']);
  });
  it('[PANEL-02] an open panel beyond the viewport is shifted back; closing removes the shift', () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320); const view = page(popover); const panel = view.root.querySelector<HTMLElement>('.hw-popover-panel')!; panel.getBoundingClientRect = () => ({ width: 288 }) as DOMRect; panel.parentElement!.getBoundingClientRect = () => ({ left: 100, right: 180 }) as DOMRect;
    click(view, '.own'); expect(panel.style.getPropertyValue('--hw-panel-shift')).toBe('-76px'); click(view, '.own'); expect(panel.hasAttribute('style')).toBe(false);
  });
});

describe('required multiple toggle group', () => {
  const options = [{ value: 'sms', label: 'SMS' }, { value: 'mail', label: 'Email' }];
  const mount = (attributes: string) => { const view = page(`<form><hw-toggle-group label="Channels" name="channel" multiple [options]="options" ${attributes} /></form>`, { options }); return { ...view, form: view.root.querySelector('form')!, group: view.root.querySelector<HTMLElement>('.hw-toggle-group')!, input: view.root.querySelector<HTMLInputElement>('input[type="checkbox"]')!, check: () => { const valid = view.root.querySelector('form')!.checkValidity(); view.fixture.detectChanges(); return valid; } }; };
  it('[GROUP-01] an empty group blocks submission with the message, is aria-invalid after the attempt and valid again after a choice', () => {
    const view = mount('required requiredMessage="Choose at least one channel."'); expect(view.group.hasAttribute('aria-invalid')).toBe(false); expect(view.check()).toBe(false); expect(view.input.validationMessage).toBe('Choose at least one channel.'); expect(view.group.getAttribute('aria-invalid')).toBe('true');
    click(view, 'button', 1); expect(view.group.hasAttribute('aria-invalid')).toBe(false); expect(view.check()).toBe(true); expect(new FormData(view.form).getAll('channel')).toEqual(['mail']); click(view, 'button', 1); expect(view.group.hasAttribute('aria-invalid')).toBe(false); expect(view.check()).toBe(false);
  });
  it('[GROUP-02] a reset clears the failed state; the constraint input is no tab stop, has no name and hands focus to the first option', async () => {
    const view = mount('required requiredMessage="Choose."'); view.check(); expect(view.input.tabIndex).toBe(-1); expect(view.input.getAttribute('aria-hidden')).toBe('true'); expect(view.input.name).toBe(''); view.input.focus(); expect(document.activeElement!.textContent).toBe('SMS');
    view.form.reset(); await Promise.resolve(); await Promise.resolve(); view.fixture.detectChanges(); expect(view.group.hasAttribute('aria-invalid')).toBe(false); expect(view.check()).toBe(false);
  });
  it('[GROUP-03] a missing requiredMessage still blocks submission and warns; a disabled or optional group is not constrained', () => {
    expect(mount('required disabled requiredMessage="Choose."').check()).toBe(true); const optional = mount(''); expect(optional.check()).toBe(true); expect(optional.input).toBeNull();
    const warnings = missingTextWarnings(); expect(mount('required').check()).toBe(false); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"requiredMessage"');
  });
  it('[GROUP-04] a disabled option is not submitted, so it does not satisfy the group', () => {
    const view = page('<form><hw-toggle-group label="Channels" name="channel" multiple required requiredMessage="Choose." [options]="options" [value]="value" /></form>', { options: [{ value: 'sms', label: 'SMS', disabled: true }, { value: 'mail', label: 'Email' }], value: ['sms'] }); const form = view.root.querySelector('form')!;
    expect(new FormData(form).getAll('channel')).toEqual([]); expect(form.checkValidity()).toBe(false); click(view, 'button', 1); expect(form.checkValidity()).toBe(true); expect(new FormData(form).getAll('channel')).toEqual(['mail']);
  });
});
