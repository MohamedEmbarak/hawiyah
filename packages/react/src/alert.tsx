'use client';
import type { ComponentPropsWithRef } from 'react';
import { Icon } from './icon.js';
import { cx, text } from './shared.js';
import { Button } from './button.js';

interface AlertBaseProps extends ComponentPropsWithRef<'div'> {
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  variant?: 'default' | 'outline' | 'minimal';
  title?: string;
}
/** `onDismiss` renders a close button named by `closeLabel`; the application removes the alert and places focus. */
export type AlertProps = AlertBaseProps & ({ onDismiss?: undefined; closeLabel?: string } | { onDismiss: () => void; closeLabel: string });
/** Informational messages use status; urgent errors use alert. Override role when static. */
export function Alert({ tone = 'info', variant, title, onDismiss, closeLabel, children, className, role, ...props }: AlertProps) {
  return <div {...props} {...(variant ? { 'data-variant': variant } : {})} className={cx('hw-alert', className)} data-tone={tone} role={role ?? (tone === 'danger' ? 'alert' : 'status')}><div className="hw-alert-content">{title && <strong>{title}</strong>}{children}</div>{onDismiss && <Button variant="ghost" className="hw-alert-dismiss" aria-label={text('Alert', 'closeLabel', closeLabel, 'onDismiss is given')} onClick={() => onDismiss()}><Icon name="cancel-01" size="md" /></Button>}</div>;
}
