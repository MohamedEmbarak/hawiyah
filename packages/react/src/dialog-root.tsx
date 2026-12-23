'use client';
import { useId, useLayoutEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { toneIcons } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import { Button } from './button.js';
import type { ButtonProps } from './button.js';
import { DialogFrame, useDialogPart } from './dialog-frame.js';
import type { DialogContent, DialogLook, DialogMount, DrawerLook, ModalProps } from './dialog-frame.js';
import { FeaturedIcon } from './featured-icon.js';
import { Icon } from './icon.js';
import { cx, headingTag, sharedText, text, useControlRef } from './shared.js';

export interface DialogRootProps extends ModalProps, DialogMount, DialogLook { children?: DialogContent }
/** A dialog that the application puts together: this is the native dialog with its behaviour, and the parts go inside. */
export function DialogRoot({ children, ...props }: DialogRootProps) { return <DialogFrame {...props} component="DialogRoot">{(context, { present }) => present && (typeof children === 'function' ? children(context) : children)}</DialogFrame>; }

export interface DrawerRootProps extends ModalProps, DialogMount, DrawerLook { children?: DialogContent }
/** DialogRoot at an edge of the window. */
export function DrawerRoot({ side = 'end', children, ...props }: DrawerRootProps) { return <DialogFrame {...props} component="DrawerRoot" side={side}>{(context, { present }) => present && (typeof children === 'function' ? children(context) : children)}</DialogFrame>; }

export interface DialogHeaderProps extends ComponentPropsWithRef<'header'> {
  /** Icon before the title, in the colour of the `tone` of the dialog. A tone brings its own icon; `false` leaves it out. */
  icon?: IconName | false;
}
/** Holds the title and, beside it, a DialogClose. It stays in view while the body scrolls. */
export function DialogHeader({ icon, className, ref, children, ...props }: DialogHeaderProps) {
  const { watch, tone, handle } = useDialogPart('DialogHeader'); const [header, assign] = useControlRef(ref);
  const glyph = icon ?? (tone && toneIcons[tone]);
  useLayoutEffect(() => watch(header.current));
  return <header {...props} data-icon={icon === false ? 'none' : undefined} ref={node => assign(node)} className={cx('hw-dialog-header', className)}>
    {handle && <span className="hw-drawer-handle" aria-hidden="true" />}
    {glyph && <FeaturedIcon className="hw-dialog-icon" icon={glyph} size="lg" tone={tone ?? 'primary'} />}
    {children}
  </header>;
}

export interface DialogTitleProps extends ComponentPropsWithRef<'h2'> {
  /** Level of the heading, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
}
/** Names the dialog around it for as long as it is there. */
export function DialogTitle({ headingLevel, id, ref, ...props }: DialogTitleProps) {
  const { refer, watch } = useDialogPart('DialogTitle'); const [title, assign] = useControlRef(ref); const generated = useId(); const own = id ?? generated;
  const Heading = headingTag(headingLevel, 2);
  useLayoutEffect(() => refer('aria-labelledby', own), [refer, own]);
  useLayoutEffect(() => watch(title.current));
  return <Heading {...props} id={own} ref={assign} />;
}

export type DialogDescriptionProps = ComponentPropsWithRef<'p'>;
/** Describes the dialog around it for as long as it is there: a screen reader says it after the title. */
export function DialogDescription({ id, ...props }: DialogDescriptionProps) {
  const { refer } = useDialogPart('DialogDescription'); const generated = useId(); const own = id ?? generated;
  useLayoutEffect(() => refer('aria-describedby', own), [refer, own]);
  return <p {...props} id={own} />;
}

export type DialogBodyProps = ComponentPropsWithRef<'div'>;
/** The part of a dialog that scrolls. */
export function DialogBody({ className, ...props }: DialogBodyProps) { useDialogPart('DialogBody'); return <div {...props} className={cx('hw-dialog-body', className)} />; }

export type DialogFooterProps = ComponentPropsWithRef<'footer'>;
/** Holds the actions, and stays in view while the body scrolls. */
export function DialogFooter({ className, ...props }: DialogFooterProps) { useDialogPart('DialogFooter'); return <footer {...props} className={cx('hw-dialog-footer', className)} />; }

export interface DialogCloseProps extends Omit<ButtonProps, 'type'> {
  /** Name of the button when it has no content of its own. It then shows the icon. */
  label?: string;
}
/** The button of DialogClose and of the packaged header, which knows its name. Internal: not exported from index.ts. */
export function CloseButton({ variant, onClick, children, ...props }: Omit<ButtonProps, 'type'>) {
  const { requestClose } = useDialogPart('DialogClose'); const filled = hasText(children);
  return <Button {...props} type="button" variant={variant ?? (filled ? 'secondary' : 'ghost')} onClick={event => { onClick?.(event); if (!event.defaultPrevented) requestClose(event.nativeEvent); }}>{filled ? children : <Icon name="cancel-01" size="md" />}</Button>;
}
/** A button that closes the dialog around it, unless `onCloseRequest` refuses. Without content it is the button of the header. */
export function DialogClose({ label, ...props }: DialogCloseProps) {
  const named = hasText(props.children) || hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  return <CloseButton {...props} aria-label={named ? props['aria-label'] : sharedText('DialogClose', 'closeLabel', label) ?? text('DialogClose', 'label', undefined, 'it has no content')} />;
}
