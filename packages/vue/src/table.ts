import { defineComponent } from 'vue';
import type { PropType, VNodeChild } from 'vue';
import { hasContent, needText } from './shared.js';
import { tableProps, useTableFrame } from './table-frame.js';
import type { SortableColumn, TableColumn, TableRow, TableRowProps } from './table-frame.js';

export type { TableCellContext, TableColumn, TableRowProps } from './table-frame.js';

/** Either columns and rows, or native thead and tbody elements in the default slot. */
const TableBase = defineComponent({
  name: 'HwTable', inheritAttrs: false,
  props: {
    ...tableProps,
    columns: Array as PropType<readonly TableColumn[]>,
    rows: { type: Array as PropType<readonly TableRow[]>, default: () => [] },
    /** Name of the table and of its scrolling area. The slot `caption` holds other content. */
    caption: String,
    /** Text of a table without rows. Required with `columns`, unless the slot `empty` holds other content. */
    emptyMessage: String,
  },
  emits: { 'update:collapsedGroups': (_groups: string[]) => true },
  setup(props, { attrs, slots, emit }) {
    const frame = useTableFrame('Table', props, attrs, slots, groups => emit('update:collapsedGroups', groups));
    return () => frame.render({
      columns: props.columns as readonly SortableColumn[] | undefined, rows: props.rows, caption: props.caption,
      emptyText: props.columns && !hasContent(slots.empty?.()) ? needText('Table', 'emptyMessage', props.emptyMessage, 'columns is given') : undefined,
    });
  },
});

/** The slots of a table whose rows have the type `Row`. */
export interface TableSlots<Row> {
  default?: () => VNodeChild;
  caption?: () => VNodeChild;
  description?: () => VNodeChild;
  empty?: () => VNodeChild;
  'row-group'?: (props: { group: string; rows: Row[] }) => VNodeChild;
  [name: `cell-${string}`]: ((props: { row: Row; index: number; column: TableColumn<Row>; labelledBy: string }) => VNodeChild) | undefined;
  [name: `header-${string}`]: ((props: { column: TableColumn<Row> }) => VNodeChild) | undefined;
  [name: `footer-${string}`]: ((props: { column: TableColumn<Row>; rows: readonly Row[] }) => VNodeChild) | undefined;
}
/** The props that name the type of a row, for the same component with rows of one type. */
export interface TableRowsProps<Row> {
  rows?: readonly Row[];
  rowKey?: (row: Row, index: number) => string | number;
  getRowProps?: (row: Row, index: number) => TableRowProps | undefined;
  getRowGroup?: (row: Row) => string;
}
type TableInstance = InstanceType<typeof TableBase>;
export type TableProps<Row> = Omit<TableInstance['$props'], 'columns' | keyof TableRowsProps<Row>> & TableRowsProps<Row> & { columns?: readonly TableColumn<Row>[] };
/** The component with a type of its rows, which follows `rows` and `columns`, so that a cell knows its fields. The guide reads
 * the props of the component that is the first type argument. */
type WithRowType<Base extends typeof TableBase> = Pick<Base, keyof Base> &
  (new <Row extends object = TableRow>(props: TableProps<Row>, ...rest: ConstructorParameters<Base>) => Omit<TableInstance, '$props' | '$slots'> & { $props: TableProps<Row>; $slots: TableSlots<Row> });
export const Table = TableBase as unknown as WithRowType<typeof TableBase>;
