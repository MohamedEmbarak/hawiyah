'use client';
// The native dialog of every component that opens one: the packaged ones, the roots for the parts, the navigation drawer and
// the calendar of DatePicker. Core `createModal` holds the behaviour. Internal: index.ts exports the types alone.
import { cloneElement, createContext, useContext, useEffect, useInsertionEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactElement, ReactNode, RefObject } from 'react';
import type { CloseRequest, ContentMount, FocusTarget } from '@hawiyah/core';
import { createModal, type Modal, type ModalSettings } from '@hawiyah/core/internal';
import { useContentMount } from './content-mount.js';
import { cx, useControllable, useControlRef } from './shared.js';

/** What the content of a dialog receives when it is a function. `close` closes without `onCloseRequest`: the application has decided. */
export interface DialogContentContext { close: () => void }
export type DialogContent = ReactNode | ((context: DialogContentContext) => ReactNode);
/** What a dialog takes whose content can come with its opening. */
export interface DialogMount {
  /** When the content is rendered: `all` from the start (default), `visited` with the first opening, after which it stays with
   * what the reader typed, and `active` only while the dialog is open. */
  mount?: ContentMount;
}
/** What every dialog takes. */
export interface ModalProps extends Omit<ComponentPropsWithRef<'dialog'>, 'open' | 'children' | 'title'> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called before Escape, a press beside the dialog, a close button or a swipe closes it. `request.preventDefault()` keeps it open. */
  onCloseRequest?: (request: CloseRequest) => void;
  /** Called with the state that was reached when the movement of opening or closing has ended. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Whether a press beside the dialog closes it (default true). */
  closeOnBackdrop?: boolean;
  /** Whether Escape and the Back gesture close it (default true). */
  closeOnEscape?: boolean;
  /** What takes the focus on every opening: `'title'`, an element, a ref to one, or a function that returns one. It wins over
   * `autoFocus` on a control of the content; without either, the browser focuses the first control. */
  initialFocus?: 'title' | FocusTarget | RefObject<HTMLElement | null>;
  /** What takes the focus after closing, in place of the element that opened the dialog. A function is called when the state
   * has changed, so it can return the button of the next row. */
  finalFocus?: FocusTarget | RefObject<HTMLElement | null>;
  trigger?: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
  /** Width of a dialog or of a drawer at the side, and height of a drawer at the lower edge (default `md`). `full` is the
   * whole window. The properties `--hw-dialog-inline-size` and `--hw-drawer-inline-size` set a width of your own. */
  size?: 'sm' | 'md' | 'lg' | 'full';
  /** Kind of message: the header shows its icon in its colour. Say the kind in the title or the text as well. */
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}
/** The look of a dialog in the middle of the window. */
export interface DialogLook {
  /** `notification` is the look of a short message (default `default`). */
  variant?: 'default' | 'notification';
  /** `top` keeps the upper edge where it is, however much the dialog holds (default `center`). */
  placement?: 'center' | 'top';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window (default `center`). */
  narrowLayout?: 'center' | 'sheet' | 'full';
}
/** The look of a dialog at an edge of the window. */
export interface DrawerLook {
  /** Edge of the window at which the drawer stands (default `end`). */
  side?: 'start' | 'end' | 'bottom';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window (default `side`). */
  narrowLayout?: 'side' | 'sheet' | 'full';
  /** Ground of the drawer: white, which suits a dark or busy page, or grey for a light one (default `default`). */
  surface?: 'default' | 'muted';
}

type Reference = 'aria-labelledby' | 'aria-describedby';
interface DialogContextValue {
  /** Lets the dialog refer to a part by its id until the returned function is called. */
  refer(attribute: Reference, id: string): () => void;
  /** For a layout effect of a part: notes which control after it asks for the focus with `autoFocus`. */
  watch(part: HTMLElement | null): void;
  requestClose(event: Event): void;
  tone: ModalProps['tone'];
  /** Whether a finger can push the dialog over the lower edge, so that its header shows a bar for it. */
  handle: boolean;
}
const DialogContext = createContext<DialogContextValue | undefined>(undefined);
/** The dialog around a part. Outside of one a part has nothing to name and nothing to close. */
export function useDialogPart(part: string): DialogContextValue {
  const dialog = useContext(DialogContext);
  if (!dialog) throw new Error(`Hawiyah: ${part} has to stand inside DialogRoot or DrawerRoot.`);
  return dialog;
}

/** React answers `autoFocus` with a call to `focus()` when the control mounts, which has no effect inside a closed
 * dialog, and writes no autofocus attribute that the browser could follow later. `watch` notes that call: it runs in a layout
 * effect of a part, before what stands after the part mounts, or before any control does, and the watching ends with the commit. */
function useAutoFocus() {
  const target = useRef<HTMLElement | null>(null); const known = useRef(new WeakSet<Element>()); const watched = useRef<HTMLElement[]>([]);
  const end = () => { for (const control of watched.current.splice(0)) delete (control as Partial<HTMLElement>).focus; };
  useLayoutEffect(end);
  const watch = (part: HTMLElement | null) => {
    const dialog = part?.closest('dialog');
    if (!dialog || dialog.hasAttribute('open')) return;
    for (const control of dialog.querySelectorAll<HTMLElement>('button, input, select, textarea')) {
      if (known.current.has(control) || control.closest('dialog') !== dialog) continue;
      known.current.add(control); watched.current.push(control);
      control.focus = () => { target.current = control; };
    }
    // The commit can be one of the part alone, without an effect of the dialog.
    if (watched.current.length) queueMicrotask(end);
  };
  return { watch, wanted: (dialog: HTMLElement | null) => target.current && dialog?.contains(target.current) ? target.current : undefined };
}
function elementOf<T extends FocusTarget | 'title' | undefined>(target: T | RefObject<HTMLElement | null>): T | HTMLElement | null {
  return target && typeof target === 'object' && 'current' in target ? target.current : target as T;
}

interface DialogFrameProps extends ModalProps, DialogMount, Omit<DialogLook, 'narrowLayout'>, Omit<DrawerLook, 'narrowLayout'> {
  component: string;
  narrowLayout?: DialogLook['narrowLayout'] | DrawerLook['narrowLayout'];
  /** What takes the first focus when the application names nothing. */
  defaultFocus?: ModalSettings['defaultFocus'];
  /** `present` is whether the content of the application is rendered. */
  children: (context: DialogContentContext, state: { open: boolean; present: boolean }) => ReactNode;
}
export function DialogFrame({ component, open: controlled, defaultOpen = false, onOpenChange, onCloseRequest, onOpenChangeComplete, closeOnBackdrop = true, closeOnEscape = true, initialFocus, finalFocus, defaultFocus, trigger, side, size, variant, tone, placement, narrowLayout, surface, mount, children, ref, className, onCancel, onClose, onClick, onPointerDown, onPointerCancel, ...props }: DialogFrameProps) {
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const [present, ended] = useContentMount(mount, open);
  const [nativeCloseVersion, setNativeCloseVersion] = useState(0);
  const [element, assign] = useControlRef(ref); const modal = useRef<Modal | undefined>(undefined);
  /** The same element, known also while React attaches a ref anew that the application makes with each render: the content
   * comes at that moment. */
  const dialog = useRef<HTMLDialogElement | null>(null);
  const autoFocus = useAutoFocus(); const close = () => setOpen(false);
  const settings = useRef<() => ModalSettings>(undefined!);
  settings.current = () => {
    const focus = elementOf(initialFocus);
    return { component, closeOnBackdrop, closeOnEscape, initialFocus: focus ?? autoFocus.wanted(dialog.current) ?? focus, defaultFocus, finalFocus: elementOf(finalFocus), onCloseRequest, onClose: close, onOpenChangeComplete: reached => { ended(reached); onOpenChangeComplete?.(reached); } };
  };
  // The parts come and go without a render of this component, so their ids are written here and not in the markup. A name
  // that the application gives the dialog itself stays.
  const given = useRef<Partial<Record<Reference, string>>>(props); given.current = props;
  const parts = useRef<Record<Reference, string[]>>({ 'aria-labelledby': [], 'aria-describedby': [] });
  const writeReferences = () => {
    for (const name of ['aria-labelledby', 'aria-describedby'] as const) {
      if (!dialog.current || given.current[name] !== undefined) continue;
      if (parts.current[name].length) dialog.current.setAttribute(name, parts.current[name].join(' ')); else dialog.current.removeAttribute(name);
    }
  };
  useLayoutEffect(() => { dialog.current = element.current; writeReferences(); });
  // Content that comes with the opening is in the page by now, and has not asked for the focus yet.
  useInsertionEffect(() => { if (present) autoFocus.watch(dialog.current); }, [present]);
  // The style sheet reads the look from attributes, so the server writes the same page. What is not given is not written:
  // an attribute of the application stays then.
  const look = Object.fromEntries(Object.entries({ 'data-side': side, 'data-size': size, 'data-variant': variant, 'data-tone': tone, 'data-placement': placement, 'data-narrow-layout': narrowLayout, 'data-surface': surface }).filter(([, value]) => value !== undefined));
  const handle = closeOnBackdrop && (side === 'bottom' || narrowLayout === 'sheet');
  const context = useMemo<DialogContextValue>(() => ({
    refer(attribute, id) {
      parts.current[attribute].push(id); writeReferences();
      return () => { const ids = parts.current[attribute]; ids.splice(ids.indexOf(id), 1); writeReferences(); };
    },
    watch: autoFocus.watch,
    requestClose(event) { modal.current?.requestClose('close-button', event); },
    tone, handle,
    // Everything else reads the refs above, which stay the same.
  }), [tone, handle]);
  useEffect(() => {
    const created = createModal(dialog.current!, () => settings.current()); modal.current = created;
    return () => { created.destroy(); modal.current = undefined; };
  }, []);
  useEffect(() => { modal.current?.sync(open); }, [open, nativeCloseVersion]);
  useEffect(() => { modal.current?.refresh(); });
  return <DialogContext value={context}>
    {trigger && cloneElement(trigger, { onClick: event => { trigger.props.onClick?.(event); if (event.defaultPrevented) return; if (modal.current) modal.current.opener = event.currentTarget; setOpen(true); }, 'aria-haspopup': 'dialog' })}
    <dialog {...props} {...look} ref={assign} className={cx('hw-dialog', side && 'hw-drawer', className)} closedby={closeOnEscape ? props.closedby : 'none'}
      // The handlers of the application come first, so it can prevent the event.
      onCancel={event => { onCancel?.(event); if (modal.current?.cancel(event.nativeEvent)) { event.preventDefault(); close(); } }}
      onClose={event => { onClose?.(event); if (modal.current?.closed(event.nativeEvent)) { close(); setNativeCloseVersion(version => version + 1); } }}
      onPointerDown={event => { onPointerDown?.(event); modal.current?.pointerDown(event.nativeEvent); }}
      onPointerCancel={event => { onPointerCancel?.(event); modal.current?.pointerCancel(); }}
      onClick={event => { onClick?.(event); modal.current?.click(event.nativeEvent); }}>
      {children({ close }, { open, present })}
    </dialog>
  </DialogContext>;
}
