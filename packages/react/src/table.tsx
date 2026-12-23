'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasText } from '@hawiyah/core/internal';
import { text } from './shared.js';
import { TableFrame } from './table-frame.js';
import type { TableColumn, TableContent, TableEmpty, TableLook } from './table-frame.js';

export type { TableCellContext, TableColumn, TableRowProps } from './table-frame.js';
interface TableBaseProps<Row> extends Omit<ComponentPropsWithRef<'table'>, 'children'>, TableLook, TableContent<Row> {
  'data-variant'?: string;
  'data-size'?: string;
  rows?: readonly Row[];
  /** Name of the table and of its scrolling area. */
  caption?: ReactNode;
  children?: ReactNode;
  /** Attributes of the scrolling area around the table. */
  wrapperProps?: ComponentPropsWithRef<'div'>;
}
/** With `columns` the table draws `rows`, and `emptyMessage` or `empty` is what it shows without any. */
export type TableProps<Row = unknown> = TableBaseProps<Row> & ({ columns?: undefined; emptyMessage?: ReactNode } | ({ columns: readonly TableColumn<Row>[] } & TableEmpty));
/** Either provide columns/rows or compose native thead/tbody children. */
export function Table<Row>({ emptyMessage, ...props }: TableProps<Row>) {
  return <TableFrame {...props} component="Table" emptyText={props.columns && !hasText(props.empty) ? text('Table', 'emptyMessage', emptyMessage, 'columns are given') : undefined} />;
}
