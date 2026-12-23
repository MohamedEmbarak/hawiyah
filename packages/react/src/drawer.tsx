'use client';
import { DialogPanel } from './dialog.js';
import type { DialogProps } from './dialog.js';
import type { DialogLook, DrawerLook } from './dialog-frame.js';

export interface DrawerProps extends Omit<DialogProps, keyof DialogLook>, DrawerLook {}
export function Drawer({ side = 'end', ...props }: DrawerProps) { return <DialogPanel {...props} component="Drawer" side={side} />; }
