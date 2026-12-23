'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react';
import { toneIcons } from '@hawiyah/core';
import type { FocusTarget, HeadingLevel, IconName } from '@hawiyah/core';
import { focusAfterRemoval, hasText } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { cx, headingTag, text } from './shared.js';
import { Button } from './button.js';

interface AlertBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  variant?: 'default' | 'outline' | 'minimal';
  /** `sm` is for a card, a cell of a table or a notice of one line. */
  size?: 'sm' | 'md';
  /** `page` is a notice at the top of the page, as wide as the page. A title makes it a region with that name; nothing is announced by itself. */
  placement?: 'inline' | 'page';
  title?: ReactNode;
  /** The level of the title, 1 to 6, for a message that belongs to the page. Without it the title is no heading, and in a page notice it has level 2. */
  headingLevel?: HeadingLevel;
  /** Another packaged icon in the colour of the tone, or `false` for none. */
  icon?: IconName | false;
  /** A word for the tone, such as "Warning:", that a screen reader hears before the title. Give it when the title does not say it itself. */
  toneLabel?: string;
  /** One or two buttons or links that belong to the message. */
  actions?: ReactNode;
}
/** `onDismiss` renders a close button named by `closeLabel`; the application removes the alert. `finalFocus` is what takes the
 * focus when the alert has gone after a press on that button or on an action: an element, a ref or a function. Without it the
 * application places the focus. */
export type AlertProps = AlertBaseProps & { onDismiss?: () => void; closeLabel?: string; finalFocus?: FocusTarget | RefObject<HTMLElement | null> };
/** Informational messages use status; urgent errors use alert. Override role when static. */
export function Alert({ tone = 'info', variant, size, placement, title, headingLevel, icon, toneLabel, actions, onDismiss, closeLabel, finalFocus, children, className, role, onClickCapture, ...props }: AlertProps) {
  const generated = useId(), titleId = `${props.id ?? generated}-title`;
  const data = props as Record<string, unknown>;
  const page = placement === 'page', titled = hasText(title);
  const named = hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  const Title = page || headingLevel ? headingTag(headingLevel, 2) : 'p';
  // The element of a ref is read when the focus moves, as a function is asked.
  const target = finalFocus && 'current' in finalFocus ? () => finalFocus.current : finalFocus;
  return <div {...props} onClickCapture={event => { onClickCapture?.(event); focusAfterRemoval(event.currentTarget, event, target); }} className={cx('hw-alert', className)} data-tone={tone} data-variant={variant ?? data['data-variant']} data-size={size ?? data['data-size']} data-placement={placement ?? data['data-placement']}
    role={role ?? (page ? titled || named ? 'region' : undefined : tone === 'danger' ? 'alert' : 'status')} aria-labelledby={page && titled && !named ? titleId : props['aria-labelledby']}>
    {icon !== false && <Icon name={icon ?? toneIcons[tone]} className="hw-alert-icon" />}
    <div className="hw-alert-content">
      <div className="hw-alert-text">{hasText(toneLabel) && <span className="hw-sr-only">{`${toneLabel} `}</span>}{titled && <Title className="hw-alert-title" id={titleId}>{title}</Title>}{children}</div>
      {hasText(actions) && <div className="hw-alert-actions">{actions}</div>}
    </div>
    {onDismiss && <Button variant="ghost" className="hw-alert-dismiss" aria-label={text('Alert', 'closeLabel', closeLabel, 'onDismiss is given')} onClick={() => onDismiss()}><Icon name="cancel-01" size="md" /></Button>}
  </div>;
}
