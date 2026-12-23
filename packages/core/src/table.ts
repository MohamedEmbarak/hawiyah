// What the tables of the adapters decide in the same way: the attributes that a column gives to its cells, the order and the
// groups of the rows, the direction of the next sort, the smallest width, and when the scrolling area is a tab stop.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { focusedBeside } from './dialog.js';
import type { Option } from './options.js';
import { observeOverflow } from './overflow.js';
import type { OverflowEdges, OverflowObserver } from './overflow.js';
import { prepareRemovalFocus } from './removal-focus.js';
import { sortRows } from './sort.js';
import type { SortValue } from './sort.js';
import { hasText, warnInDevelopment } from './text.js';
import { focusClickedTrigger } from './trigger-focus.js';

export type SortDirection = 'ascending' | 'descending';

/** The options of a column that every adapter has and that do not depend on how it renders. */
export interface TableColumnOptions {
  key: string;
  numeric?: boolean | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  nowrap?: boolean | undefined;
  width?: string | undefined;
  minWidth?: string | undefined;
  sticky?: 'start' | 'end' | undefined;
  rowHeader?: boolean | undefined;
}
/** Attributes by name. One without a value is not written. */
export type TableAttributes = Record<string, string | undefined>;
export interface TableColumnParts<Column> {
  column: Column;
  /** For the `th` above the column. */
  head: TableAttributes;
  /** For the cells of the body and of the footer. */
  cell: TableAttributes;
}

const given = (value: unknown) => value ? 'true' : undefined;

/** The columns with the attributes of their cells. A column can only stay in view when it is the first or the last one, so
 * `sticky` anywhere else is reported once in development and has no effect. */
export function getTableColumns<Column extends TableColumnOptions>(component: string, columns: readonly Column[]): TableColumnParts<Column>[] {
  return columns.map((column, index) => {
    const outer = column.sticky === 'start' ? index === 0 : column.sticky === 'end' && index === columns.length - 1;
    if (column.sticky && !outer) warnInDevelopment(`${component}\0sticky\0${column.key}`, `Hawiyah: ${component} keeps only its first column at the start ("start") and its last column at the end ("end") in view, so "sticky" of the column "${column.key}" has no effect.`);
    const common = { 'data-numeric': given(column.numeric), 'data-align': column.align, 'data-sticky': outer ? column.sticky : undefined };
    return { column, head: { ...common, 'data-wrap': given(hasText(column.width)) }, cell: { ...common, 'data-nowrap': given(column.nowrap) } };
  });
}

/** The variants that a table still has. `bordered` has become `dividers="grid"`, so an unknown one is reported once in development. */
export function checkTableVariant(component: string, variant: string | undefined): void {
  if (variant === undefined || variant === 'default' || variant === 'striped') return;
  warnInDevelopment(`${component}\0variant\0${variant}`, `Hawiyah: ${component} has no variant "${variant}"${variant === 'bordered' ? '. Write dividers="grid" for lines between all cells' : ''}.`);
}

/** A row that the reader chooses or opens needs a key of its own: its position names another row after a sort. */
export function checkTableRowKey(component: string, rowKey: unknown, when: string): void {
  if (!rowKey) warnInDevelopment(`${component}\0rowKey`, `Hawiyah: ${component} requires "rowKey" when ${when}, because the position of a row names another row after a sort.`);
}

/** The ids that name a control inside a cell: the heading of its row, then that of its column. */
export function getTableCellName(component: string, columnId: string, rowId: string | undefined): string {
  if (!rowId) warnInDevelopment(`${component}\0labelledBy`, `Hawiyah: ${component} has no column with "rowHeader", so "labelledBy" names a control by its column alone and every row has the same name.`);
  return rowId ? `${rowId} ${columnId}` : columnId;
}

/** The smallest width of a table with fixed widths: one width for each column, its smallest one, else its own, else 8rem, and
 * the width of the columns that the table adds itself. A percentage counts from the visible area. */
export function getTableMinSize(columns: readonly TableColumnOptions[], controls: number): string | undefined {
  const sizes = [...Array.from({ length: controls }, () => 'var(--hw-table-control-inline-size, 3rem)'), ...columns.map(({ minWidth, width }) => hasText(minWidth) ? minWidth! : hasText(width) ? width! : '8rem')];
  return sizes.length ? `calc(${sizes.join(' + ')})` : undefined;
}

/** 0 and `false` are values, an empty text is none. */
export function isMissingValue(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/** What a column is sorted by: its own function, else the value under its key. Where the table prints a word for a missing
 * value, an empty text counts as missing too, so that all the rows with that word stand last. */
export function getTableSortValue<Row>(column: { key: string; cell?: unknown; sortValue?: ((row: Row) => SortValue) | undefined }, printsMissing: boolean): string | ((row: Row) => SortValue) {
  if (column.sortValue) return column.sortValue;
  if (!printsMissing || column.cell) return column.key;
  return row => { const value = (row as Record<string, unknown>)[column.key]; return isMissingValue(value) ? null : value as SortValue; };
}

/** The direction that the next activation of a sort button gives: the first one of the column, and then the other one. */
export function getNextSortDirection(column: { key: string; sortStart?: SortDirection | undefined }, sortKey: string, sortDirection: SortDirection | ''): SortDirection {
  if (column.key !== sortKey || !sortDirection) return column.sortStart === 'descending' ? 'descending' : 'ascending';
  return sortDirection === 'ascending' ? 'descending' : 'ascending';
}

/** The icon of a sort button. `direction` is that of the column, and nothing for one that is not sorted. */
export function getSortIcon(direction: SortDirection | '' | undefined): 'arrow-up-02' | 'arrow-down-02' | 'arrow-data-transfer-vertical' {
  return direction === 'ascending' ? 'arrow-up-02' : direction === 'descending' ? 'arrow-down-02' : 'arrow-data-transfer-vertical';
}

export interface TableRowGroup<Row> {
  /** The heading of the group, absent where the rows have none. */
  group?: string;
  /** `index` counts through all groups, in the order in which the rows are shown. */
  rows: { row: Row; index: number }[];
}
/** The rows in the order in which they are shown. The groups keep the order in which they first appear in `rows`; a sort
 * changes the order inside each of them. Without `getRowGroup` there is one group without a heading. */
export function arrangeTableRows<Row>(rows: readonly Row[], { getRowGroup, sort }: {
  getRowGroup?: ((row: Row) => string) | undefined;
  sort?: { by: string | ((row: Row) => SortValue); direction: SortDirection; locale: string | string[] } | undefined;
} = {}): TableRowGroup<Row>[] {
  const groups = new Map<string | undefined, Row[]>();
  for (const row of rows) { const group = getRowGroup?.(row); const held = groups.get(group); if (held) held.push(row); else groups.set(group, [row]); }
  let index = 0;
  return [...groups].map(([group, members]) => {
    const ordered = (sort ? sortRows(members as (Row & object)[], sort.by, sort.direction, sort.locale) : members).map(row => ({ row, index: index++ }));
    return group === undefined ? { rows: ordered } : { group, rows: ordered };
  });
}

/** The rows as entries of a list, for the helpers that check one or all of them. One that is not available keeps its state. */
export function getTableRowOptions<Row>(rows: readonly Row[], rowKey: (row: Row, index: number) => unknown, available?: (row: Row) => boolean): Option[] {
  return rows.map((row, index) => ({ value: String(rowKey(row, index)), label: '', disabled: available ? !available(row) : false }));
}

/** Names that an application may put on a row or a cell. What acts or names the structure of the table stays with the table. */
const ROW_ATTRIBUTE = /^(?:class|className|style|title|lang|dir|data-.+|aria-.+)$/;
/** The attributes that `getRowProps` may give to a row: no handler, no id and no role. */
export function getTableRowAttributes<Attributes extends object>(attributes: Attributes | null | undefined): Partial<Attributes> {
  return Object.fromEntries(Object.entries(attributes ?? {}).filter(([name]) => ROW_ATTRIBUTE.test(name))) as Partial<Attributes>;
}

/** What the reader asked for with a sort button, until it is on the page. */
export interface SortReport {
  /** The reader has activated a sort button. `rows` are the ones that are shown at this moment. */
  ask(sort: { sortKey: string; sortDirection: SortDirection }, rows: unknown): void;
  /** Called after each render. True once, when the rows stand in the order that was asked for: at once where the table sorts
   * itself, and where a server does when other rows have come or loading has ended. */
  settle(now: { sortKey: string; sortDirection: SortDirection | ''; rows: unknown; loading: boolean; server: boolean }): boolean;
}
export function createSortReport(): SortReport {
  let asked: { sortKey: string; sortDirection: SortDirection; rows: unknown; loaded: boolean } | undefined;
  return {
    ask(sort, rows) { asked = { ...sort, rows, loaded: false }; },
    settle({ sortKey, sortDirection, rows, loading, server }) {
      if (!asked) return false;
      if (loading) asked.loaded = true;
      if (sortKey !== asked.sortKey || sortDirection !== asked.sortDirection || (server && (loading || (rows === asked.rows && !asked.loaded)))) return false;
      asked = undefined;
      return true;
    },
  };
}

/**
 * The bar with the actions for the chosen rows goes when none is chosen any more, often in answer to one of its own buttons.
 * When it held the focus then, the focus goes to the box that chooses all rows. An adapter calls `settle` after each render.
 */
export function observeTableBulk(root: HTMLElement): { settle(): void; destroy(): void } {
  let restore: (() => void) | undefined;
  const controlOf = ({ target }: Event) => {
    const element = target as Element | null; const bar = element?.closest?.('.hw-table-bulk-actions');
    return bar && root.contains(bar) ? element!.closest<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]') : undefined;
  };
  const hold = (event: Event) => {
    const control = controlOf(event); if (!control) return;
    if (event.type === 'click') focusClickedTrigger(control);
    restore = prepareRemovalFocus(root, control, { item: '.hw-table-bulk-actions', control: 'button', fallback: root.querySelector<HTMLElement>('thead .hw-table-select input') });
  };
  if (!getView(root)) return { settle() {}, destroy() {} };
  // Before the handler of the button itself, which may take the bar away.
  const scope = createCleanup(); for (const type of ['focusin', 'click']) scope.listen(root, type, hold, true);
  return { settle() { restore?.(); }, destroy() { scope.destroy(); restore = undefined; } };
}

export interface TableArea {
  /** The sides behind which something is hidden. */
  overflow: OverflowEdges;
  /** Whether the area scrolls in one of the two directions, so that the keyboard needs it as a tab stop. */
  scrolls: boolean;
}
export interface TableAreaObserver { refresh(): void; destroy(): void }

const STICKY_START = '--hw-table-sticky-start-size';
const STICKY_END = '--hw-table-sticky-end-size';
const CAPTION = '--hw-table-caption-size';
const FOOTER = '--hw-table-footer-size';
const CORRECTION = '--hw-table-scroll-correction';

const misplacing = new WeakMap<Document, boolean>();
/**
 * Whether the browser places a child that stays in view wrong in a right-to-left area. Safari counts the way that the area
 * has scrolled from its far end, so the child stands off by all that the area hides. A small area shows it, once for a page.
 */
function misplacesStickyChildren(document: Document): boolean {
  const known = misplacing.get(document); if (known !== undefined) return known;
  const add = (parent: HTMLElement, styles: Record<string, string>) => { const part = document.createElement('div'); Object.assign(part.style, styles); parent.append(part); return part; };
  const area = add(document.body, { position: 'fixed', visibility: 'hidden', direction: 'rtl', overflow: 'auto', display: 'grid', width: '10px' });
  add(area, { width: '30px', height: '1px', gridArea: '1 / 1' });
  const child = add(area, { position: 'sticky', left: '0', width: '1px', height: '1px', gridArea: '1 / 1', justifySelf: 'end' });
  const misplaced = Math.abs(child.getBoundingClientRect().left - area.getBoundingClientRect().left) > 1;
  area.remove(); misplacing.set(document, misplaced);
  return misplaced;
}

/**
 * Watches the scrolling area of a table and says which sides hide something and whether the area has to be a tab stop. The
 * tab stop stays while the area holds the focus, also when nothing is hidden any more, because the focus would be lost with
 * it. It is asked for the first time when the area has a size; until then the tab stop of the markup stays.
 *
 * `observeOverflow` writes the visible width and the height of the header. This adds the widths of the columns and the height
 * of the totals that stay in view, so that the browser does not scroll a control under them, the height of the caption,
 * below which the shadows begin, and in Safari by how much it would place the shadows wrong in right-to-left text.
 */
export function observeTableArea(area: HTMLElement, onChange: (area: TableArea) => void): TableAreaObserver {
  if (!getView(area)) return { refresh() {}, destroy() {} };
  const scope = createCleanup(); let inline: OverflowEdges | undefined; let block: OverflowEdges | undefined; let last: TableArea | undefined;
  const report = () => {
    if (scope.destroyed || inline === undefined) return;
    const holdsFocus = !!last?.scrolls && focusedBeside(area) === area;
    const scrolls = inline !== 'none' || (block !== undefined && block !== 'none') || holdsFocus;
    if (last && last.overflow === inline && last.scrolls === scrolls) return;
    last = { overflow: inline, scrolls }; onChange(last);
  };
  const styleOf = getView(area)!.getComputedStyle.bind(getView(area));
  const measureParts = () => {
    const write = (name: string, size: number) => { if (size > 1) writeProperty(area, name, pixels(size)); else removeProperties(area, name); };
    // The cells of a row, because those of the header can stay in view for the sake of the top alone.
    const cells = Array.from(area.querySelector('table > tbody > tr:not(.hw-table-details, .hw-table-group)')?.children ?? []);
    const width = (side: 'start' | 'end') => cells.reduce((sum, cell) => cell.getAttribute('data-sticky') === side && styleOf(cell).position === 'sticky' ? sum + cell.getBoundingClientRect().width : sum, 0);
    write(STICKY_START, width('start')); write(STICKY_END, width('end'));
    write(CAPTION, area.querySelector('table > caption')?.getBoundingClientRect().height ?? 0);
    const totals = area.querySelector('table > tfoot > tr > *');
    write(FOOTER, totals && styleOf(totals).position === 'sticky' ? totals.getBoundingClientRect().height : 0);
    write(CORRECTION, misplacesStickyChildren(area.ownerDocument) ? area.scrollWidth - area.clientWidth : 0);
  };
  scope.add(() => removeProperties(area, STICKY_START, STICKY_END, CAPTION, FOOTER, CORRECTION));
  const observers: OverflowObserver[] = [];
  const observe = (options: Parameters<typeof observeOverflow>[1]) => { const observer = observeOverflow(area, options); scope.add(() => observer.destroy()); observers.push(observer); };
  observe({ onChange: edges => { inline = edges; report(); } });
  observe({ axis: 'block', onChange: edges => { block = edges; report(); } });
  const table = area.querySelector('table'); const Sizes = getView(area)!.ResizeObserver;
  if (Sizes) { const sizes = new Sizes(measureParts); scope.add(() => sizes.disconnect()); sizes.observe(area); if (table) sizes.observe(table); }
  scope.listen(area, 'blur', report);
  // Chrome and Firefox leave a control where it is as soon as a few pixels of it show beside what stays in view.
  scope.listen(area, 'keyup', event => {
    const control = event.target as Element | null;
    if ((event as KeyboardEvent).key !== 'Tab' || !control || control === area) return;
    const column = control.closest('[data-sticky]'); const from = area.scrollLeft;
    control.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // A column that stays in view shows its control wherever the area has scrolled sideways.
    if (column && styleOf(column).position === 'sticky') area.scrollLeft = from;
  });
  measureParts();
  return { refresh() { if (scope.destroyed) return; for (const observer of observers) observer.refresh(); measureParts(); }, destroy: () => scope.destroy() };
}
