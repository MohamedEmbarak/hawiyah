// The four adapters render the same tabs, so their tests share the items, the layout and what they read from the markup.
import { vi } from 'vitest';
import { FakeResizeObserver, rect, report, stubObservers } from './layout';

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
