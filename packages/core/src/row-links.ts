// A row of a table that leads to its entry: a press anywhere in the row does what a press on its link does. The link stays
// what the keyboard and assistive technology use, so the row itself takes no role, no tab stop and no key.
import { getView } from './browser-view.js';
import { warnInDevelopment } from './text.js';

export interface RowLinks { destroy(): void }

/** What the reader presses for its own sake, and the cells of a row that belong to the table. */
const OWN_PRESS = 'a, button, input, select, textarea, label, summary, option, [contenteditable], [tabindex], [role="button"], [role="link"], .hw-table-select, .hw-table-expand';
const ROW = 'tbody > tr:not(.hw-table-details, .hw-table-group)';

const linkOf = (row: HTMLElement) => row.querySelector<HTMLAnchorElement>('a[href][data-hw-row-link]') ?? row.querySelector<HTMLAnchorElement>('th[scope="row"] a[href]');
const opensAside = ({ button, ctrlKey, metaKey }: MouseEvent) => button === 1 || (button === 0 && (ctrlKey || metaKey));
/** The row of the text for "no entries" and the placeholders of a loading table lead nowhere. */
const isEntry = ({ cells }: HTMLTableRowElement) => !(cells.length === 1 && cells[0]!.colSpan > 1) && !Array.from(cells).some(cell => cell.querySelector(':scope > .hw-skeleton'));

/**
 * Lets a press in a row of `table` follow the link of that row: the one with `data-hw-row-link`, else the first link in the
 * row header cell. The press is passed on as a click of the link, so a router that listens there handles it. With Ctrl or
 * Cmd, and with the middle button, the link opens in a new tab.
 *
 * Nothing is passed on when somebody has prevented the event, when the press was on a control or in a cell that chooses or
 * opens the row, and when the reader has just marked text. A row without a link does not react and is reported once in
 * development. On a server nothing happens.
 */
export function bindRowLinks(table: HTMLElement): RowLinks {
  const view = getView(table); if (!view) return { destroy() {} };
  const own = () => table.localName === 'table' ? table : table.querySelector('table');
  const report = (row: HTMLTableRowElement) => {
    const text = Array.from(row.cells, cell => cell.textContent).join(' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    warnInDevelopment(`row-link\0${text}`, `Hawiyah: a press on a row of this table opens the entry of the row, but the row "${text}" has no link. Write one in its row header cell, or give the link data-hw-row-link.`);
  };
  /** The row that a press belongs to, unless something in the row is pressed for its own sake. */
  const pressed = ({ target, defaultPrevented }: Event): HTMLTableRowElement | undefined => {
    const node = target as Node | null; const element = node?.nodeType === 1 ? node as Element : node?.parentElement;
    const row = defaultPrevented ? undefined : element?.closest<HTMLTableRowElement>(ROW);
    if (!element || !row || row.closest('table') !== own() || !isEntry(row)) return undefined;
    const control = element.closest(OWN_PRESS);
    return control && row.contains(control) ? undefined : row;
  };
  const open = (event: Event) => {
    const press = event as MouseEvent; if ((press.type === 'auxclick' && press.button !== 1) || press.shiftKey || press.altKey) return;
    const row = pressed(press); const aside = opensAside(press); const selection = aside ? null : table.ownerDocument.getSelection();
    if (!row || (selection && !selection.isCollapsed && selection.toString().trim())) return;
    const link = linkOf(row);
    if (!link) report(row); else if (aside) view.open(link.href, '_blank', 'noopener'); else link.click();
  };
  // On Windows the middle button starts to scroll the page, except on a link, and in Firefox a press with Ctrl marks the cell.
  // Both are held back, so such a press marks nothing and leaves alone what was marked before.
  const hold = (event: Event) => { if (!opensAside(event as MouseEvent)) return; const row = pressed(event); if (row && linkOf(row)) event.preventDefault(); };
  for (const row of Array.from(own()?.querySelectorAll<HTMLTableRowElement>(`:scope > ${ROW}`) ?? [])) if (isEntry(row) && !linkOf(row)) report(row);
  const listeners = [['click', open], ['auxclick', open], ['mousedown', hold]] as const;
  for (const [type, listener] of listeners) table.addEventListener(type, listener);
  return { destroy() { for (const [type, listener] of listeners) table.removeEventListener(type, listener); } };
}
