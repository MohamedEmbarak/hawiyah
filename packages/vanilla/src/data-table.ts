import { normalizeDigits, sortRows } from '@hawiyah/core';
import { createCleanup, hasText, isDisabled, requireText } from '@hawiyah/core/internal';
import { emit, eventElement, remember, buttonType, blocked } from './dom.js';

export type SortDirection = 'ascending' | 'descending';
/** `locale` (or data-hw-locale on the root) collates text when sorting and is required when the table has a [data-hw-sort] button. Without it the controller warns in development, updates aria-sort and emits as usual, and keeps the rows in their source order. */
export interface DataTableOptions { locale?: string; onSortKeyChange?: (key: string) => void; onSortDirectionChange?: (direction: SortDirection) => void }
/** `sortKey` and `sortDirection` are '' while the table is not sorted. */
export interface DataTableController { readonly sortKey: string; readonly sortDirection: SortDirection | ''; sort(key: string, direction?: SortDirection): void; destroy(): void }
export function createDataTable(root: HTMLElement, options: DataTableOptions = {}): DataTableController {
  const table = root.tagName === 'TABLE' ? root as HTMLTableElement : root.querySelector<HTMLTableElement>('table');
  if (!table || !table.tBodies.length) throw new Error('Hawiyah: a data table requires a native table and tbody.');
  const buttons = [...table.querySelectorAll<HTMLElement>('[data-hw-sort]')]; const headers = [...table.querySelectorAll<HTMLTableCellElement>('thead th[data-hw-key]')]; const scope = createCleanup();
  headers.forEach(header => { remember(scope, header, ['aria-sort', 'scope']); header.scope = 'col'; if (buttons.some(button => button.dataset.hwSort === header.dataset.hwKey)) header.setAttribute('aria-sort', 'none'); });
  buttons.forEach(button => buttonType(scope, button));
  const bodies = [...table.tBodies].map(body => ({body, rows: [...body.rows], children: [...body.childNodes]}));
  // Preserve authored row nodes, handlers, and inter-row text/comments on cleanup.
  bodies.forEach(({body, children}) => scope.add(() => { const added = [...body.childNodes].filter(node => !children.includes(node)); body.replaceChildren(...children, ...added); }));
  const locale = () => { const value = options.locale ?? root.dataset.hwLocale; return hasText(value) ? value : undefined; };
  if (buttons.length) requireText('DataTable', 'locale', locale(), 'a column is sortable');
  let sortKey = ''; let sortDirection: SortDirection | '' = '';
  const sort = (key: string, direction?: SortDirection) => {
    const header = headers.find(header => header.dataset.hwKey === key); const button = buttons.find(button => button.dataset.hwSort === key);
    if (scope.destroyed || blocked(root) || !header || !button || isDisabled(button)) return;
    const previousKey = sortKey; const previousDirection = sortDirection;
    const nextDirection = sortDirection = direction ?? (sortKey === key && sortDirection === 'ascending' ? 'descending' : 'ascending'); sortKey = key;
    headers.forEach(header => { if (buttons.some(button => button.dataset.hwSort === header.dataset.hwKey)) header.setAttribute('aria-sort', header.dataset.hwKey === key ? nextDirection : 'none'); });
    const collation = locale(); if (collation !== undefined) bodies.forEach(({body, rows}) => {
      const currentRows = [...body.rows]; const ordered = [...rows.filter(row => currentRows.includes(row)), ...currentRows.filter(row => !rows.includes(row))];
      const records = ordered.map(row => { const cell = row.cells[header.cellIndex]; const raw = cell?.dataset.hwSortValue ?? cell?.textContent?.trim() ?? ''; const numeric = Number(normalizeDigits(raw).replace(/[,٬\s]/gu, '').replace(/٫/gu, '.')); return { row, value: header.dataset.hwType === 'number' ? raw && Number.isFinite(numeric) ? numeric : null : raw }; });
      sortRows(records, 'value', nextDirection, collation).forEach(record => body.append(record.row));
    });
    emit<'DataTable'>(root, { sortKey, sortDirection });
    if (previousKey !== key) options.onSortKeyChange?.(key);
    if (previousDirection !== nextDirection) options.onSortDirectionChange?.(nextDirection);
  };
  scope.listen(table, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-sort]'); if (button && buttons.includes(button)) { event.preventDefault(); sort(button.dataset.hwSort!); } });
  return { get sortKey() { return sortKey; }, get sortDirection() { return sortDirection; }, sort, destroy: () => scope.destroy() };
}
