import { createDialog } from './dialog.js';
import type { DialogController, DialogOptions } from './dialog.js';

export type DrawerOptions = DialogOptions;
export type DrawerController = DialogController;
export function createDrawer(dialog: HTMLDialogElement, options: DrawerOptions = {}): DrawerController { return createDialog(dialog, options); }
