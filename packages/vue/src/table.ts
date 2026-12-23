import { defineComponent, h, mergeProps, useId } from 'vue';
import type { PropType, Slot, SlotsType, VNodeChild } from 'vue';
import { needText } from './shared.js';
import type { PlainSlot } from './shared.js';

export interface TableColumn<Row = Record<string, unknown>> { key: string; label: string; cell?: (row: Row, index: number) => VNodeChild; rowHeader?: boolean }
export const Table = defineComponent({
  name: 'HwTable', inheritAttrs: false,
  props: { columns: Array as PropType<readonly TableColumn[]>, rows: { type: Array as PropType<readonly Record<string, unknown>[]>, default: () => [] }, caption: String, variant: String as PropType<'default' | 'striped' | 'bordered'>, size: String as PropType<'sm' | 'md' | 'lg'>, emptyMessage: String, wrapperProps: Object as PropType<Record<string, unknown>>, rowKey: Function as PropType<(row: Record<string, unknown>, index: number) => string | number> },
  slots: Object as SlotsType<{ default?: PlainSlot; [name: `cell-${string}`]: Slot<{ row: Record<string, unknown>; index: number; column: TableColumn }> | undefined }>,
  setup(props, { attrs, slots }) { const captionId = useId(); return () => { const emptyMessage = props.columns ? needText('Table', 'emptyMessage', props.emptyMessage, 'columns is given') : undefined; return h('div', mergeProps({ class: 'hw-table-wrap', tabindex: 0, role: props.caption ? 'region' : undefined, 'aria-labelledby': props.caption ? captionId : undefined }, props.wrapperProps ?? {}), [h('table', mergeProps(attrs, { class: 'hw-table', 'data-variant': props.variant ?? attrs['data-variant'], 'data-size': props.size ?? attrs['data-size'] }), [
    props.caption && h('caption', {id: captionId}, props.caption),
    props.columns ? [h('thead', {}, [h('tr', {}, props.columns.map(column => h('th', { key: column.key, scope: 'col' }, column.label)))]), h('tbody', {}, props.rows.length ? props.rows.map((row, index) => h('tr', { key: props.rowKey?.(row, index) ?? index }, props.columns!.map(column => h(column.rowHeader ? 'th' : 'td', { key: column.key, scope: column.rowHeader ? 'row' : undefined }, slots[`cell-${column.key}` as const]?.({ row, index, column }) ?? column.cell?.(row, index) ?? String(row[column.key] ?? ''))))) : h('tr', {}, h('td', {colspan: props.columns.length || 1}, emptyMessage)))] : slots.default?.(),
  ])]); }; },
});
