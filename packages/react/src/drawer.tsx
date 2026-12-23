'use client';
import { DialogPanel } from './dialog.js';
import type { DialogProps } from './dialog.js';
import { cx } from './shared.js';

export interface DrawerProps extends DialogProps { side?: 'start' | 'end' | 'bottom' }
export function Drawer({ side = 'end', className, ...props }: DrawerProps) { return <DialogPanel {...props} component="Drawer" className={cx('hw-drawer', className)} data-side={side} />; }
