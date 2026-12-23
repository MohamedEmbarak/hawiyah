// The four adapters render the same tabs, so their tests share the items, the layout and what they read from the markup.
import { afterEach, expect, it, vi } from 'vitest';
import { FakeResizeObserver, rect, report, stubObservers } from './layout';

export interface TabGiven { value: string; label: string; icon?: string; content?: string; disabled?: boolean }
export interface TabsGiven {
  items?: readonly TabGiven[]; value?: string; activationMode?: 'automatic' | 'manual'; overflow?: 'menu' | 'scroll';
  /** The name of a button at the end of the row. */
  action?: string;
  align?: 'start' | 'center' | 'end' | 'fill'; mount?: 'all' | 'visited' | 'active';
  /** Every tab shows its number after its label, as own content. */
  numbered?: boolean;
}
export interface MountedTabs {
  container: HTMLElement;
  /** The tabs that the component reported. */
  changed: string[];
  /** Runs `step` and lets the adapter show what came of it. */
  run(step: () => void): Promise<void>;
}
/** Tabs of an adapter that renders them from what the application gives. */
export interface RenderedTabs extends MountedTabs { update(next: TabsGiven): Promise<void> }

/** Five tabs. In a bar of 300 pixels the first two stay in the row. */
export const tabItems = [
  { value: 'details', label: 'Details', icon: 'folder-01', content: 'Details panel' },
  { value: 'documents', label: 'Documents', content: 'Documents panel' },
  { value: 'history', label: 'History', icon: 'clock-01', content: 'History panel' },
  { value: 'payments', label: 'Payments', content: 'Payments panel' },
  { value: 'messages', label: 'Messages', content: 'Messages panel' },
];
export const tabTexts = { label: 'Request', overflowLabel: 'More tabs' };

/** jsdom has no layout: every tab is 100 pixels wide, and the bar as wide as the last `resize` says. */
export function layOutTabs(width: number) {
  const size = { width }; stubObservers(); const read = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const own = this.matches('[role=tab]') ? 100 : this.matches('.hw-tab-bar') ? size.width : undefined;
    return own === undefined ? read.call(this) : rect({ left: 0, top: 0, width: own, height: 44 });
  });
  return { resize(next: number) { size.width = next; report(FakeResizeObserver, [...document.querySelectorAll('.hw-tab-bar')]); } };
}

/** A row that scrolls: its five tabs of 100 pixels each stand in a list as wide as `width`. Lists where the row went. */
export function scrollTabs(width: number): { left: number; behavior?: ScrollBehavior }[] {
  const moves: { left: number; behavior?: ScrollBehavior }[] = []; stubObservers();
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const tab = this.matches('[role=tab]'), row = this.parentElement; return rect({ left: tab ? [...row!.children].indexOf(this) * 100 - row!.scrollLeft : 0, top: 0, width: tab ? 100 : width, height: 44 });
  });
  const wide = (own: number) => function (this: Element) { return this.matches('.hw-tab-list') ? own : 0; };
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(wide(width)); vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(wide(500));
  Element.prototype.scrollTo = function (this: Element, { left = 0, behavior }: ScrollToOptions) { const next = Math.min(500 - width, Math.max(0, left)); if (next !== this.scrollLeft) moves.push({ left: next, behavior }); this.scrollLeft = next; } as Element['scrollTo'];
  return moves;
}

/** The parts of the tabs, with a name for the values that the tests compare. */
export function readTabs(container: ParentNode) {
  const root = container.querySelector<HTMLElement>('.hw-tabs')!; const list = root.querySelector<HTMLElement>('[role=tablist]')!;
  return {
    root, list, bar: root.querySelector<HTMLElement>('.hw-tab-bar')!, more: root.querySelector<HTMLDetailsElement>('.hw-tabs-overflow')!, summary: root.querySelector<HTMLElement>('.hw-tab-overflow-trigger')!,
    tabs: [...list.querySelectorAll<HTMLButtonElement>('[role=tab]')], entries: [...root.querySelectorAll<HTMLButtonElement>('.hw-tab-overflow-item')], panels: [...root.querySelectorAll<HTMLElement>('[role=tabpanel]')],
  };
}
/** What a tab or an entry of the menu shows: its icons, the box of its label and its text, in their order. */
export const shown = (element: Element): string[] => [...element.childNodes].flatMap(node => {
  if (!(node instanceof HTMLElement)) return node.nodeType === Node.TEXT_NODE && node.textContent ? [node.textContent] : [];
  if (node.localName === 'hw-icon' || node.classList.contains('hw-icon')) { const { icon, size } = node.dataset; return [`icon ${icon} ${size} ${node.getAttribute('aria-hidden')}`]; }
  return [`${node.className}: ${node.textContent}`];
});

const texts = (nodes: readonly Element[]) => nodes.map(node => node.textContent!.trim());
const without = (...values: string[]): TabGiven[] => tabItems.map(item => values.includes(item.value) ? { ...item, disabled: true } : item);
const press = (key: string) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); document.activeElement!.dispatchEvent(event); return event; };
/** What a reader meets: the tab with the focus, the selected one, the one where Tab enters, and the panel that is shown. */
const read = (container: ParentNode) => { const { tabs, panels } = readTabs(container); return { focus: tabs.find(tab => tab === document.activeElement)?.textContent, selected: texts(tabs.filter(tab => tab.getAttribute('aria-selected') === 'true')), enter: texts(tabs.filter(tab => tab.tabIndex === 0)), panel: texts(panels.filter(panel => !panel.hidden)) }; };

/** The checks of what tabs do in every adapter. */
export function testTabs(mount: (given: TabsGiven) => Promise<MountedTabs>): void {
  afterEach(() => { Reflect.deleteProperty(Element.prototype, 'scrollTo'); });

  it('[tabs-disabled-focusable] the keys reach an unavailable tab, which says so and is never chosen', async () => {
    const { container, changed, run } = await mount({ items: without('documents', 'messages') }), { tabs } = readTabs(container);
    expect(tabs.map(tab => [tab.disabled, tab.getAttribute('aria-disabled')])).toEqual([[false, null], [false, 'true'], [false, null], [false, null], [false, 'true']]);
    await run(() => tabs[0]!.focus()); await run(() => press('ArrowRight')); const there = { focus: 'Documents', selected: ['Details'], enter: ['Documents'], panel: ['Details panel'] }; expect(read(container)).toEqual(there);
    await run(() => press('Enter')); await run(() => press(' ')); await run(() => tabs[1]!.click()); expect(read(container)).toEqual(there); expect(changed).toEqual([]);
    await run(() => press('ArrowRight')); expect(read(container)).toEqual({ focus: 'History', selected: ['History'], enter: ['History'], panel: ['History panel'] });
    await run(() => press('End')); expect(read(container)).toEqual({ focus: 'Messages', selected: ['History'], enter: ['Messages'], panel: ['History panel'] });
    // The focus leaves the list: Tab enters again at the selected tab.
    await run(() => tabs[4]!.blur()); expect(read(container)).toMatchObject({ focus: undefined, enter: ['History'] }); expect(changed).toEqual(['history']);
  });

  it('[tabs-disabled-focusable] with manual activation the focus of an unavailable tab chooses nothing either', async () => {
    const { container, changed, run } = await mount({ items: without('documents'), activationMode: 'manual' }), { tabs } = readTabs(container);
    await run(() => tabs[2]!.focus()); await run(() => press('ArrowLeft')); await run(() => press('Enter')); await run(() => press(' ')); await run(() => tabs[1]!.click());
    expect(read(container)).toEqual({ focus: 'Documents', selected: ['Details'], enter: ['Documents'], panel: ['Details panel'] }); expect(changed).toEqual([]);
  });

  it('[tabs-disabled-focusable] an unavailable tab is neither the first choice nor the place where Tab enters', async () => {
    const second = { focus: undefined, selected: ['Documents'], enter: ['Documents'], panel: ['Documents panel'] };
    expect(read((await mount({ items: without('details') })).container)).toEqual(second); expect(read((await mount({ items: without('details'), value: 'details' })).container)).toEqual(second);
    expect(read((await mount({ items: without(...tabItems.map(item => item.value)) })).container)).toEqual({ focus: undefined, selected: [], enter: [], panel: [] });
  });

  it('[tabs-disabled-focusable] an unavailable tab in the menu can have the focus and does nothing', async () => {
    layOutTabs(300); const { container, changed, run } = await mount({ items: without('payments') }); await run(() => {}); const { more, summary, entries } = readTabs(container);
    expect(entries.map(entry => [entry.textContent, entry.disabled, entry.getAttribute('aria-disabled')])).toEqual([['History', false, null], ['Payments', false, 'true'], ['Messages', false, null]]);
    await run(() => { more.open = true; entries[1]!.focus(); }); await run(() => entries[1]!.click()); expect(document.activeElement).toBe(entries[1]); expect(more.open).toBe(true); expect(changed).toEqual([]);
    await run(() => entries[2]!.click()); expect(more.open).toBe(false); expect(changed).toEqual(['messages']); expect(document.activeElement).toBe(summary);
  });

  it('[tabs-bar-actions] actions stand after the row and outside the tab list, and the keys of the tabs leave them alone', async () => {
    const { container, changed, run } = await mount({ action: 'Add' }), { root, bar } = readTabs(container), region = root.querySelector('.hw-tab-actions')!, button = region.querySelector('button')!;
    expect(bar.nextElementSibling).toBe(region); expect(region.closest('[role=tablist], .hw-tab-bar')).toBeNull(); expect(region.textContent).toBe('Add'); expect(region.nextElementSibling!.matches('.hw-tab-panel, hw-tab')).toBe(true);
    button.focus(); let event: Event | undefined; await run(() => { event = press('ArrowRight'); }); expect(event!.defaultPrevented).toBe(false); expect(document.activeElement).toBe(button); expect(changed).toEqual([]);
    const none = readTabs((await mount({})).container).root.querySelector('.hw-tab-actions'); expect(!none || none.matches(':empty')).toBe(true);
  });

  it('[tabs-scroll-reveal] a row that scrolls shows the selected tab at the start and after a change, and the tab that an arrow key reaches', async () => {
    const moves = scrollTabs(300), { container, run } = await mount({ overflow: 'scroll', value: 'messages' }), { tabs, list } = readTabs(container); await run(() => {});
    expect(moves).toEqual([{ left: 200, behavior: 'instant' }]); moves.length = 0;
    // About 2rem of the neighbour stay in view.
    await run(() => tabs[1]!.click()); expect(moves).toEqual([{ left: 68, behavior: 'smooth' }]); moves.length = 0;
    await run(() => { tabs[1]!.focus(); press('ArrowLeft'); }); expect(moves.at(-1)).toEqual({ left: 0, behavior: 'smooth' }); expect(list.scrollLeft).toBe(0); moves.length = 0;
    // What is in view already does not move.
    await run(() => tabs[1]!.click()); expect(moves).toEqual([]);
  });
}

/** The checks of what the three adapters do that render the tabs themselves. */
export function testRenderedTabs(mount: (given: TabsGiven) => Promise<RenderedTabs>): void {
  it('[tabs-fill] the root says where the tabs stand, and nothing about the start of the row', async () => {
    const { container, update } = await mount({}), { root } = readTabs(container), place = () => root.getAttribute('data-align'); expect(place()).toBeNull();
    for (const align of ['center', 'end', 'fill'] as const) { await update({ align }); expect(place()).toBe(align); } await update({ align: 'start' }); expect(place()).toBeNull();
  });

  it('[tabs-panel-mounting] all, visited and active say when the content of a panel is there; the panels always are', async () => {
    const after: Record<string, string[]> = {};
    for (const mode of ['all', 'visited', 'active'] as const) {
      const { container, run } = await mount({ mount: mode, value: 'documents' }), { tabs, panels } = readTabs(container), filled = () => panels.map(panel => panel.textContent!.trim() ? '1' : '0').join('');
      const start = filled(); await run(() => tabs[2]!.click()); const next = filled(); await run(() => tabs[1]!.click()); after[mode] = [start, next, filled()];
      expect(panels).toHaveLength(5); expect(tabs.map(tab => tab.getAttribute('aria-controls'))).toEqual(panels.map(panel => panel.id)); expect(panels.every(panel => panel.id && panel.isConnected)).toBe(true);
    }
    expect(after).toEqual({ all: ['11111', '11111', '11111'], visited: ['01000', '01100', '01100'], active: ['01000', '00100', '01000'] });
  });

  it('[tabs-panel-mounting] an arrow key mounts what it selects, and an unavailable tab stays empty', async () => {
    const { container, run } = await mount({ mount: 'visited', items: without('documents') }), { tabs, panels } = readTabs(container);
    await run(() => tabs[0]!.focus()); await run(() => press('ArrowRight')); expect(texts(panels)).toEqual(['Details panel', '', '', '', '']); await run(() => press('ArrowRight')); expect(texts(panels)).toEqual(['Details panel', '', 'History panel', '', '']);
  });

  it('[tabs-label-content] own content stands in the row and in the menu, after the icon, and names the tab', async () => {
    layOutTabs(300); const { container, run } = await mount({ numbered: true }); await run(() => {}); const { tabs, entries } = readTabs(container);
    expect(texts(tabs)).toEqual(['Details 1', 'Documents 2', 'History 3', 'Payments 4', 'Messages 5']); expect(texts(entries)).toEqual(['History 3', 'Payments 4', 'Messages 5']);
    for (const node of [tabs[2]!, entries[0]!]) { expect(shown(node)).toEqual(['icon clock-01 sm true', 'hw-tab-label: History 3']); expect(node.querySelector('.hw-tab-label b')!.textContent).toBe('3'); expect(node.hasAttribute('aria-label')).toBe(false); }
  });
}
