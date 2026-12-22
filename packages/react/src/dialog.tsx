'use client';
import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactElement, ReactNode, RefObject } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { restoreFocusAfterClose } from '@hawiyah/core/internal';
import { assignRef, cx, headingTag, text, useControllable } from './shared.js';
import { Button } from './button.js';

export interface DialogProps extends Omit<ComponentPropsWithRef<'dialog'>, 'open' | 'children' | 'title'> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  trigger?: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
  children?: ReactNode | ((context: { close: () => void }) => ReactNode);
  footer?: ReactNode | ((context: { close: () => void }) => ReactNode);
  closeOnBackdrop?: boolean;
  /** Name of the header close button, which is always rendered. */
  closeLabel?: string;
  /** Level of the title, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  /** The element inside the dialog that takes focus on every opening. It wins over `autoFocus` on a control of the
   * content; without either, the browser focuses the first control, which is the close button. */
  initialFocus?: RefObject<HTMLElement | null>;
}
/** React answers `autoFocus` with a call to `focus()` when the control mounts, which has no effect inside a closed
 * dialog, and writes no autofocus attribute that the browser could follow later. `watch` notes that call: it runs in the
 * ref of the dialog's first child, before the content after it mounts, and the layout effect ends it in the same commit. */
function useAutoFocus() {
  const target = useRef<HTMLElement | null>(null); const known = useRef(new WeakSet<Element>()); const watched = useRef<HTMLElement[]>([]);
  useLayoutEffect(() => { for (const control of watched.current.splice(0)) delete (control as Partial<HTMLElement>).focus; });
  const watch = (dialog: HTMLElement | null | undefined) => {
    if (!dialog || dialog.hasAttribute('open')) return;
    for (const control of dialog.querySelectorAll<HTMLElement>('button, input, select, textarea')) {
      if (known.current.has(control)) continue;
      known.current.add(control); watched.current.push(control);
      control.focus = () => { target.current = control; };
    }
  };
  return { target, watch };
}
/** The attribute makes the browser choose `target` in its own focusing steps, so focus does not visit the close button first. */
function showModal(dialog: HTMLDialogElement, target: HTMLElement | null | undefined) {
  const inside = target && dialog.contains(target) ? target : undefined; const mark = inside && !inside.hasAttribute('autofocus');
  if (mark) inside.setAttribute('autofocus', '');
  try { dialog.showModal(); } finally { if (mark) inside.removeAttribute('autofocus'); }
  if (inside && dialog.ownerDocument.activeElement !== inside) inside.focus();
}
/** The dialog of Dialog, of the drawers and of DatePicker; `component` is the one whose `closeLabel` it reads. Internal: not exported from index.ts. */
export function DialogPanel({ component, open: controlled, defaultOpen = false, onOpenChange, title, description, trigger, children, footer, closeOnBackdrop = true, closeLabel, headingLevel, initialFocus, ref, className, onCancel, onClose, onClick, onPointerDown, onPointerCancel, ...props }: DialogProps & { component: string }) {
  const Heading = headingTag(headingLevel, 2);
  const id = useId();
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const [nativeCloseVersion, setNativeCloseVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  // The activated trigger. Safari does not focus a button that is clicked, so the browser has nothing to return to.
  const opener = useRef<HTMLElement | null>(null);
  const backdropStarted = useRef(false);
  const autoFocus = useAutoFocus();
  const returnFocus = (node: HTMLDialogElement) => {
    restoreFocusAfterClose(node, opener.current ?? previousFocus.current, previousFocus.current);
    opener.current = null;
  };
  const close = () => { backdropStarted.current = false; setOpen(false); };
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      backdropStarted.current = false;
      previousFocus.current = node.ownerDocument.activeElement as HTMLElement | null;
      showModal(node, initialFocus?.current ?? autoFocus.target.current);
    } else if (!open && node.open) {
      backdropStarted.current = false;
      node.close();
      returnFocus(node);
    }
  }, [open, nativeCloseVersion]);
  useEffect(() => {
    const node = dialog.current;
    return () => {
      if (node?.open) {
        node.close();
        returnFocus(node);
      }
    };
  }, []);
  const context = { close };
  return <>
    {trigger && cloneElement(trigger, { onClick: event => { trigger.props.onClick?.(event); if (!event.defaultPrevented) { opener.current = event.currentTarget; setOpen(true); } }, 'aria-haspopup': 'dialog' })}
    <dialog {...props} ref={node => { dialog.current = node; assignRef(ref, node); }} className={cx('hw-dialog', className)} aria-labelledby={props['aria-labelledby'] ?? `${id}-title`} aria-describedby={props['aria-describedby'] ?? (description ? `${id}-description` : undefined)}
      onCancel={event => { backdropStarted.current = false; onCancel?.(event); if (!event.defaultPrevented) { event.preventDefault(); close(); } }}
      onClose={event => {
        backdropStarted.current = false;
        onClose?.(event);
        if (open && !event.currentTarget.open) {
          returnFocus(event.currentTarget);
          close();
          if (controlled !== undefined) setNativeCloseVersion(version => version + 1);
        }
      }}
      onPointerDown={event => {
        onPointerDown?.(event);
        const bounds = event.currentTarget.getBoundingClientRect();
        backdropStarted.current = !event.defaultPrevented && event.button === 0 && event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      }}
      onPointerCancel={event => { backdropStarted.current = false; onPointerCancel?.(event); }}
      onClick={event => {
        const started = backdropStarted.current;
        backdropStarted.current = false;
        onClick?.(event);
        if (event.defaultPrevented || !closeOnBackdrop || !started || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      }}>
      <header className="hw-dialog-header" ref={header => autoFocus.watch(header?.parentElement)}><Heading id={`${id}-title`}>{title}</Heading><Button variant="ghost" aria-label={text(component, 'closeLabel', closeLabel)} onClick={close}><span className="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true" /></Button></header>
      <div className="hw-dialog-body">{description && <p id={`${id}-description`}>{description}</p>}{typeof children === 'function' ? children(context) : children}</div>
      {footer && <footer className="hw-dialog-footer">{typeof footer === 'function' ? footer(context) : footer}</footer>}
    </dialog>
  </>;
}
export function Dialog(props: DialogProps) { return <DialogPanel {...props} component="Dialog" />; }
