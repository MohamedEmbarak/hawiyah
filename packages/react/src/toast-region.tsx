'use client';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { getToastDuration, getToastIcon, observeToastRegion } from '@hawiyah/core/internal';
import type { ToastRegionObserver } from '@hawiyah/core/internal';
import type { ToastMessage as ToastMessageOf } from '@hawiyah/core';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { Spinner } from './spinner.js';
import { assignRef, cx, ownText, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export type { ToastAction } from '@hawiyah/core';
export type ToastMessage = ToastMessageOf<ReactNode>;
interface ToastRegionBaseProps extends ComponentPropsWithRef<'section'> {
  messages: readonly ToastMessage[];
  variant?: 'default' | 'inline' | 'banner';
  /** Where the messages stand in the window: `top-end` without it. `inline` leaves them in the flow of the page, as the variant `inline` does. A page with a header that stays at the top sets `--hw-toast-header-offset`. */
  position?: 'inline' | 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';
  /** Milliseconds after which a message leaves by itself, 5000 or more. A message can have a time of its own. Without one it stays, and so does every
   * message that is urgent, that has the tone `danger` or an action, or that cannot be dismissed. The time stops while the reader is at the messages or away from the page. */
  duration?: number;
  /** The time of a message is over. Without this handler `onDismiss` hears of it. */
  onExpire?: (id: string) => void;
  /** The action of a message was pressed. An action without `href` is a button that is rendered only with this handler. When the application
   * takes the message away in response, the focus goes on to the next one. */
  onAction?: (id: string) => void;
  /** A word for the tone, such as "Error:", which a screen reader hears before the message. Give it when the titles and messages do not say it
   * themselves. */
  getToneLabel?: (tone: NonNullable<ToastMessage['tone']>) => string;
  /** Keys that move the focus to the messages, and back from there, in the format of `aria-keyshortcuts`: "F8", "Alt+T". They work while a message is
   * shown. Escape leads back as well. Tell people the keys, for example in the label: "Notifications, F8". */
  shortcut?: string;
}
/** `getDismissLabel` names a toast's dismiss button and is required with `onDismiss`. In a string `{title}` is the text of the title, or of the message without one. */
export type ToastRegionProps = ToastRegionBaseProps & RootName & { onDismiss?: (id: string) => void; getDismissLabel?: string | ((message: ToastMessage) => string) };
export function ToastRegion({ messages, onDismiss, onExpire, onAction, duration, getToneLabel, shortcut, label, getDismissLabel, variant, position, className, ref, ...props }: ToastRegionProps) {
  const name = rootLabel('ToastRegion', props, label); const dismissLabel = onDismiss ? text('ToastRegion', 'getDismissLabel', getDismissLabel, 'onDismiss is given') : undefined;
  const generated = useId();
  const region = useRef<HTMLElement | null>(null);
  const observer = useRef<ToastRegionObserver<ToastMessage> | undefined>(undefined);
  /** What stays while a modal dialog is in front of the region. */
  const [held, setHeld] = useState<readonly ToastMessage[] | null>(null); const shown = held ?? messages;
  const latest = useRef({ messages, duration, shortcut, onDismiss, onExpire }); latest.current = { messages, duration, shortcut, onDismiss, onExpire };
  const data = props as Record<string, unknown>;
  const presentation = variant ?? data['data-variant'];
  useLayoutEffect(() => {
    const current = observer.current = observeToastRegion<ToastMessage>(region.current!, {
      getDuration: id => {
        const { messages: list, duration: time, onDismiss: dismiss, onExpire: expire } = latest.current; const message = list.find(item => item.id === id);
        return message && (dismiss || expire) ? getToastDuration(message, time) : null;
      },
      onExpire: id => (latest.current.onExpire ?? latest.current.onDismiss)?.(id),
      onHold: setHeld,
      getShortcut: () => latest.current.shortcut,
    });
    return () => { current.destroy(); observer.current = undefined; };
  }, []);
  // Every render: the application may take a message away only after its server has answered.
  useLayoutEffect(() => { observer.current?.sync(latest.current.messages); });
  const toneLabel = ownText('ToastRegion', 'getToneLabel', getToneLabel);
  const render = (message: ToastMessage) => {
    const tone = message.tone ?? 'info', icon = getToastIcon(message), word = toneLabel?.(tone);
    const action = message.action && (message.action.href != null || onAction) ? message.action : undefined;
    // Two messages can have the same action, so each action is described by its message.
    const contentId = action && `${props.id ?? generated}-${encodeURIComponent(message.id)}`;
    return <article key={message.id} className="hw-toast" data-hw-toast={message.id} data-tone={tone}>
    {message.loading ? <Spinner aria-hidden="true" className="hw-toast-icon" /> : icon && <Icon name={icon} className="hw-toast-icon" />}
    <div className="hw-toast-content" id={contentId} aria-atomic="true">{word && <span className="hw-sr-only">{word} </span>}{message.title && <strong>{message.title}</strong>}<p>{message.message}</p></div>
    {action && <div className="hw-toast-actions">{action.href != null
      ? <a className="hw-link" href={action.href} data-hw-toast-action="" aria-describedby={contentId}>{action.label}</a>
      : <Button type="button" variant="outline" size="sm" data-hw-toast-action="" aria-describedby={contentId} onClick={event => { observer.current?.prepareFocus(event.currentTarget); onAction?.(message.id); }}>{action.label}</Button>}</div>}
    {onDismiss && message.dismissible !== false && <Button type="button" variant="ghost" className="hw-toast-dismiss" data-hw-dismiss="" aria-label={dismissLabel?.(message) || undefined} onClick={event => { observer.current?.prepareFocus(event.currentTarget); onDismiss(message.id); }}><Icon name="cancel-01" size="md" /></Button>}
  </article>;
  };
  return <section {...props} ref={element => {region.current = element; assignRef(ref, element);}} className={cx('hw-toast-region', className)} tabIndex={props.tabIndex ?? -1} aria-label={name} aria-keyshortcuts={shortcut || props['aria-keyshortcuts']} data-variant={presentation} data-position={position ?? data['data-position']}>
    <div role="alert" aria-live="assertive" aria-atomic="false" aria-relevant="additions text" data-hw-live="assertive">{shown.filter(message => message.urgent).map(render)}</div>
    <div role="status" aria-live="polite" aria-atomic="false" aria-relevant="additions text" data-hw-live="polite">{shown.filter(message => !message.urgent).map(render)}</div>
  </section>;
}
