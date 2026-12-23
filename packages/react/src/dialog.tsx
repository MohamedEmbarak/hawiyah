'use client';
import { useId } from 'react';
import type { ReactNode } from 'react';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { DialogFrame } from './dialog-frame.js';
import type { DialogContent, DialogLook, DialogMount, DrawerLook, ModalProps } from './dialog-frame.js';
import { CloseButton, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog-root.js';
import { text } from './shared.js';

export interface DialogProps extends ModalProps, DialogMount, DialogLook {
  title: ReactNode;
  description?: ReactNode;
  children?: DialogContent;
  footer?: DialogContent;
  /** Whether the header has a close button (default true). Without it the content needs an action that closes the dialog. */
  showCloseButton?: boolean;
  /** Name of the header close button, required while the button is there. */
  closeLabel?: string;
  /** Level of the title, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  /** Icon before the title, in the colour of `tone`. A tone brings its own icon; `false` leaves it out. */
  icon?: IconName | false;
}
export interface DialogPanelProps extends Omit<DialogProps, 'narrowLayout'>, Omit<DrawerLook, 'narrowLayout'> { component: string; narrowLayout?: DialogLook['narrowLayout'] | DrawerLook['narrowLayout'] }
/** The packaged dialog: the parts in their usual places. Dialog, Drawer, NavigationDrawer and DatePicker are made of it, and
 * `component` is the one whose texts it reads. Internal: not exported from index.ts. */
export function DialogPanel({ component, title, description, children, footer, showCloseButton = true, closeLabel, headingLevel, icon, ...props }: DialogPanelProps) {
  const id = useId(); const name = showCloseButton ? text(component, 'closeLabel', closeLabel) : undefined;
  return <DialogFrame {...props} component={component} aria-labelledby={props['aria-labelledby'] ?? `${id}-title`} aria-describedby={props['aria-describedby'] ?? (description ? `${id}-description` : undefined)}>{(context, { present }) => <>
    <DialogHeader icon={icon}><DialogTitle id={`${id}-title`} headingLevel={headingLevel}>{title}</DialogTitle>{showCloseButton && <CloseButton aria-label={name} />}</DialogHeader>
    <DialogBody>{description && <DialogDescription id={`${id}-description`}>{description}</DialogDescription>}{present && (typeof children === 'function' ? children(context) : children)}</DialogBody>
    {present && footer && <DialogFooter>{typeof footer === 'function' ? footer(context) : footer}</DialogFooter>}
  </>}</DialogFrame>;
}
export function Dialog(props: DialogProps) { return <DialogPanel {...props} component="Dialog" />; }
