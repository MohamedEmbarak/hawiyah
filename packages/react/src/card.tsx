'use client';
import { createElement } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, useLinkRef } from './shared.js';

export interface CardProps extends ComponentPropsWithRef<'article'> {
  header?: ReactNode;
  footer?: ReactNode;
  variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost';
  /** Turns the complete card into a native link. Do not nest interactive content. */
  href?: string;
  target?: string;
  rel?: string;
  disabled?: boolean;
}
export function Card({ header, footer, children, className, variant, href, disabled, onClick, ref, ...props }: CardProps) {
  const action = href !== undefined;
  return createElement(action ? 'a' : 'article', {
    ...props, ref: useLinkRef('Card', ref), className: cx('hw-card', action && 'hw-card-action', className),
    'data-variant': variant ?? (props as Record<string, unknown>)['data-variant'],
    'data-disabled': disabled || undefined,
    ...(action ? { href: disabled ? undefined : href, role: disabled ? 'link' : props.role, 'aria-disabled': disabled || undefined, tabIndex: disabled ? -1 : props.tabIndex } : {}),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (disabled) { event.preventDefault(); event.stopPropagation(); return; }
      onClick?.(event);
    },
  }, header && <header className="hw-card-header">{header}</header>, <div className="hw-card-body">{children}</div>, footer && <footer className="hw-card-footer">{footer}</footer>);
}
