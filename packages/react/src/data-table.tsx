'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { announce } from '@hawiyah/core';
import { checkTableRowKey, createSortReport, getNextSortDirection, getTableRowOptions, getSelectAllState, hasText, observeTableBulk, prepareAnnouncer, toggleAllOptions, toggleOption } from '@hawiyah/core/internal';
import type { SortDirection } from '@hawiyah/core/internal';
import { cx, ownText, text, useControllable, useControlRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import { TableFrame } from './table-frame.js';
import type { TableColumn, TableContent, TableEmpty, TableLook } from './table-frame.js';

/** Without `cell` a column shows the row's value under `key` as text. */
export interface DataTableColumn<Row> extends TableColumn<Row> {
  sortable?: boolean;
  /** What the column sorts by in place of the value under `key`. `null`, `undefined` and an invalid date stand last in both directions. */
  sortValue?: (row: Row) => string | number | Date | null | undefined;
  /** The direction of the first activation. Default `ascending`. */
  sortStart?: 'ascending' | 'descending';
}
/** The two states of a sort in one value. */
export interface DataTableSort { sortKey: string; sortDirection: 'ascending' | 'descending' }
/** What the content of the bar for chosen rows receives. `allSelected`: every available row of `rows` is chosen. */
export interface DataTableSelection { selectedKeys: readonly string[]; allSelected: boolean; clear: () => void }
type RowText<Row> = string | ((row: Row) => string);
type RowKey<Row> = NonNullable<TableContent<Row>['rowKey']>;

/** The sort is two states: `sortKey` ('' = unsorted) and `sortDirection`, each controlled or uncontrolled. */
interface DataTableBaseProps<Row> extends Omit<ComponentPropsWithRef<'table'>, 'children' | 'onChange'>, TableLook, TableContent<Row> {
  'data-variant'?: string;
  'data-size'?: string;
  /** Attributes of the scrolling area around the table. Every other attribute reaches the table. */
  wrapperProps?: ComponentPropsWithRef<'div'>;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** Name of the table and of its scrolling area. */
  caption: ReactNode;
  /** Controls above the table, such as a search field or a button. They wrap and do not scroll with the table. */
  toolbar?: ReactNode;
  /** What stands below the table, such as a Pagination. */
  footer?: ReactNode;
  sortKey?: string;
  defaultSortKey?: string;
  onSortKeyChange?: (key: string) => void;
  sortDirection?: 'ascending' | 'descending';
  defaultSortDirection?: 'ascending' | 'descending';
  onSortDirectionChange?: (direction: 'ascending' | 'descending') => void;
  /** Once for each activation of a sort button, after the two states: the place for a request to a server. */
  onSort?: (sort: DataTableSort) => void;
  /** `server`: the rows stay in the order in which they are given. Default `client`. */
  sortMode?: 'client' | 'server';
  /** BCP 47 tag used to collate text when a column is sorted. Required, here or in HawiyahProvider, unless a server sorts; there is no default. */
  locale?: string;
  getSortLabel?: string | ((column: DataTableColumn<Row>, direction: 'ascending' | 'descending') => string);
  /** Said to screen readers once after each sort by the reader, when the rows stand in the new order. */
  getSortMessage?: string | ((column: DataTableColumn<Row>, direction: 'ascending' | 'descending') => string);
  /** For screen readers, at the end of the caption: that the headings of the columns sort the table. */
  sortHint?: string;
  /** Said to screen readers when `loading` begins. Leave it out inside a ResultsView, which says it itself. */
  loadingMessage?: string;
  /** Rows that the reader chooses, with boxes or with radios. Absent: none. */
  selectionMode?: 'single' | 'multiple';
  /** The keys of the chosen rows, also of rows on other pages. With `single` one at most. */
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
  /** Name of the box that chooses all rows. Required with `multiple`. */
  selectAllLabel?: string;
  /** Hidden text above the radios. Required with `single`. */
  selectionLabel?: string;
  /** Name of the box or the radio of a row, such as "Choose request 1042" or "Choose request {id}". Required with `selectionMode`. */
  getRowSelectionLabel?: RowText<Row>;
  isRowSelectable?: (row: Row) => boolean;
  /** Why a row cannot be chosen. It is printed in the row header cell, and the box stays a tab stop that says it. */
  getRowDisabledReason?: (row: Row) => string | undefined;
  /** Submits the choice with a form: each chosen key under this name. */
  selectionName?: string;
  /** With `single` in a form: the browser asks for a choice. */
  selectionRequired?: boolean;
  /** The text with the number of chosen rows. Required with `bulkActions`. */
  getSelectedMessage?: string | ((count: number) => string);
  /** Actions for the chosen rows, shown while there is at least one. */
  bulkActions?: ReactNode | ((selection: DataTableSelection) => ReactNode);
  /** The keys of the rows whose details are open. */
  expandedKeys?: string[];
  defaultExpandedKeys?: string[];
  onExpandedKeysChange?: (keys: string[]) => void;
  /** Details below a row, which a button at the start of the row opens. */
  renderRowDetails?: (row: Row, index: number) => ReactNode;
  isRowExpandable?: (row: Row) => boolean;
  /** Name of the button that opens the details, the same in both states. Required with `renderRowDetails`. */
  getRowDetailsLabel?: RowText<Row>;
  /** Hidden text above these buttons. Required with `renderRowDetails`, unless `expandAllLabel` is given. */
  rowDetailsLabel?: string;
  /** Name of a button in the header that opens and closes the details of all rows. */
  expandAllLabel?: string;
}
type SelectionTexts<Row> = { selectionMode?: undefined } | ({ rowKey: RowKey<Row>; getRowSelectionLabel: RowText<Row> } & (
  { selectionMode: 'single'; selectionLabel: string } |
  ({ selectionMode: 'multiple'; selectAllLabel: string } & ({ bulkActions?: undefined } | { bulkActions: ReactNode | ((selection: DataTableSelection) => ReactNode); getSelectedMessage: string | ((count: number) => string) }))));
type DetailsTexts<Row> = { renderRowDetails?: undefined } | ({ renderRowDetails: (row: Row, index: number) => ReactNode; rowKey: RowKey<Row>; getRowDetailsLabel: RowText<Row> } & ({ rowDetailsLabel: string } | { expandAllLabel: string }));
export type DataTableProps<Row extends object> = DataTableBaseProps<Row> & TableEmpty & SelectionTexts<Row> & DetailsTexts<Row>;

const none: string[] = [];
export function DataTable<Row extends object>({
  columns, rows, rowKey, emptyMessage, toolbar, footer, loadingMessage,
  sortKey, defaultSortKey, onSortKeyChange, sortDirection, defaultSortDirection, onSortDirectionChange, onSort, sortMode, locale, getSortLabel, getSortMessage, sortHint,
  selectionMode, selectedKeys, defaultSelectedKeys, onSelectedKeysChange, selectAllLabel, selectionLabel, getRowSelectionLabel, isRowSelectable, getRowDisabledReason, selectionName, selectionRequired, getSelectedMessage, bulkActions,
  expandedKeys, defaultExpandedKeys, onExpandedKeysChange, renderRowDetails, isRowExpandable, getRowDetailsLabel, rowDetailsLabel, expandAllLabel, ref, ...props
}: DataTableProps<Row>) {
  const generated = useId(), root = useRef<HTMLDivElement>(null);
  const [table, assignTable] = useControlRef<HTMLTableElement>(ref);
  const [key, setKey] = useControllable(sortKey, defaultSortKey ?? '', onSortKeyChange), [direction, setDirection] = useControllable<SortDirection>(sortDirection, defaultSortDirection ?? 'ascending', onSortDirectionChange);
  const [chosen, setChosen] = useControllable(selectedKeys, defaultSelectedKeys ?? none, onSelectedKeysChange), [opened, setOpened] = useControllable(expandedKeys, defaultExpandedKeys ?? none, onExpandedKeysChange);
  const server = sortMode === 'server', multiple = selectionMode === 'multiple', loading = Boolean(props.loading);
  const collation = server ? undefined : text('DataTable', 'locale', locale), sortName = ownText('DataTable', 'getSortLabel', getSortLabel), sortMessage = ownText('DataTable', 'getSortMessage', getSortMessage);
  const waiting = ownText('DataTable', 'loadingMessage', loadingMessage);

  const [report] = useState(createSortReport);
  const activate = (column: TableColumn<Row>) => {
    let held = '', next: SortDirection = 'ascending';
    setKey(asked => { held = asked; return column.key; });
    setDirection(asked => next = getNextSortDirection(column, held, asked));
    report.ask({ sortKey: column.key, sortDirection: next }, rows);
    onSort?.({ sortKey: column.key, sortDirection: next });
  };
  const speaks = Boolean(sortMessage ?? waiting);
  useEffect(() => { if (speaks) prepareAnnouncer(); }, [speaks]);
  useEffect(() => {
    if (!report.settle({ sortKey: key, sortDirection: direction, rows, loading, server })) return;
    const column = columns.find(column => column.key === key), message = column && sortMessage?.(column, direction);
    if (message) announce(message);
  });
  const spoken = useRef(waiting); spoken.current = waiting;
  useEffect(() => { if (loading && spoken.current) announce(spoken.current); }, [loading]);

  if (selectionMode) checkTableRowKey('DataTable', rowKey, 'selectionMode is given');
  if (renderRowDetails) checkTableRowKey('DataTable', rowKey, 'renderRowDetails is given');
  const keyOf = rowKey ?? ((_: Row, index: number) => index);
  const reason = (row: Row) => getRowDisabledReason?.(row) || undefined;
  const available = (row: Row) => isRowSelectable?.(row) !== false && !reason(row), expandable = (row: Row) => isRowExpandable?.(row) !== false;
  const choices = selectionMode ? getTableRowOptions(rows, keyOf, available) : [], entries = renderRowDetails ? getTableRowOptions(rows, keyOf, expandable) : [];
  const all = getSelectAllState(choices, chosen), opens = getSelectAllState(entries, opened) === 'all';
  const rowName = selectionMode ? text('DataTable', 'getRowSelectionLabel', getRowSelectionLabel, 'selectionMode is given') : undefined, detailsName = renderRowDetails ? text('DataTable', 'getRowDetailsLabel', getRowDetailsLabel, 'renderRowDetails is given') : undefined;
  const allName = ownText('DataTable', 'expandAllLabel', expandAllLabel);
  useFormReset(table, () => { if (selectionMode) setChosen(defaultSelectedKeys ?? none); });

  // The bar of actions goes when nothing is chosen any more, often in answer to one of its own buttons.
  const bulk = useRef<ReturnType<typeof observeTableBulk>>(undefined);
  useEffect(() => { if (!multiple || !root.current) return; const observer = observeTableBulk(root.current); bulk.current = observer; return () => { observer.destroy(); bulk.current = undefined; }; }, [multiple]);
  useLayoutEffect(() => { bulk.current?.settle(); });
  const acts = multiple && hasText(bulkActions), counts = multiple ? acts ? text('DataTable', 'getSelectedMessage', getSelectedMessage, 'bulkActions is given') : ownText('DataTable', 'getSelectedMessage', getSelectedMessage) : undefined;
  const some = chosen.length > 0;
  const hasBulk = multiple && (acts || counts !== undefined);
  const others = selectionMode && hasText(selectionName) ? chosen.filter(key => !choices.some(option => option.value === key)) : [];

  return <div ref={root} className="hw-data-table">
    {(hasText(toolbar) || hasBulk) && <div className="hw-table-toolbar">
      {hasText(toolbar) && <div className="hw-table-tools hw-toolbar">{toolbar}</div>}
      {hasBulk && <div className="hw-table-bulk" data-active={some ? 'true' : undefined}>
        <p className="hw-table-selected" role="status">{some ? counts?.(chosen.length) : undefined}</p>
        {some && acts && <div className="hw-table-bulk-actions">{typeof bulkActions === 'function' ? bulkActions({ selectedKeys: chosen, allSelected: all === 'all', clear: () => setChosen([]) }) : bulkActions}</div>}
      </div>}
    </div>}
    <TableFrame {...props} ref={assignTable} component="DataTable" columns={columns} rows={rows} rowKey={rowKey} emptyText={hasText(props.empty) ? undefined : text('DataTable', 'emptyMessage', emptyMessage)}
      sort={{ key, direction, locale: collation, hint: ownText('DataTable', 'sortHint', sortHint), change: activate, name: (column, next) => sortName?.(column, next) || undefined }}
      selection={selectionMode && {
        type: multiple ? 'checkbox' : 'radio', name: hasText(selectionName) ? selectionName : multiple ? undefined : `hw-table-${generated}`, required: selectionRequired,
        label: multiple ? text('DataTable', 'selectAllLabel', selectAllLabel, 'selectionMode is "multiple"') : text('DataTable', 'selectionLabel', selectionLabel, 'selectionMode is "single"'),
        all, toggleAll: () => setChosen(held => toggleAllOptions(choices, held)), has: key => chosen.includes(key),
        choose: (key, checked) => setChosen(held => multiple ? toggleOption(choices, held, key, checked) : [key]),
        rowName: row => rowName?.(row) || undefined, available, reason,
      }}
      details={renderRowDetails && {
        label: allName ? undefined : text('DataTable', 'rowDetailsLabel', rowDetailsLabel, 'renderRowDetails is given'), allLabel: allName, all: opens, toggleAll: () => setOpened(held => toggleAllOptions(entries, held)),
        has: key => opened.includes(key), toggle: (key, open) => setOpened(held => toggleOption(entries, held, key, open)), rowName: row => detailsName?.(row) || undefined, available: expandable, render: renderRowDetails,
      }} />
    {hasText(footer) && <div className="hw-table-footer">{footer}</div>}
    {others.map(key => <input key={key} type="hidden" name={selectionName} value={key} />)}
  </div>;
}
