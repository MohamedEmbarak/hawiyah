'use client';
// The one drawing of Table and DataTable: the scrolling area, the caption, the columns, the rows and the totals.
// Internal: not exported from index.ts.
import { Fragment, isValidElement, useEffect, useId, useRef, useState } from 'react';
import type { AriaAttributes, ComponentPropsWithRef, CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';
import { bindRowLinks } from '@hawiyah/core';
import { arrangeTableRows, checkTableVariant, getNextSortDirection, getSortIcon, getTableCellName, getTableColumns, getTableMinSize, getTableRowAttributes, getTableSortValue, hasText, isMissingValue, observeReadonlyChoice, observeTableArea, warnInDevelopment } from '@hawiyah/core/internal';
import type { SortDirection, TableArea, TableColumnParts } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { cssValue, cx, descriptionIds, ownText, useControllable, useControlRef } from './shared.js';

/** What an application may add to a row: classes, styles, a title, a language, `data-*` and `aria-*`. Handlers are not passed
 * on, because a row is no control; they belong to a button or a link inside it. */
export type TableRowProps = Pick<HTMLAttributes<HTMLTableRowElement>, 'className' | 'style' | 'title' | 'lang' | 'dir'> & AriaAttributes & { [name: `data-${string}`]: string | number | boolean | undefined };
export interface TableCellContext<Row> {
  column: TableColumn<Row>;
  /** The ids of the heading of the row and of the column, for the `aria-labelledby` of a control in the cell. */
  labelledBy: string;
}
/** Without `cell` a column shows the row's value under `key` as text. */
export interface TableColumn<Row> {
  /** The field of the row that the column shows, or any name for a column with a `cell`. */
  key: (keyof Row & string) | (string & {});
  /** The text of the column. A heading of other content is a `header` beside it. */
  label: ReactNode;
  /** Content of the heading in place of `label`. */
  header?: ReactNode;
  /** Controls after the heading, such as a Menu or a filter button. Each has a name of its own with the column in it. */
  headerActions?: ReactNode;
  /** Prints the heading for screen readers alone, for a column of actions, avatars or status icons. */
  labelHidden?: boolean;
  cell?: (row: Row, index: number, context: TableCellContext<Row>) => ReactNode;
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
  /** What stands below the rows, such as a sum. The application calculates it. */
  footer?: ReactNode | ((rows: readonly Row[]) => ReactNode);
  /** Keeps the first column (`start`) or the last one (`end`) in view while the others scroll. */
  sticky?: 'start' | 'end';
}
/** The look of a table and its scrolling area. */
export interface TableLook {
  variant?: 'default' | 'striped';
  /** `sm` is the compact and `lg` the spacious row of the Platforms Code. */
  size?: 'sm' | 'md' | 'lg';
  /** The lines between the cells. Default `rows`. */
  dividers?: 'rows' | 'columns' | 'grid' | 'none';
  /** `false` takes the border and the surface away and lines the text up with the page. */
  container?: boolean;
  /** `fixed`: the widths come from the columns alone, so nothing moves when other rows come. */
  layout?: 'auto' | 'fixed';
  /** `stack` shows each row as a block of labels and values while the table is narrower than `stackAt`. */
  responsive?: 'scroll' | 'stack';
  /** 40, 48 or 64rem, measured on the table itself. Default `sm`. */
  stackAt?: 'sm' | 'md' | 'lg';
  /** Keeps the header in view: at the top of the area with `maxHeight`, else at the top of the page while the table fits its width. */
  stickyHeader?: boolean;
  /** Keeps the totals in view. Only with `maxHeight`. */
  stickyFooter?: boolean;
  /** A CSS length. The table then scrolls in both directions inside it. */
  maxHeight?: string;
  /** A press anywhere in a row follows the link in its row header cell, or the link with `data-hw-row-link`. */
  clickableRows?: boolean;
  /** Hides the caption and the description visually. The caption stays the name of the table. */
  captionHidden?: boolean;
  /** A line below the caption that describes the table. */
  description?: ReactNode;
}
/** What a table does with its `rows`. */
export interface TableContent<Row> {
  rowKey?: (row: Row, index: number) => Key;
  /** Further attributes of a row: classes, styles, `data-*`, `aria-*`. What the table writes itself wins. */
  getRowProps?: (row: Row, index: number) => TableRowProps | undefined;
  /** The heading under which a row stands. Rows with the same one form a group, in the order in which the headings first appear. */
  getRowGroup?: (row: Row) => string;
  /** Content of the heading of a group in place of its text. */
  renderRowGroup?: (group: string, rows: readonly Row[]) => ReactNode;
  /** Makes the heading of a group a button that closes and opens it. */
  collapsibleGroups?: boolean;
  /** The headings of the groups that are closed. */
  collapsedGroups?: string[];
  defaultCollapsedGroups?: string[];
  onCollapsedGroupsChange?: (groups: string[]) => void;
  /** A word in place of a missing value, in every column without a `cell`. */
  missingMessage?: string;
  /** Content of the table without rows, such as an EmptyState with `variant="plain"`, in place of `emptyMessage`. */
  empty?: ReactNode;
  /** Shows that rows are on their way: placeholders while there are none, and a line below the header beside those that are there. */
  loading?: boolean;
  /** The number of placeholder rows. Default 5. */
  skeletonRows?: number;
}
/** A table without rows says so: with a text, or with a region of its own. */
export type TableEmpty = { emptyMessage: ReactNode } | { empty: ReactNode; emptyMessage?: ReactNode };

/** The sort that DataTable adds. */
interface TableSort<Row> { key: string; direction: SortDirection; locale: string | undefined; hint: string | undefined; change: (column: TableColumn<Row>) => void; name: (column: TableColumn<Row>, next: SortDirection) => string | undefined }
/** The choice of rows that DataTable adds. */
interface TableSelection<Row> {
  type: 'checkbox' | 'radio'; name: string | undefined; required: boolean | undefined;
  /** The text of the header cell of the column: the name of the box for all rows, or the text above the radios. */
  label: string | undefined; all: 'all' | 'some' | 'none'; toggleAll: () => void;
  has: (key: string) => boolean; choose: (key: string, checked: boolean) => void;
  rowName: (row: Row) => string | undefined; available: (row: Row) => boolean;
  /** Why a row cannot be chosen. It stands in the row header cell. */
  reason: (row: Row) => string | undefined;
}
/** The details that DataTable opens below a row. */
interface TableDetails<Row> {
  /** The hidden text of the header cell, or the name of the button that opens and closes all rows. */
  label: string | undefined; allLabel: string | undefined; all: boolean; toggleAll: () => void;
  has: (key: string) => boolean; toggle: (key: string, open: boolean) => void;
  rowName: (row: Row) => string | undefined; available: (row: Row) => boolean; render: (row: Row, index: number) => ReactNode;
}
export interface TableFrameProps<Row> extends Omit<ComponentPropsWithRef<'table'>, 'children'>, TableLook, TableContent<Row> {
  component: 'Table' | 'DataTable';
  columns?: readonly (TableColumn<Row> & { sortable?: boolean })[];
  rows?: readonly Row[];
  caption?: ReactNode;
  children?: ReactNode;
  /** The text for a table without rows. */
  emptyText?: ReactNode;
  wrapperProps?: ComponentPropsWithRef<'div'>;
  sort?: TableSort<Row>;
  selection?: TableSelection<Row> | undefined;
  details?: TableDetails<Row> | undefined;
  'data-variant'?: string;
  'data-size'?: string;
}

/** The scrolling area. It alone is drawn again when another side hides something. Before the first measurement it has its tab
 * stop, its role and its name, so that a table without script stays usable. */
function ScrollArea({ name, maxHeight, style, ref, ...props }: ComponentPropsWithRef<'div'> & { name: string | undefined; maxHeight: string | undefined }) {
  const [element, attach] = useControlRef<HTMLDivElement>(ref);
  const [area, setArea] = useState<TableArea>();
  useEffect(() => { if (!element.current) return; const observer = observeTableArea(element.current, setArea); return () => observer.destroy(); }, [element]);
  useEffect(() => { if (maxHeight) cssValue('--hw-table-max-block-size', maxHeight).ref(element.current); }, [element, maxHeight]);
  const scrolls = area?.scrolls !== false, region = scrolls && name !== undefined;
  return <div tabIndex={scrolls ? 0 : undefined} role={region ? 'region' : undefined} aria-labelledby={region ? name : undefined} data-overflow={area?.overflow} data-max-height={maxHeight ? 'true' : undefined} {...props} ref={attach} style={{ '--hw-table-max-block-size': maxHeight || undefined, ...style } as CSSProperties} />;
}

/** The box or the radio of a row, or the box for all of them. One that says why it is not available stays a tab stop. */
function SelectionInput({ mixed = false, blocked, ...props }: ComponentPropsWithRef<'input'> & { mixed?: boolean; blocked?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (input.current) input.current.indeterminate = mixed; });
  useEffect(() => { if (!blocked || !input.current) return; const guard = observeReadonlyChoice(input.current); return () => guard.destroy(); });
  return <input {...props} ref={input} className={`hw-${props.type}`} aria-disabled={blocked || undefined} />;
}

export function TableFrame<Row>({
  component, columns, rows = [], rowKey = (_, index) => index, caption, captionHidden, description, children, wrapperProps,
  variant, size, dividers, container = true, layout, responsive, stackAt, stickyHeader, stickyFooter, maxHeight, clickableRows,
  getRowProps, getRowGroup, renderRowGroup, collapsibleGroups, collapsedGroups, defaultCollapsedGroups, onCollapsedGroupsChange,
  missingMessage, empty, emptyText, loading, skeletonRows = 5, sort, selection, details, className, style, ref, ...props
}: TableFrameProps<Row>) {
  const id = useId();
  const [table, assignTable] = useControlRef<HTMLTableElement>(ref);
  const [closed, setClosed] = useControllable(collapsedGroups, defaultCollapsedGroups ?? [], onCollapsedGroupsChange);
  useEffect(() => { if (!clickableRows || !table.current) return; const links = bindRowLinks(table.current); return () => links.destroy(); }, [clickableRows, table]);
  const look = variant ?? props['data-variant'];
  checkTableVariant(component, look);

  const stack = responsive === 'stack', described = hasText(description), named = hasText(caption);
  // The adapters write the roles that a browser takes away from the rows once they are blocks, at every width.
  const role = (name: string) => stack ? name : undefined;
  const cellLabel = (content: ReactNode) => stack && <span className="hw-table-cell-label" aria-hidden="true">{content}</span>;
  const headId = (position: number) => `${id}-column-${position}`, rowId = (index: number) => `${id}-row-${index}`, detailsId = (index: number) => `${id}-details-${index}`, reasonId = (index: number) => `${id}-reason-${index}`;

  const parts = columns && getTableColumns(component, columns);
  const titleAt = columns?.findIndex(column => column.rowHeader) ?? -1;
  const controls = (details ? 1 : 0) + (selection ? 1 : 0), width = (columns?.length ?? 0) + controls || 1;
  // Beside a first column that stays in view the columns of the table itself stay as well.
  const held = parts?.[0]?.head['data-sticky'] === 'start' ? 'start' : undefined;
  const waiting = Boolean(loading) && !rows.length;
  const words = ownText(component, 'missingMessage', missingMessage);
  const missingText = (column: TableColumn<Row>) => ownText(component, 'missingMessage', column.missingMessage) ?? words;
  if (stack) for (const column of columns ?? []) if (isValidElement(column.label)) warnInDevelopment(`${component}\0label\0${column.key}`, `Hawiyah: ${component} repeats the label of a column in every row while the rows are blocks. Write a string in "label" of the column "${column.key}" and the content of the heading in "header".`);

  const sorted = sort && columns?.find(column => column.key === sort.key);
  const groups = arrangeTableRows(rows, {
    getRowGroup, sort: sort?.key && sort.locale ? { by: sorted ? getTableSortValue(sorted, missingText(sorted) !== undefined) : sort.key, direction: sort.direction, locale: sort.locale } : undefined,
  });

  const heading = ({ column, head }: TableColumnParts<TableColumn<Row> & { sortable?: boolean }>, position: number) => {
    const shown = column.labelHidden ? <span className="hw-sr-only">{column.header ?? column.label}</span> : column.header ?? column.label;
    const active = sort?.key === column.key, actions = hasText(column.headerActions);
    const label = sort && column.sortable
      ? <Button variant="ghost" data-hw-sort={column.key} aria-label={sort.name(column, getNextSortDirection(column, sort.key, sort.direction))} onClick={() => sort.change(column)}>{shown}<Icon name={getSortIcon(active ? sort.direction : undefined)} size="sm" /></Button>
      : actions ? <span className="hw-table-heading-label">{shown}</span> : shown;
    return <th key={column.key} id={headId(position)} scope="col" role={role('columnheader')} aria-sort={sort && column.sortable ? active ? sort.direction : 'none' : undefined} {...(column.minWidth ? cssValue('--hw-table-column-min-size', column.minWidth) : undefined)} {...head}>
      {actions ? <div className="hw-table-heading">{label}<span className="hw-table-heading-actions">{column.headerActions}</span></div> : label}
    </th>;
  };
  const cell = ({ column, cell: attributes }: TableColumnParts<TableColumn<Row>>, position: number, row: Row, index: number) => {
    const title = position === titleAt, value = (row as Record<string, unknown>)[column.key], reason = position === Math.max(titleAt, 0) ? selection?.reason(row) : undefined;
    const content = column.cell ? column.cell(row, index, { column, get labelledBy() { return getTableCellName(component, headId(position), titleAt < 0 ? undefined : rowId(index)); } })
      : !isMissingValue(value) ? String(value) : missingText(column) ? <span className="hw-table-missing">{missingText(column)}</span> : '';
    const inner = <>{!title && cellLabel(column.label)}{content}{reason && <span className="hw-table-reason" id={reasonId(index)}>{reason}</span>}</>;
    return column.rowHeader ? <th key={column.key} id={title ? rowId(index) : undefined} scope="row" role={role('rowheader')} {...attributes}>{inner}</th> : <td key={column.key} role={role('cell')} {...attributes}>{inner}</td>;
  };
  const line = (row: Row, index: number) => {
    const key = rowKey(row, index), name = String(key), open = Boolean(details?.available(row) && details.has(name)), chosen = selection?.has(name);
    // A box that is not available stays a tab stop while it can say why. The arrow keys choose a radio while they move, so that one is disabled.
    const reason = selection?.reason(row), available = !selection || selection.available(row), blocked = !available && Boolean(reason) && selection?.type === 'checkbox';
    return <Fragment key={key}>
      <tr {...getTableRowAttributes(getRowProps?.(row, index))} role={role('row')} {...(selection ? { 'data-selected': chosen ? 'true' : undefined } : undefined)}>
        {details && <td className="hw-table-expand" role={role('cell')} data-sticky={held}>{details.available(row) && <Button className="hw-icon-button" variant="ghost" size="sm" aria-label={details.rowName(row)} aria-expanded={open} aria-controls={open ? detailsId(index) : undefined} onClick={() => details.toggle(name, !open)}><Icon name="arrow-down-01" /></Button>}</td>}
        {selection && <td className="hw-table-select" role={role('cell')} data-sticky={held}><label className="hw-table-select-target">
          <SelectionInput type={selection.type} name={available ? selection.name : undefined} value={name} checked={Boolean(chosen)} required={selection.type === 'radio' && selection.required ? true : undefined} disabled={!available && !blocked} blocked={blocked} aria-label={selection.rowName(row)} aria-describedby={reason ? reasonId(index) : undefined} onChange={event => { if (available) selection.choose(name, event.currentTarget.checked); }} />
        </label></td>}
        {parts!.map((part, position) => cell(part, position, row, index))}
      </tr>
      {open && <tr className="hw-table-details" id={detailsId(index)} role={role('row')}><td colSpan={width} role={role('cell')}>{details!.render(row, index)}</td></tr>}
    </Fragment>;
  };
  const group = (heading: string | undefined, members: { row: Row; index: number }[], position: number) => {
    const isClosed = Boolean(collapsibleGroups) && heading !== undefined && closed.includes(heading);
    const content = heading !== undefined && (renderRowGroup?.(heading, members.map(({ row }) => row)) ?? heading);
    return <tbody key={heading ?? position} role={role('rowgroup')}>
      {heading !== undefined && <tr className="hw-table-group" role={role('row')}><th scope="rowgroup" colSpan={width} role={role('rowheader')}>{collapsibleGroups
        ? <button type="button" className="hw-table-group-toggle" aria-expanded={!isClosed} onClick={() => setClosed(held => held.includes(heading) ? held.filter(other => other !== heading) : [...held, heading])}>{content}</button>
        : content}</th></tr>}
      {!isClosed && members.map(({ row, index }) => line(row, index))}
    </tbody>;
  };
  const totals = parts?.some(({ column }) => column.footer !== undefined) && rows.length > 0;
  const minSize = layout === 'fixed' && columns ? getTableMinSize(columns, controls) : undefined;
  useEffect(() => { if (minSize) cssValue('--hw-table-min-size', minSize).ref(table.current); }, [minSize, table]);

  return <ScrollArea name={named ? id : undefined} maxHeight={maxHeight} data-responsive={stack ? 'stack' : undefined} data-stack-at={stack ? stackAt : undefined} data-container={container ? undefined : 'false'}
    {...wrapperProps} className={cx('hw-table-wrap', wrapperProps?.className)}>
    <table aria-labelledby={named && described ? id : undefined} {...props} ref={assignTable} role={role('table') ?? props.role} aria-describedby={descriptionIds(props['aria-describedby'], named && described ? `${id}-description` : undefined)} aria-busy={loading ? true : props['aria-busy']}
      data-variant={look} data-size={size ?? props['data-size']} data-dividers={dividers} data-layout={layout === 'fixed' ? 'fixed' : undefined} data-sticky-header={stickyHeader ? 'true' : undefined} data-sticky-footer={stickyFooter ? 'true' : undefined}
      data-loading={loading ? 'true' : undefined} data-clickable-rows={clickableRows ? 'true' : undefined} className={cx('hw-table', className)} style={{ '--hw-table-min-size': minSize, ...style } as CSSProperties}>
      {named && <caption id={described ? undefined : id} className={captionHidden ? 'hw-sr-only' : undefined}>
        {described ? <><span className="hw-table-caption-title" id={id}>{caption}</span><span className="hw-table-description" id={`${id}-description`}>{description}</span></> : caption}
        {sort?.hint && columns?.some(column => column.sortable) && <span className="hw-sr-only"> {sort.hint}</span>}
      </caption>}
      {!parts ? children : <>
        {parts.some(({ column }) => column.width) && <colgroup>{details && <col className="hw-table-control" />}{selection && <col className="hw-table-control" />}{parts.map(({ column }) => <col key={column.key} {...(column.width ? cssValue('--hw-table-column-size', column.width) : undefined)} />)}</colgroup>}
        <thead role={role('rowgroup')}><tr role={role('row')}>
          {details && <th className="hw-table-expand" scope="col" role={role('columnheader')} data-sticky={held}>{details.allLabel
            ? <Button className="hw-icon-button" variant="ghost" size="sm" aria-label={details.allLabel} aria-expanded={details.all} onClick={details.toggleAll}><Icon name="arrow-down-01" /></Button>
            : <span className="hw-sr-only">{details.label}</span>}</th>}
          {selection && <th className="hw-table-select" scope="col" role={role('columnheader')} data-sticky={held}>{selection.type === 'checkbox'
            ? <label className="hw-table-select-target"><SelectionInput type="checkbox" checked={selection.all === 'all'} mixed={selection.all === 'some'} aria-label={selection.label} onChange={selection.toggleAll} />{cellLabel(selection.label)}</label>
            : <span className="hw-sr-only">{selection.label}</span>}</th>}
          {parts.map(heading)}
        </tr></thead>
        {rows.length ? groups.map(({ group: heading, rows: members }, position) => group(heading, members, position)) : <tbody role={role('rowgroup')}>{waiting
          ? Array.from({ length: skeletonRows }, (_, index) => <tr key={index} role={role('row')}>
            {details && <td className="hw-table-expand" role={role('cell')} data-sticky={held} />}{selection && <td className="hw-table-select" role={role('cell')} data-sticky={held} />}
            {parts.map(({ column, cell: attributes }) => <td key={column.key} role={role('cell')} {...attributes}>{cellLabel(column.label)}<span className="hw-skeleton" data-variant="text" aria-hidden="true" /></td>)}
          </tr>)
          : <tr role={role('row')}><td className={hasText(empty) ? 'hw-table-empty' : undefined} colSpan={width} role={role('cell')}>{hasText(empty) ? empty : emptyText}</td></tr>}</tbody>}
        {totals && <tfoot role={role('rowgroup')}><tr role={role('row')}>
          {details && <td className="hw-table-expand" role={role('cell')} data-sticky={held} />}{selection && <td className="hw-table-select" role={role('cell')} data-sticky={held} />}
          {parts.map(({ column, cell: attributes }, position) => {
            const content = typeof column.footer === 'function' ? column.footer(rows) : column.footer;
            return column.rowHeader && hasText(content) ? <th key={column.key} scope="row" role={role('rowheader')} {...attributes}>{position !== titleAt && cellLabel(column.label)}{content}</th> : <td key={column.key} role={role('cell')} {...attributes}>{hasText(content) && cellLabel(column.label)}{content}</td>;
          })}
        </tr></tfoot>}
      </>}
    </table>
  </ScrollArea>;
}
