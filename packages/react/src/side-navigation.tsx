'use client';
import { useEffect, useId, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { foldNavigation, getNavigationCurrentId, revealNavigationCurrent } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import type { NavigationDrawerItem } from './navigation-drawer.js';
import { NavigationList, useNavigationGroups } from './navigation-list.js';
import type { NavigationListOptions } from './navigation-list.js';
import { cx, headingTag, rootLabel, text, useControllable } from './shared.js';
import type { RootName } from './shared.js';

/** The same item model; one array feeds SideNavigation and NavigationDrawer. */
export type SideNavigationItem = NavigationDrawerItem;
interface SideNavigationBaseProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'>, NavigationListOptions {
  items: readonly SideNavigationItem[];
  /** Writes data-sticky="true": from 64rem the navigation sticks and scrolls inside its own box. */
  sticky?: boolean;
  /** White is for a dark or busy page around the navigation, grey for a light one. */
  surface?: 'default' | 'muted';
  /** Level of the headings of sections, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  /** Below 64rem the list folds behind a button that shows `label`. From 64rem it always stands open. */
  collapsible?: boolean;
  /** Whether a collapsible navigation is unfolded. */
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  /** Areas of the navigation above and below the list. With `sticky` only the list scrolls between them. */
  header?: ReactNode; footer?: ReactNode;
}
/** `label` names the navigation landmark; an aria-label or aria-labelledby from the application names it instead. With
 * `collapsible` it is also the text of the button. */
export type SideNavigationProps = SideNavigationBaseProps & RootName;
/** The NavigationDrawer list outside a drawer: page links and native group disclosures. The current link is brought into view inside the navigation's own scroll box. */
export function SideNavigation({ items, label, sticky = false, surface, headingLevel, externalLabel, expanded, defaultExpanded, onExpandedChange, exclusive, onAction, collapsible = false, open: controlledOpen, defaultOpen = false, onOpenChange, header, footer, className, onClick, onKeyDown, ref, ...props }: SideNavigationProps) {
  const id = useId(), name = rootLabel('SideNavigation', props, label);
  const toggleText = collapsible ? text('SideNavigation', 'label', label, 'collapsible is set') : undefined;
  const navigation = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null), toggle = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => navigation.current!, []);
  const groups = useNavigationGroups(items, { expanded, defaultExpanded, onExpandedChange, exclusive });
  const [open, setOpen] = useControllable(controlledOpen, defaultOpen, onOpenChange);
  const current = getNavigationCurrentId(items), { currentShown } = groups;
  // In a low window header, list and footer scroll together, so the box is then the navigation itself.
  useEffect(() => { if (currentShown && !revealNavigationCurrent(body.current)) revealNavigationCurrent(navigation.current); }, [current, currentShown, open]);
  const fold = (event: { nativeEvent: Event; currentTarget: HTMLElement }) => { if (collapsible && open) foldNavigation(event.nativeEvent, event.currentTarget, toggle.current, () => setOpen(false)); };
  const regions = Boolean(header || footer), part = (region: 'header' | 'body' | 'footer') => ({ id: collapsible ? `${id}-${region}` : undefined, className: `hw-side-navigation-${region}` });
  const list = <NavigationList component="SideNavigation" id={collapsible && !regions ? `${id}-body` : undefined} items={items} groups={groups} Heading={headingTag(headingLevel, 2)} externalLabel={() => text('SideNavigation', 'externalLabel', externalLabel, 'a link is external')} onAction={onAction} />;
  return <nav {...props} ref={navigation} className={cx('hw-side-navigation', 'hw-navigation-drawer-nav', className)} aria-label={name} data-sticky={sticky ? 'true' : undefined} data-surface={surface} data-collapsible={collapsible ? 'true' : undefined} data-open={collapsible ? open : undefined}
    onClick={event => { onClick?.(event); fold(event); }} onKeyDown={event => { onKeyDown?.(event); fold(event); }}>
    {collapsible && <button ref={toggle} type="button" className="hw-button hw-side-navigation-toggle" data-variant="secondary" aria-expanded={open} aria-controls={[header && `${id}-header`, `${id}-body`, footer && `${id}-footer`].filter(Boolean).join(' ')} onClick={() => setOpen(value => !value)}><Icon name="menu-01" />{toggleText}</button>}
    {regions ? <>{header && <div {...part('header')}>{header}</div>}<div ref={body} {...part('body')}>{list}</div>{footer && <div {...part('footer')}>{footer}</div>}</> : list}
  </nav>;
}
