'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { prepareToastDismissFocus } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { assignRef, cx, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export interface ToastMessage { id: string; title?: ReactNode; message: ReactNode; tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; urgent?: boolean; dismissible?: boolean }
interface ToastRegionBaseProps<Item extends ToastMessage> extends ComponentPropsWithRef<'section'> {
  messages: readonly Item[];
  variant?: 'default' | 'inline' | 'banner';
  position?: 'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
}
/** `getDismissLabel` names a toast's dismiss button and is required with `onDismiss`. In a string `{title}` is the text of the title, or of the message without one. */
export type ToastRegionProps<Item extends ToastMessage = ToastMessage> = ToastRegionBaseProps<Item> & RootName & { onDismiss?: (id: string) => void; getDismissLabel?: string | ((message: Item) => string) };
export function ToastRegion<Item extends ToastMessage = ToastMessage>({ messages, onDismiss, label, getDismissLabel, variant, position, className, ref, ...props }: ToastRegionProps<Item>) {
  const name = rootLabel('ToastRegion', props, label); const dismissLabel = onDismiss ? text('ToastRegion', 'getDismissLabel', getDismissLabel, 'onDismiss is given') : undefined;
  const region = useRef<HTMLElement | null>(null);
  const pending = useRef<(() => void) | undefined>(undefined);
  const [request, setRequest] = useState(0);
  const data = props as Record<string, unknown>;
  const presentation = variant ?? data['data-variant'];
  useLayoutEffect(() => {
    pending.current?.();
    pending.current = undefined;
  }, [request]);
  const render = (message: Item) => <article key={message.id} className="hw-toast" data-hw-toast={message.id} data-tone={message.tone ?? 'info'}>
    {presentation === 'banner' && <span className="hw-toast-icon" aria-hidden="true" />}
    <div className="hw-toast-content">{message.title && <strong>{message.title}</strong>}<p>{message.message}</p></div>
    {onDismiss && message.dismissible !== false && <Button type="button" variant="ghost" className="hw-toast-dismiss" data-hw-dismiss="" aria-label={dismissLabel?.(message) || undefined} onClick={event => {
      const notice = event.currentTarget.closest<HTMLElement>('[data-hw-toast]');
      if (region.current && notice) pending.current = prepareToastDismissFocus(region.current, notice);
      try { onDismiss(message.id); } finally {
        // Even a rejected request gets a commit boundary and discards its snapshot.
        setRequest(previous => previous + 1);
      }
    }}><span className="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true" /></Button>}
  </article>;
  return <section {...props} ref={element => {region.current = element; assignRef(ref, element);}} className={cx('hw-toast-region', className)} tabIndex={props.tabIndex ?? -1} aria-label={name} data-variant={presentation} data-position={position ?? data['data-position']}>
    <div role="status" aria-live="polite" aria-relevant="additions text" data-hw-live="polite">{messages.filter(message => !message.urgent).map(render)}</div>
    <div role="alert" aria-live="assertive" aria-relevant="additions text" data-hw-live="assertive">{messages.filter(message => message.urgent).map(render)}</div>
  </section>;
}
