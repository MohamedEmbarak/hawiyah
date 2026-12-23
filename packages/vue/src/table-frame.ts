// The one drawing of Table and DataTable: the scrolling area, the caption, the columns, the rows and the totals.
// Internal: not exported from index.ts.
import { h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watch } from 'vue';
import type { PropType, Slots, VNode, VNodeChild } from 'vue';
import { bindRowLinks } from '@hawiyah/core';
import { arrangeTableRows, checkTableVariant, getNextSortDirection, getSortIcon, getTableCellName, getTableColumns, getTableMinSize, getTableRowAttributes, getTableSortValue, hasText, isMissingValue, observeReadonlyChoice, observeTableArea } from '@hawiyah/core/internal';
import type { SortDirection, SortValue, TableArea, TableAreaObserver, TableColumnParts } from '@hawiyah/core/internal';
import type { RowLinks } from '@hawiyah/core';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { hasContent, joinIds, ownText, useValue } from './shared.js';

export type TableRow = Record<string, unknown>;
/** What an application may add to a row: `class`, `style`, `title`, `lang`, `dir`, `data-*` and `aria-*`. Handlers are not passed
 * on, because a row is no control; they belong to a button or a link inside it. */
export type TableRowProps = Record<string, unknown>;
export interface TableCellContext<Row = TableRow> {
  column: TableColumn<Row>;
  /** The ids of the heading of the row and of the column, for the `aria-labelledby` of a control in the cell. */
  labelledBy: string;
}
/** Without `cell` and without a slot `cell-<key>` a column shows the row's value under `key` as text. */
export interface TableColumn<Row = TableRow> {
  /** The field of the row that the column shows, or any name for a column with a cell of its own. */
  key: string;
  /** The text of the column. A heading of other content is the slot `header-<key>`. */
  label: string;
  /** Prints the heading for screen readers alone, for a column of actions, avatars or status icons. */
  labelHidden?: boolean;
  cell?: (row: Row, index: number, context: TableCellContext<Row>) => VNodeChild;
  /** The cell names its row and is a `th`. */
  rowHeader?: boolean;
  /** Figures: they stand at the right edge in both directions, so that the units line up, and do not wrap. */
  numeric?: boolean;
  /** Wins over `numeric`. */
  align?: 'start' | 'center' | 'end';
  /** Keeps the cells on one line, for dates, reference numbers and amounts. */
  nowrap?: boolean;
  /** A CSS length or a percentage. A wish with `layout="auto"`, the width with `layout="fixed"`. */
  width?: string;
  minWidth?: string;
  /** A word in place of a missing value, such as "Not provided". Wins over that of the table. */
  missingMessage?: string;
  /** What stands below the rows, such as a sum. The application calculates it. Other content is the slot `footer-<key>`. */
  footer?: string;
  /** Keeps the first column (`start`) or the last one (`end`) in view while the others scroll. */
  sticky?: 'start' | 'end';
}
export interface SortableColumn<Row = TableRow> extends TableColumn<Row> { sortable?: boolean; sortValue?: (row: Row) => SortValue; sortStart?: SortDirection }

/** The props of Table and DataTable. */
export const tableProps = {
  variant: String as PropType<'default' | 'striped'>,
  /** `sm` is the compact and `lg` the spacious row of the Platforms Code. */
  size: String as PropType<'sm' | 'md' | 'lg'>,
  /** The lines between the cells. Default `rows`. */
  dividers: String as PropType<'rows' | 'columns' | 'grid' | 'none'>,
  /** `false` takes the border and the surface away and lines the text up with the page. */
  container: { type: Boolean, default: true },
  /** `fixed`: the widths come from the columns alone, so nothing moves when other rows come. */
  layout: String as PropType<'auto' | 'fixed'>,
  /** `stack` shows each row as a block of labels and values while the table is narrower than `stackAt`. */
  responsive: String as PropType<'scroll' | 'stack'>,
  /** 40, 48 or 64rem, measured on the table itself. Default `sm`. */
  stackAt: String as PropType<'sm' | 'md' | 'lg'>,
  /** Keeps the header in view: at the top of the area with `maxHeight`, else at the top of the page while the table fits its width. */
  stickyHeader: Boolean,
  /** Keeps the totals in view. Only with `maxHeight`. */
  stickyFooter: Boolean,
  /** A CSS length. The table then scrolls in both directions inside it. */
  maxHeight: String,
  /** A press anywhere in a row follows the link in its row header cell, or the link with `data-hw-row-link`. */
  clickableRows: Boolean,
  /** Hides the caption and the description visually. The caption stays the name of the table. */
  captionHidden: Boolean,
  /** A line below the caption that describes the table. The slot `description` holds other content. */
  description: String,
  /** Attributes of the scrolling area around the table. */
  wrapperProps: Object as PropType<Record<string, unknown>>,
  rowKey: Function as PropType<(row: TableRow, index: number) => string | number>,
  /** Further attributes of a row: `class`, `style`, `data-*`, `aria-*`. What the table writes itself wins. */
  getRowProps: Function as PropType<(row: TableRow, index: number) => TableRowProps | undefined>,
  /** The heading under which a row stands. Rows with the same one form a group, in the order in which the headings first appear. */
  getRowGroup: Function as PropType<(row: TableRow) => string>,
  /** Makes the heading of a group a button that closes and opens it. */
  collapsibleGroups: Boolean,
  /** The headings of the groups that are closed. */
  collapsedGroups: Array as PropType<readonly string[]>,
  defaultCollapsedGroups: { type: Array as PropType<readonly string[]>, default: () => [] },
  /** A word in place of a missing value, in every column without a cell of its own. */
  missingMessage: String,
  /** Shows that rows are on their way: placeholders while there are none, and a line below the header beside those that are there. */
  loading: Boolean,
  /** The number of placeholder rows. Default 5. */
  skeletonRows: { type: Number, default: 5 },
} as const;

/** The sort that DataTable adds. */
interface TableSort { key: string; direction: SortDirection; locale: string | undefined; hint: string | undefined; change: (column: SortableColumn) => void; name: (column: SortableColumn, next: SortDirection) => string | undefined }
/** The choice of rows that DataTable adds. */
interface TableSelection {
  type: 'checkbox' | 'radio'; name: string | undefined; required: boolean;
  /** The text of the header cell of the column: the name of the box for all rows, or the text above the radios. */
  label: string | undefined; all: 'all' | 'some' | 'none'; toggleAll: () => void;
  has: (key: string) => boolean; choose: (key: string, checked: boolean) => void;
  rowName: (row: TableRow) => string | undefined; available: (row: TableRow) => boolean;
  /** Why a row cannot be chosen. It stands in the row header cell. */
  reason: (row: TableRow) => string | undefined;
}
/** The details that DataTable opens below a row. */
interface TableDetails {
  /** The hidden text of the header cell, or the name of the button that opens and closes all rows. */
  label: string | undefined; allLabel: string | undefined; all: boolean; toggleAll: () => void;
  has: (key: string) => boolean; toggle: (key: string, open: boolean) => void;
  rowName: (row: TableRow) => string | undefined; available: (row: TableRow) => boolean; render: (row: TableRow, index: number) => VNodeChild;
}
export interface TableFrameState {
  columns: readonly SortableColumn[] | undefined;
  rows: readonly TableRow[];
  caption: string | undefined;
  /** The text for a table without rows. */
  emptyText: string | undefined;
  sort?: TableSort;
  selection?: TableSelection | undefined;
  details?: TableDetails | undefined;
}
interface TableFrameProps {
  variant?: string; size?: string; dividers?: string; container: boolean; layout?: string; responsive?: string; stackAt?: string; stickyHeader: boolean; stickyFooter: boolean; maxHeight?: string; clickableRows: boolean;
  captionHidden: boolean; description?: string; wrapperProps?: Record<string, unknown>; rowKey?: (row: TableRow, index: number) => string | number; getRowProps?: (row: TableRow, index: number) => TableRowProps | undefined;
  getRowGroup?: (row: TableRow) => string; collapsibleGroups: boolean; collapsedGroups?: readonly string[]; defaultCollapsedGroups: readonly string[]; missingMessage?: string; loading: boolean; skeletonRows: number;
}
type Child = VNodeChild | false;
/** A style or a class only with a value: the server would write an empty attribute for one without. */
const styled = (style: Record<string, string | undefined> | undefined | false) => style ? { style } : {};
/** The children that are there: Vue would write a comment for each of the others. */
const filled = (children: readonly Child[]) => children.filter(child => child !== false && child !== null && child !== undefined);

/** Called in setup. Returns what draws the wrapper with the table, and the table itself. */
export function useTableFrame(component: 'Table' | 'DataTable', props: TableFrameProps, attrs: Record<string, unknown>, slots: Slots, reportGroups: (groups: string[]) => void) {
  const id = useId(), table = ref<HTMLTableElement>(), wrapper = ref<HTMLElement>(), area = ref<TableArea>();
  const closed = useValue<readonly string[]>(() => props.collapsedGroups, props.defaultCollapsedGroups, groups => reportGroups([...groups]));
  let state: TableFrameState | undefined, areaObserver: TableAreaObserver | undefined, links: RowLinks | undefined, guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  const bindLinks = () => { links?.destroy(); links = props.clickableRows && table.value ? bindRowLinks(table.value) : undefined; };
  const inputs = () => [...table.value?.querySelectorAll<HTMLInputElement>('.hw-table-select > label > input') ?? []].filter(input => input.closest('table') === table.value);
  /** The boxes show the state: after a render, after a reset, and after a choice that the application did not accept. */
  const show = () => {
    const selection = state?.selection; if (!selection) return;
    for (const input of inputs()) {
      const all = input.closest('thead') !== null;
      input.checked = all ? selection.all === 'all' : selection.has(input.value);
      if (all) input.indeterminate = selection.all === 'some';
    }
  };
  const release = () => { for (const guard of guards) guard.destroy(); guards = []; };
  const refresh = () => { release(); guards = inputs().filter(input => input.getAttribute('aria-disabled') === 'true').map(observeReadonlyChoice); show(); };
  onMounted(() => { if (wrapper.value) areaObserver = observeTableArea(wrapper.value, next => { area.value = next; }); bindLinks(); refresh(); });
  onUpdated(refresh);
  watch(() => props.clickableRows, bindLinks, { flush: 'post' });
  onBeforeUnmount(() => { areaObserver?.destroy(); links?.destroy(); release(); });

  const render = (next: TableFrameState): VNode => {
    state = next;
    const { columns, rows, sort, selection, details } = next;
    const look = (props.variant ?? attrs['data-variant']) as string | undefined;
    checkTableVariant(component, look);
    const stack = props.responsive === 'stack';
    // The adapters write the roles that a browser takes away from the rows once they are blocks, at every width.
    const role = (name: string) => stack ? name : undefined;
    const cellLabel = (content: Child) => stack && h('span', { class: 'hw-table-cell-label', 'aria-hidden': 'true' }, [content]);
    const headId = (position: number) => `${id}-column-${position}`, rowId = (index: number) => `${id}-row-${index}`, detailsId = (index: number) => `${id}-details-${index}`, reasonId = (index: number) => `${id}-reason-${index}`;
    const caption = slots.caption?.() ?? next.caption, named = hasContent(caption), description = slots.description?.() ?? props.description, described = hasContent(description);

    const parts = columns && getTableColumns(component, columns);
    const titleAt = columns?.findIndex(column => column.rowHeader) ?? -1;
    const controls = (details ? 1 : 0) + (selection ? 1 : 0), width = (columns?.length ?? 0) + controls || 1;
    // Beside a first column that stays in view the columns of the table itself stay as well.
    const held = parts?.[0]?.head['data-sticky'] === 'start' ? 'start' : undefined;
    const words = ownText(component, 'missingMessage', props.missingMessage);
    const missingText = (column: TableColumn) => ownText(component, 'missingMessage', column.missingMessage) ?? words;
    const cellOf = (column: TableColumn) => slots[`cell-${column.key}`] ?? column.cell;

    const sorted = sort && columns?.find(column => column.key === sort.key);
    const groups = arrangeTableRows(rows, {
      getRowGroup: props.getRowGroup,
      sort: sort?.key && sort.locale ? { by: sorted ? getTableSortValue({ ...sorted, cell: cellOf(sorted) }, missingText(sorted) !== undefined) : sort.key, direction: sort.direction, locale: sort.locale } : undefined,
    });

    const heading = ({ column, head }: TableColumnParts<SortableColumn>, position: number) => {
      const content = slots[`header-${column.key}`]?.({ column }) ?? column.label, shown = column.labelHidden ? h('span', { class: 'hw-sr-only' }, content) : content;
      const active = sort?.key === column.key, actions = slots[`header-actions-${column.key}`]?.({ column });
      const label = sort && column.sortable
        ? h(Button, { variant: 'ghost', 'data-hw-sort': column.key, 'aria-label': sort.name(column, getNextSortDirection(column, sort.key, sort.direction)), onClick: () => sort.change(column) }, () => [shown, h(Icon, { name: getSortIcon(active ? sort.direction : undefined), size: 'sm' })])
        : hasContent(actions) ? h('span', { class: 'hw-table-heading-label' }, [shown]) : shown;
      return h('th', { key: column.key, id: headId(position), scope: 'col', role: role('columnheader'), 'aria-sort': sort && column.sortable ? active ? sort.direction : 'none' : undefined, ...styled(column.minWidth ? { minInlineSize: column.minWidth } : undefined), ...head },
        hasContent(actions) ? h('div', { class: 'hw-table-heading' }, [label, h('span', { class: 'hw-table-heading-actions' }, actions)]) : [label]);
    };
    const cell = ({ column, cell: attributes }: TableColumnParts<SortableColumn>, position: number, row: TableRow, index: number) => {
      const title = position === titleAt, value = row[column.key], reason = position === Math.max(titleAt, 0) ? selection?.reason(row) : undefined;
      const context = { row, index, column, get labelledBy() { return getTableCellName(component, headId(position), titleAt < 0 ? undefined : rowId(index)); } };
      const content = slots[`cell-${column.key}`]?.(context) ?? column.cell?.(row, index, context)
        ?? (!isMissingValue(value) ? String(value) : missingText(column) && !cellOf(column) ? h('span', { class: 'hw-table-missing' }, missingText(column)) : '');
      return h(column.rowHeader ? 'th' : 'td', { key: column.key, id: title ? rowId(index) : undefined, scope: column.rowHeader ? 'row' : undefined, role: role(column.rowHeader ? 'rowheader' : 'cell'), ...attributes },
        filled([!title && cellLabel(column.label), content, reason && h('span', { class: 'hw-table-reason', id: reasonId(index) }, reason)]));
    };
    const line = (row: TableRow, index: number): VNode[] => {
      const key = props.rowKey?.(row, index) ?? index, name = String(key), open = Boolean(details?.available(row) && details.has(name));
      // A box that is not available stays a tab stop while it can say why. The arrow keys choose a radio while they move, so that one is disabled.
      const reason = selection?.reason(row), available = !selection || selection.available(row), blocked = !available && Boolean(reason) && selection?.type === 'checkbox';
      const main = h('tr', mergeProps(getTableRowAttributes(props.getRowProps?.(row, index)), { key, role: role('row') }, selection ? { 'data-selected': selection.has(name) ? 'true' : undefined } : {}), filled([
        details && h('td', { class: 'hw-table-expand', role: role('cell'), 'data-sticky': held }, details.available(row)
          ? [h(Button, { class: 'hw-icon-button', variant: 'ghost', size: 'sm', 'aria-label': details.rowName(row), 'aria-expanded': open, 'aria-controls': open ? detailsId(index) : undefined, onClick: () => details.toggle(name, !open) }, () => h(Icon, { name: 'arrow-down-01' }))] : []),
        selection && h('td', { class: 'hw-table-select', role: role('cell'), 'data-sticky': held }, [h('label', { class: 'hw-table-select-target' }, [h('input', {
          class: `hw-${selection.type}`, type: selection.type, name: available ? selection.name : undefined, value: name, checked: selection.has(name), required: selection.type === 'radio' && selection.required ? true : undefined,
          disabled: !available && !blocked, 'aria-disabled': blocked || undefined, 'aria-label': selection.rowName(row), 'aria-describedby': reason ? reasonId(index) : undefined,
          onChange: (event: Event) => { if (available) selection.choose(name, (event.currentTarget as HTMLInputElement).checked); void nextTick(show); },
        })])]),
        ...parts!.map((part, position) => cell(part, position, row, index)),
      ]));
      return open ? [main, h('tr', { key: `${name}-details`, class: 'hw-table-details', id: detailsId(index), role: role('row') }, [h('td', { colspan: width, role: role('cell') }, [details!.render(row, index)])])] : [main];
    };
    const group = (title: string | undefined, members: { row: TableRow; index: number }[], position: number) => {
      const isClosed = props.collapsibleGroups && title !== undefined && closed.value.value.includes(title);
      const content = title === undefined ? undefined : slots['row-group']?.({ group: title, rows: members.map(({ row }) => row) }) ?? title;
      const toggle = () => { const held = closed.asked(); closed.set(held.includes(title!) ? held.filter(other => other !== title) : [...held, title!]); };
      return h('tbody', { key: title ?? position, role: role('rowgroup') }, filled([
        title !== undefined && h('tr', { class: 'hw-table-group', role: role('row') }, [h('th', { scope: 'rowgroup', colspan: width, role: role('rowheader') }, props.collapsibleGroups
          ? [h('button', { type: 'button', class: 'hw-table-group-toggle', 'aria-expanded': !isClosed, onClick: toggle }, content)] : content)]),
        ...isClosed ? [] : members.flatMap(({ row, index }) => line(row, index)),
      ]));
    };
    /** The empty cells of the columns of the table itself, in a placeholder row and in the totals. */
    const spare = () => [details && h('td', { class: 'hw-table-expand', role: role('cell'), 'data-sticky': held }), selection && h('td', { class: 'hw-table-select', role: role('cell'), 'data-sticky': held })];
    const footerOf = (column: SortableColumn) => slots[`footer-${column.key}`]?.({ column, rows }) ?? column.footer;
    const empty = slots.empty?.();

    const contents = !parts ? slots.default?.() ?? [] : [
      parts.some(({ column }) => column.width) && h('colgroup', {}, filled([details && h('col', { class: 'hw-table-control' }), selection && h('col', { class: 'hw-table-control' }), ...parts.map(({ column }) => h('col', { key: column.key, ...styled(column.width ? { inlineSize: column.width } : undefined) }))])),
      h('thead', { role: role('rowgroup') }, [h('tr', { role: role('row') }, filled([
        details && h('th', { class: 'hw-table-expand', scope: 'col', role: role('columnheader'), 'data-sticky': held }, [details.allLabel
          ? h(Button, { class: 'hw-icon-button', variant: 'ghost', size: 'sm', 'aria-label': details.allLabel, 'aria-expanded': details.all, onClick: details.toggleAll }, () => h(Icon, { name: 'arrow-down-01' }))
          : h('span', { class: 'hw-sr-only' }, details.label)]),
        selection && h('th', { class: 'hw-table-select', scope: 'col', role: role('columnheader'), 'data-sticky': held }, [selection.type === 'checkbox'
          ? h('label', { class: 'hw-table-select-target' }, filled([h('input', { class: 'hw-checkbox', type: 'checkbox', checked: selection.all === 'all', 'aria-label': selection.label, onChange: () => { selection.toggleAll(); void nextTick(show); } }), cellLabel(selection.label)]))
          : h('span', { class: 'hw-sr-only' }, selection.label)]),
        ...parts.map(heading),
      ]))]),
      ...rows.length ? groups.map(({ group: title, rows: members }, position) => group(title, members, position)) : [h('tbody', { role: role('rowgroup') }, props.loading
        ? Array.from({ length: props.skeletonRows }, (_, index) => h('tr', { key: index, role: role('row') }, filled([...spare(), ...parts.map(({ column, cell: attributes }) => h('td', { key: column.key, role: role('cell'), ...attributes }, filled([cellLabel(column.label), h('span', { class: 'hw-skeleton', 'data-variant': 'text', 'aria-hidden': 'true' })])))])))
        : [h('tr', { role: role('row') }, [h('td', { ...hasContent(empty) ? { class: 'hw-table-empty' } : {}, colspan: width, role: role('cell') }, hasContent(empty) ? empty : next.emptyText)])])],
      parts.some(({ column }) => column.footer !== undefined || slots[`footer-${column.key}`]) && rows.length > 0 && h('tfoot', { role: role('rowgroup') }, [h('tr', { role: role('row') }, filled([...spare(), ...parts.map(({ column, cell: attributes }, position) => {
        const content = footerOf(column), header = column.rowHeader && hasContent(content);
        return h(header ? 'th' : 'td', { key: column.key, scope: header ? 'row' : undefined, role: role(header ? 'rowheader' : 'cell'), ...attributes }, filled([hasContent(content) && !(header && position === titleAt) && cellLabel(column.label), content]));
      })]))]),
    ];

    const scrolls = area.value?.scrolls !== false;
    return h('div', mergeProps({
      class: 'hw-table-wrap', tabindex: scrolls ? 0 : undefined, role: scrolls && named ? 'region' : undefined, 'aria-labelledby': scrolls && named ? id : undefined,
      'data-overflow': area.value?.overflow, 'data-responsive': stack ? 'stack' : undefined, 'data-stack-at': stack ? props.stackAt : undefined, 'data-container': props.container ? undefined : 'false',
      ...styled(props.maxHeight ? { '--hw-table-max-block-size': props.maxHeight } : undefined),
    }, props.wrapperProps ?? {}, { ref: wrapper }), [h('table', mergeProps({ 'aria-labelledby': named && described ? id : undefined, ...styled(props.layout === 'fixed' && columns ? { minInlineSize: getTableMinSize(columns, controls) } : undefined) }, attrs, {
      ref: table, class: 'hw-table', role: role('table') ?? attrs.role, 'aria-describedby': joinIds(attrs['aria-describedby'], named && described && `${id}-description`), 'aria-busy': props.loading ? true : attrs['aria-busy'],
      'data-variant': look, 'data-size': props.size ?? attrs['data-size'], 'data-dividers': props.dividers, 'data-layout': props.layout === 'fixed' ? 'fixed' : undefined, 'data-sticky-header': props.stickyHeader ? 'true' : undefined, 'data-sticky-footer': props.stickyFooter ? 'true' : undefined,
      'data-loading': props.loading ? 'true' : undefined, 'data-clickable-rows': props.clickableRows ? 'true' : undefined,
    }), filled([
      named && h('caption', { id: described ? undefined : id, ...props.captionHidden ? { class: 'hw-sr-only' } : {} }, filled([
        ...described ? [h('span', { class: 'hw-table-caption-title', id }, caption), h('span', { class: 'hw-table-description', id: `${id}-description` }, description)] : [caption],
        sort?.hint && columns?.some(column => column.sortable) && h('span', { class: 'hw-sr-only' }, ` ${sort.hint}`),
      ])),
      ...contents,
    ]))]);
  };
  return { render, table, show };
}
