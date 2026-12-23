'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, HTMLAttributes, Key, ReactNode } from 'react';
import { cx, text } from './shared.js';

/** Without `cell` a column shows the row's value under `key` as text. */
export interface TableColumn<Row> { key: string; label: ReactNode; cell?: (row: Row, index: number) => ReactNode; rowHeader?: boolean }
const cellContent = <Row,>(column: { key: string; cell?: (row: Row, index: number) => ReactNode }, row: Row, index: number): ReactNode => column.cell ? column.cell(row, index) : String((row as Record<string, unknown>)[column.key] ?? '');
interface TableBaseProps<Row> extends Omit<ComponentPropsWithRef<'table'>, 'children'> {
  variant?: 'default' | 'striped' | 'bordered';
  size?: 'sm' | 'md' | 'lg';
  'data-variant'?: string;
  'data-size'?: string;
  rows?: readonly Row[];
  rowKey?: (row: Row, index: number) => Key;
  caption?: ReactNode;
  children?: ReactNode;
  wrapperProps?: HTMLAttributes<HTMLDivElement>;
}
/** With `columns`, `emptyMessage` is the text of the single cell rendered when there are no rows. */
export type TableProps<Row = unknown> = TableBaseProps<Row> & ({ columns?: undefined; emptyMessage?: ReactNode } | { columns: readonly TableColumn<Row>[]; emptyMessage: ReactNode });
/** Either provide columns/rows or compose native thead/tbody children. */
export function Table<Row>({ columns, rows = [], rowKey = (_, index) => index, caption, children, className, wrapperProps, variant, size, emptyMessage, ...props }: TableProps<Row>) {
  const captionId = useId(); const empty = columns ? text('Table', 'emptyMessage', emptyMessage, 'columns are given') : undefined;
  return <div tabIndex={0} role={caption ? 'region' : undefined} aria-labelledby={caption ? captionId : undefined} {...wrapperProps} className={cx('hw-table-wrap', wrapperProps?.className)}><table {...props} data-variant={variant ?? props['data-variant']} data-size={size ?? props['data-size']} className={cx('hw-table', className)}>{caption && <caption id={captionId}>{caption}</caption>}{columns ? <><thead><tr>{columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={rowKey(row, index)}>{columns.map(column => column.rowHeader ? <th key={column.key} scope="row">{cellContent(column, row, index)}</th> : <td key={column.key}>{cellContent(column, row, index)}</td>)}</tr>) : <tr><td colSpan={columns.length || 1}>{empty}</td></tr>}</tbody></> : children}</table></div>;
}
