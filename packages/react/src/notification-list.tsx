'use client';
import { useId, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { prepareRemovalFocus } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { Button } from './button.js';
import { Badge } from './badge.js';
import { assignRef, cx, headingTag, text } from './shared.js';
import type { FieldName } from './shared.js';
import { Link } from './link.js';

export interface NotificationItem { id: string; title: ReactNode; description?: ReactNode; href?: string; dateTime?: string; dateLabel?: ReactNode; read?: boolean }
interface NotificationListBaseProps<Item extends NotificationItem> extends ComponentPropsWithRef<'section'> { items: readonly Item[]; emptyMessage: ReactNode; unreadLabel?: string; /** Level of the list heading, 1 to 6 (default 2); the item titles are one level below it. */ headingLevel?: HeadingLevel }
/** `label` is the visible heading (or pass aria-label / aria-labelledby). `getMarkReadLabel(item)` is the text of the mark-read button rendered with `onRead`; `getDismissLabel(item)` names the dismiss button rendered with `onDismiss`. In a string `{title}` is the text of the title. */
export type NotificationListProps<Item extends NotificationItem = NotificationItem> = NotificationListBaseProps<Item> & FieldName
  & { onRead?: (id: string) => void; getMarkReadLabel?: string | ((item: Item) => string) }
  & { onDismiss?: (id: string) => void; getDismissLabel?: string | ((item: Item) => string) };
/** After an action, focus moves to the same control of the next item, else the previous one, else the list. */
export function NotificationList<Item extends NotificationItem = NotificationItem>({ items, label, emptyMessage, onRead, getMarkReadLabel, onDismiss, getDismissLabel, unreadLabel, headingLevel, className, ref, ...props }: NotificationListProps<Item>) {
  const Heading = headingTag(headingLevel, 2), ItemHeading = headingTag(headingLevel, 2, 1);
  const id = useId(); const named = hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  const heading = named ? (hasText(label) ? label : undefined) : text('NotificationList', 'label', label);
  const copy = { empty: text('NotificationList', 'emptyMessage', emptyMessage), unread: text('NotificationList', 'unreadLabel', unreadLabel), markRead: onRead ? text('NotificationList', 'getMarkReadLabel', getMarkReadLabel, 'onRead is given') : undefined, dismiss: onDismiss ? text('NotificationList', 'getDismissLabel', getDismissLabel, 'onDismiss is given') : undefined };
  const region = useRef<HTMLElement | null>(null); const pending = useRef<(() => void) | undefined>(undefined);
  // Every render: the application may take the item away only after a confirmation or its server's answer.
  useLayoutEffect(() => { pending.current?.(); });
  const act = (notify: (id: string) => void, control: string) => (event: React.MouseEvent<HTMLButtonElement>, itemId: string) => {
    if (region.current) pending.current = prepareRemovalFocus(region.current, event.currentTarget, { item: ':scope > ul > li', control, fallback: region.current });
    notify(itemId);
  };
  const read = onRead && act(onRead, '[data-hw-mark-read]'); const dismiss = onDismiss && act(onDismiss, '[data-hw-dismiss]');
  return <section {...props} ref={node => { region.current = node; assignRef(ref, node); }} tabIndex={props.tabIndex ?? (onRead || onDismiss ? -1 : undefined)} className={cx('hw-notification-list', className)} aria-labelledby={props['aria-labelledby'] ?? (heading && !hasText(props['aria-label']) ? `${id}-title` : undefined)}>{heading && <Heading id={`${id}-title`}>{heading}</Heading>}{items.length ? <ul>{items.map(item => { const markRead = !item.read && read ? copy.markRead?.(item) : undefined; return <li key={item.id} data-state={item.read ? 'read' : 'unread'}><ItemHeading>{item.href ? <Link href={item.href}>{item.title}</Link> : item.title}</ItemHeading>{!item.read && copy.unread && <Badge tone="info">{copy.unread}</Badge>}{item.description && <p>{item.description}</p>}{item.dateLabel && <time dateTime={item.dateTime}>{item.dateLabel}</time>}{markRead && <Button variant="ghost" data-hw-mark-read="" onClick={event => read!(event, item.id)}>{markRead}</Button>}{dismiss && <Button variant="ghost" data-hw-dismiss="" aria-label={copy.dismiss?.(item) || undefined} onClick={event => dismiss(event, item.id)}><span className="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true" /></Button>}</li>; })}</ul> : copy.empty && <p>{copy.empty}</p>}</section>;
}
