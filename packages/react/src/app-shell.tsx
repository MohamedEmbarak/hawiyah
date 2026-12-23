'use client';
import { useEffect, useId, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import { layoutStyles } from '@hawiyah/core';
import type { AppShellSticky, LayoutSide } from '@hawiyah/core';
import { getLayoutAttributes, observeAppShell } from '@hawiyah/core/internal';
import { cx, ownText, text, useFragmentLink } from './shared.js';
export type { AppShellSticky } from '@hawiyah/core';

export interface AppShellProps extends ComponentPropsWithRef<'div'> {
  header?: ReactNode;
  /** A side area before the content: beside it from 64rem on, above it below that. Content with `data-hw-hide-below="lg"`, such
   * as a navigation that a NavigationDrawer holds there, takes the area with it. */
  sidebar?: ReactNode;
  /** Name of the sidebar for a screen reader. Needed as soon as there is an `aside` as well. */
  sidebarLabel?: string;
  /** Width of the sidebar, `18rem` without it. It takes at most 30% of the shell. */
  sidebarWidth?: string;
  /** The side of the sidebar, `start` without it. The aside stands on the other one. */
  side?: LayoutSide;
  /** A second side area after the content: beside it from 80rem on, below it before that. */
  aside?: ReactNode;
  /** Name of the aside for a screen reader. Needed with `aside`. */
  asideLabel?: string;
  /** Width of the aside, `20rem` without it. It takes at most 30% of the shell. */
  asideWidth?: string;
  footer?: ReactNode;
  /** What stays in view while the page scrolls: the header, the side areas (`sidebar`), or both (`all`). A side area then
   * scrolls by itself. Below 64rem and in a window lower than 30rem nothing stays. */
  sticky?: AppShellSticky;
  mainId?: string;
  /** Text of the skip link to the main region, which is always rendered. */
  skipLabel?: string;
}
/** The frame of a page. The regions follow in the document as header, sidebar, main, aside and footer. */
export function AppShell({ header, sidebar, sidebarLabel, sidebarWidth, side, aside, asideLabel, asideWidth, footer, sticky, mainId, skipLabel, children, className, style, ...props }: AppShellProps) {
  const id = useId(); const main = mainId ?? `${id}-main`; const skipLink = useFragmentLink(main);
  const top = useRef<HTMLDivElement>(null), first = useRef<HTMLElement>(null), second = useRef<HTMLElement>(null);
  const hasHeader = Boolean(header), hasSidebar = Boolean(sidebar), hasAside = Boolean(aside);
  useEffect(() => observeAppShell(sticky, top.current, [first.current, second.current]), [sticky, hasHeader, hasSidebar, hasAside]);
  return <div {...props} className={cx('hw-app-shell', className)} {...getLayoutAttributes({ side, sticky })} style={{ ...layoutStyles({ sidebarWidth, asideWidth }), ...style } as CSSProperties}>
    <a ref={skipLink.ref} className="hw-skip-link" href={skipLink.href}>{text('AppShell', 'skipLabel', skipLabel)}</a>
    {header && <div ref={top} className="hw-app-shell-header">{header}</div>}
    <div className="hw-app-shell-body">
      {sidebar && <aside ref={first} className="hw-app-shell-sidebar" aria-label={hasAside ? text('AppShell', 'sidebarLabel', sidebarLabel, 'there is an aside as well') : ownText('AppShell', 'sidebarLabel', sidebarLabel)}>{sidebar}</aside>}
      <main id={main} tabIndex={-1} className="hw-app-shell-main">{children}</main>
      {aside && <aside ref={second} className="hw-app-shell-aside" aria-label={text('AppShell', 'asideLabel', asideLabel, 'there is an aside')}>{aside}</aside>}
    </div>
    {footer && <div className="hw-app-shell-footer">{footer}</div>}
  </div>;
}
