'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from './shared.js';

export interface InputGroupProps extends ComponentPropsWithRef<'div'> { start?: ReactNode; end?: ReactNode }
const inputAddon = (content: ReactNode) => content == null || content === '' || typeof content === 'boolean' ? null : <span className="hw-input-addon">{content}</span>;
export function InputGroup({ start, end, children, className, ...props }: InputGroupProps) { return <div {...props} className={cx('hw-input-group', className)}>{inputAddon(start)}{children}{inputAddon(end)}</div>; }
