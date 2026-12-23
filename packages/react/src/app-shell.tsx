'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, text } from './shared.js';
import { SkipLinkAnchor } from './skip-link.js';

/** `skipLabel` is the text of the skip link to the main region, which is always rendered. */
export interface AppShellProps extends ComponentPropsWithRef<'div'> { header?: ReactNode; sidebar?: ReactNode; footer?: ReactNode; mainId?: string; skipLabel?: string }
export function AppShell({ header, sidebar, footer, mainId, skipLabel, children, className, ...props }: AppShellProps) {
  const id = useId(); const main = mainId ?? `${id}-main`;
  return <div {...props} className={cx('hw-app-shell', className)}><SkipLinkAnchor targetId={main}>{text('AppShell', 'skipLabel', skipLabel)}</SkipLinkAnchor>{header && <div className="hw-app-shell-header">{header}</div>}{sidebar && <aside className="hw-app-shell-sidebar">{sidebar}</aside>}<main id={main} tabIndex={-1} className="hw-app-shell-main">{children}</main>{footer && <div className="hw-app-shell-footer">{footer}</div>}</div>;
}
