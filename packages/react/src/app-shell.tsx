'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, text, useFragmentLink } from './shared.js';

/** `skipLabel` is the text of the skip link to the main region, which is always rendered. */
export interface AppShellProps extends ComponentPropsWithRef<'div'> { header?: ReactNode; sidebar?: ReactNode; footer?: ReactNode; mainId?: string; skipLabel?: string }
export function AppShell({ header, sidebar, footer, mainId, skipLabel, children, className, ...props }: AppShellProps) {
  const id = useId(); const main = mainId ?? `${id}-main`; const skipLink = useFragmentLink(main);
  return <div {...props} className={cx('hw-app-shell', className)}><a ref={skipLink.ref} className="hw-skip-link" href={skipLink.href}>{text('AppShell', 'skipLabel', skipLabel)}</a>{header && <div className="hw-app-shell-header">{header}</div>}{sidebar && <aside className="hw-app-shell-sidebar">{sidebar}</aside>}<main id={main} tabIndex={-1} className="hw-app-shell-main">{children}</main>{footer && <div className="hw-app-shell-footer">{footer}</div>}</div>;
}
