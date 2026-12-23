import { defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref, useId, watch } from 'vue';
import type { PropType, VNodeChild } from 'vue';
import { announce } from '@hawiyah/core';
import { checkTableRowKey, createSortReport, getNextSortDirection, getSelectAllState, getTableRowOptions, hasText, observeTableBulk, prepareAnnouncer, toggleAllOptions, toggleOption } from '@hawiyah/core/internal';
import { hasContent, needText, optionalText, ownText, useFormReset, useValue } from './shared.js';
import type { TableRowsProps, TableSlots } from './table.js';
import { tableProps, useTableFrame } from './table-frame.js';
import type { SortableColumn, TableColumn, TableRow } from './table-frame.js';

/** Without `cell` and without a slot `cell-<key>` a column shows the row's value under `key` as text. */
export interface DataTableColumn<Row = TableRow> extends TableColumn<Row> {
  sortable?: boolean;
  /** What the column sorts by in place of the value under `key`. `null`, `undefined` and an invalid date stand last in both directions. */
  sortValue?: (row: Row) => string | number | Date | null | undefined;
  /** The direction of the first activation. Default `ascending`. */
  sortStart?: 'ascending' | 'descending';
}
/** The two states of a sort in one value. */
export interface DataTableSort { sortKey: string; sortDirection: 'ascending' | 'descending' }
type Direction = 'ascending' | 'descending';
type RowText = PropType<string | ((row: TableRow) => string)>;

const DataTableBase = defineComponent({
  name: 'HwDataTable',
  inheritAttrs: false,
  props: {
    ...tableProps,
    columns: { type: Array as PropType<readonly DataTableColumn[]>, required: true },
    rows: { type: Array as PropType<readonly TableRow[]>, required: true },
    /** Name of the table and of its scrolling area. Required, unless the slot `caption` holds other content or aria-label names the table. */
    caption: String,
    /** Text of a table without rows. Required, unless the slot `empty` holds other content. */
    emptyMessage: String,
    /** The sort is two states: the key of a column, '' for none, and the direction. */
    sortKey: String,
    defaultSortKey: { type: String, default: '' },
    sortDirection: String as PropType<Direction>,
    defaultSortDirection: { type: String as PropType<Direction>, default: 'ascending' },
    /** `server`: the rows stay in the order in which they are given. Default `client`. */
    sortMode: String as PropType<'client' | 'server'>,
    /** BCP 47 tag used to collate text when a column is sorted. Required, here or in the provider, unless a server sorts; there is no default. */
    locale: String,
    getSortLabel: [String, Function] as PropType<string | ((column: DataTableColumn, direction: Direction) => string)>,
    /** Said to screen readers once after each sort by the reader, when the rows stand in the new order. */
    getSortMessage: [String, Function] as PropType<string | ((column: DataTableColumn, direction: Direction) => string)>,
    /** For screen readers, at the end of the caption: that the headings of the columns sort the table. */
    sortHint: String,
    /** Said to screen readers when `loading` begins. Leave it out inside a ResultsView, which says it itself. */
    loadingMessage: String,
    /** Rows that the reader chooses, with boxes or with radios. Absent: none. */
    selectionMode: String as PropType<'single' | 'multiple'>,
    /** The keys of the chosen rows, also of rows on other pages. With `single` one at most. */
    selectedKeys: Array as PropType<readonly string[]>,
    defaultSelectedKeys: { type: Array as PropType<readonly string[]>, default: () => [] },
    /** Name of the box that chooses all rows. Required with `multiple`. */
    selectAllLabel: String,
    /** Hidden text above the radios. Required with `single`. */
    selectionLabel: String,
    /** Name of the box or the radio of a row, such as "Choose request 1042" or "Choose request {id}". Required with `selectionMode`. */
    getRowSelectionLabel: [String, Function] as RowText,
    isRowSelectable: Function as PropType<(row: TableRow) => boolean>,
    /** Why a row cannot be chosen. It is printed in the row header cell, and the box stays a tab stop that says it. */
    getRowDisabledReason: Function as PropType<(row: TableRow) => string | undefined>,
    /** Submits the choice with a form: each chosen key under this name. */
    selectionName: String,
    /** With `single` in a form: the browser asks for a choice. */
    selectionRequired: Boolean,
    /** The text with the number of chosen rows. Required with the slot `bulk-actions`. */
    getSelectedMessage: [String, Function] as PropType<string | ((count: number) => string)>,
    /** The keys of the rows whose details, the slot `row-details`, are open. */
    expandedKeys: Array as PropType<readonly string[]>,
    defaultExpandedKeys: { type: Array as PropType<readonly string[]>, default: () => [] },
    isRowExpandable: Function as PropType<(row: TableRow) => boolean>,
    /** Name of the button that opens the details, the same in both states. Required with the slot `row-details`. */
    getRowDetailsLabel: [String, Function] as RowText,
    /** Hidden text above these buttons. Required with the slot `row-details`, unless `expandAllLabel` is given. */
    rowDetailsLabel: String,
    /** Name of a button in the header that opens and closes the details of all rows. */
    expandAllLabel: String,
  },
  emits: {
    'update:sortKey': (_value: string) => true,
    'update:sortDirection': (_value: Direction) => true,
    /** Once for each activation of a sort button, after the two states: the place for a request to a server. */
    sort: (_sort: DataTableSort) => true,
    'update:selectedKeys': (_keys: string[]) => true,
    'update:expandedKeys': (_keys: string[]) => true,
    'update:collapsedGroups': (_groups: string[]) => true,
  },
  setup(props, { attrs, slots, emit }) {
    const generated = useId(), root = ref<HTMLElement>();
    const key = useValue(() => props.sortKey, props.defaultSortKey, value => emit('update:sortKey', value));
    const direction = useValue(() => props.sortDirection, props.defaultSortDirection, value => emit('update:sortDirection', value));
    const chosen = useValue<readonly string[]>(() => props.selectedKeys, props.defaultSelectedKeys, keys => emit('update:selectedKeys', [...keys]));
    const opened = useValue<readonly string[]>(() => props.expandedKeys, props.defaultExpandedKeys, keys => emit('update:expandedKeys', [...keys]));
    const frame = useTableFrame('DataTable', props, attrs, slots, groups => emit('update:collapsedGroups', groups));
    const loadingText = () => ownText('DataTable', 'loadingMessage', props.loadingMessage), sortText = () => ownText('DataTable', 'getSortMessage', props.getSortMessage);

    const report = createSortReport();
    const activate = (column: DataTableColumn) => {
      const next = getNextSortDirection(column, key.asked(), direction.asked());
      key.set(column.key); direction.set(next);
      report.ask({ sortKey: column.key, sortDirection: next }, props.rows);
      emit('sort', { sortKey: column.key, sortDirection: next });
    };
    const settle = () => {
      const now = { sortKey: key.value.value, sortDirection: direction.value.value, rows: props.rows, loading: props.loading, server: props.sortMode === 'server' };
      if (!report.settle(now)) return;
      const column = props.columns.find(column => column.key === now.sortKey), message = column && sortText()?.(column, now.sortDirection);
      if (message) announce(message);
    };
    const wait = () => { const text = loadingText(); if (props.loading && text) announce(text); };
    let bulk: ReturnType<typeof observeTableBulk> | undefined;
    const watchBulk = () => { bulk?.destroy(); bulk = props.selectionMode === 'multiple' && root.value ? observeTableBulk(root.value) : undefined; };
    onMounted(() => { if (sortText() || loadingText()) prepareAnnouncer(); wait(); watchBulk(); });
    onUpdated(() => { settle(); bulk?.settle(); });
    watch(() => props.loading, wait, { flush: 'post' });
    watch(() => props.selectionMode, watchBulk, { flush: 'post' });
    onBeforeUnmount(() => bulk?.destroy());
    useFormReset(frame.table, () => { if (props.selectionMode) chosen.set(props.defaultSelectedKeys); }, frame.show);

    return () => {
      const { rows, selectionMode, selectionName } = props, multiple = selectionMode === 'multiple', details = slots['row-details'];
      // Sorting compares text with the application's locale; without it the rows keep their source order. A server has sorted them already.
      const locale = props.sortMode === 'server' ? undefined : needText('DataTable', 'locale', props.locale);
      if (selectionMode) checkTableRowKey('DataTable', props.rowKey, 'selectionMode is given');
      if (details) checkTableRowKey('DataTable', props.rowKey, 'the slot row-details is given');
      const keyOf = props.rowKey ?? ((_: TableRow, index: number) => index), sortLabel = ownText('DataTable', 'getSortLabel', props.getSortLabel);
      const reason = (row: TableRow) => optionalText(props.getRowDisabledReason?.(row));
      const available = (row: TableRow) => props.isRowSelectable?.(row) !== false && !reason(row), expandable = (row: TableRow) => props.isRowExpandable?.(row) !== false;
      const choices = selectionMode ? getTableRowOptions(rows, keyOf, available) : [], entries = details ? getTableRowOptions(rows, keyOf, expandable) : [];
      const all = getSelectAllState(choices, chosen.value.value), allName = ownText('DataTable', 'expandAllLabel', props.expandAllLabel);
      const rowName = selectionMode ? needText('DataTable', 'getRowSelectionLabel', props.getRowSelectionLabel, 'selectionMode is given') : undefined, detailsName = details ? needText('DataTable', 'getRowDetailsLabel', props.getRowDetailsLabel, 'the slot row-details is given') : undefined;

      const selected = chosen.value.value, some = selected.length > 0, acts = multiple && Boolean(slots['bulk-actions']);
      const counts = !multiple ? undefined : acts ? needText('DataTable', 'getSelectedMessage', props.getSelectedMessage, 'the slot bulk-actions is given') : ownText('DataTable', 'getSelectedMessage', props.getSelectedMessage);
      const hasBulk = multiple && (acts || counts !== undefined), tools = slots.toolbar?.(), foot = slots.footer?.();
      const others = selectionMode && hasText(selectionName) ? selected.filter(key => !choices.some(option => option.value === key)) : [];
      return h('div', { ref: root, class: 'hw-data-table' }, [
        ...hasContent(tools) || hasBulk ? [h('div', { class: 'hw-table-toolbar' }, [
          ...hasContent(tools) ? [h('div', { class: 'hw-table-tools hw-toolbar' }, tools)] : [],
          ...hasBulk ? [h('div', { class: 'hw-table-bulk', 'data-active': some ? 'true' : undefined }, [
            h('p', { class: 'hw-table-selected', role: 'status' }, some ? counts?.(selected.length) : undefined),
            ...some && acts ? [h('div', { class: 'hw-table-bulk-actions' }, slots['bulk-actions']!({ selectedKeys: [...selected], allSelected: all === 'all', clear: () => { chosen.set([]); } }))] : [],
          ])] : [],
        ])] : [],
        frame.render({
          columns: props.columns as readonly SortableColumn[], rows, caption: hasContent(slots.caption?.()) || attrs['aria-label'] || attrs['aria-labelledby'] ? props.caption : needText('DataTable', 'caption', props.caption),
          emptyText: hasContent(slots.empty?.()) ? undefined : needText('DataTable', 'emptyMessage', props.emptyMessage),
          sort: { key: key.value.value, direction: direction.value.value, locale, hint: ownText('DataTable', 'sortHint', props.sortHint), change: activate, name: (column, next) => optionalText(sortLabel?.(column, next)) },
          selection: selectionMode && {
            type: multiple ? 'checkbox' : 'radio', name: hasText(selectionName) ? selectionName : multiple ? undefined : `hw-table-${generated}`, required: props.selectionRequired,
            label: multiple ? needText('DataTable', 'selectAllLabel', props.selectAllLabel, 'selectionMode is "multiple"') : needText('DataTable', 'selectionLabel', props.selectionLabel, 'selectionMode is "single"'),
            all, toggleAll: () => { chosen.set(toggleAllOptions(choices, chosen.asked())); }, has: key => selected.includes(key),
            choose: (key, checked) => { chosen.set(multiple ? toggleOption(choices, chosen.asked(), key, checked) : [key]); },
            rowName: row => optionalText(rowName?.(row)), available, reason,
          },
          details: details && {
            label: allName ? undefined : needText('DataTable', 'rowDetailsLabel', props.rowDetailsLabel, 'the slot row-details is given'), allLabel: allName, all: getSelectAllState(entries, opened.value.value) === 'all',
            toggleAll: () => { opened.set(toggleAllOptions(entries, opened.asked())); }, has: key => opened.value.value.includes(key), toggle: (key, open) => { opened.set(toggleOption(entries, opened.asked(), key, open)); },
            rowName: row => optionalText(detailsName?.(row)), available: expandable, render: (row, index) => details({ row, index }),
          },
        }),
        ...hasContent(foot) ? [h('div', { class: 'hw-table-footer' }, foot)] : [],
        ...others.map(key => h('input', { key, type: 'hidden', name: selectionName, value: key })),
      ]);
    };
  },
});

/** The slots of a DataTable whose rows have the type `Row`. */
export interface DataTableSlots<Row> extends Omit<TableSlots<Row>, 'default'> {
  /** Controls above the table. */
  toolbar?: () => VNodeChild;
  /** What stands below the table, such as a Pagination. */
  footer?: () => VNodeChild;
  /** Actions for the chosen rows. `allSelected`: every available row of `rows` is chosen. */
  'bulk-actions'?: (props: { selectedKeys: string[]; allSelected: boolean; clear: () => void }) => VNodeChild;
  /** Details below a row, which a button at the start of the row opens. */
  'row-details'?: (props: { row: Row; index: number }) => VNodeChild;
}
interface DataTableRowsProps<Row> extends TableRowsProps<Row> {
  rows: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  getSortLabel?: string | ((column: DataTableColumn<Row>, direction: Direction) => string);
  getSortMessage?: string | ((column: DataTableColumn<Row>, direction: Direction) => string);
  getRowSelectionLabel?: string | ((row: Row) => string);
  isRowSelectable?: (row: Row) => boolean;
  getRowDisabledReason?: (row: Row) => string | undefined;
  isRowExpandable?: (row: Row) => boolean;
  getRowDetailsLabel?: string | ((row: Row) => string);
}
type DataTableInstance = InstanceType<typeof DataTableBase>;
export type DataTableProps<Row> = Omit<DataTableInstance['$props'], keyof DataTableRowsProps<Row>> & DataTableRowsProps<Row>;
// The type of a row follows `rows` and `columns`, so that a cell knows its fields.
export const DataTable = DataTableBase as unknown as Pick<typeof DataTableBase, keyof typeof DataTableBase> &
  (new <Row extends object = TableRow>(props: DataTableProps<Row>, ...rest: ConstructorParameters<typeof DataTableBase>) => Omit<DataTableInstance, '$props' | '$slots'> & { $props: DataTableProps<Row>; $slots: DataTableSlots<Row> });
