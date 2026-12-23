'use client';
import { Fragment, useCallback, useEffect, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { focusRevealedItem, getBreadcrumbTrail } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { cx, ownText, rootLabel, text, useControllable } from './shared.js';
import type { RootName } from './shared.js';

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  /** An icon before the label. It is decoration: the label names the link. */
  icon?: IconName;
  /** The page the reader is on. Without a flagged item it is the last one. */
  current?: boolean;
  disabled?: boolean;
}
interface BreadcrumbBaseProps extends ComponentPropsWithRef<'nav'> {
  items: readonly BreadcrumbItem[];
  /** Whether every item shows. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** The words of the link that stands in place of the trail on a phone and leads to the parent page. Without it they are
   * the label of that page. */
  getBackLabel?: string | ((item: BreadcrumbItem) => string);
  /** The trail stands on a coloured surface. */
  onColor?: boolean;
}
/** A trail of more than `visibleItems` items (5 by default, at least 2) shows the first and the last one, with a button
 * between them that `expandLabel` names. `false` never shortens it. */
type BreadcrumbLength = { visibleItems?: number | false; expandLabel: string } | { visibleItems: false; expandLabel?: string };
export type BreadcrumbProps = BreadcrumbBaseProps & BreadcrumbLength & RootName;
/** The current item is text with aria-current="page", never a link. */
export function Breadcrumb({ items, label, visibleItems, expandLabel, expanded, defaultExpanded = false, onExpandedChange, getBackLabel, onColor, className, ...props }: BreadcrumbProps) {
  const [open, setOpen] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const list = useRef<HTMLOListElement>(null), focusMoves = useRef(false);
  const moreLabel = visibleItems === false ? undefined : text('Breadcrumb', 'expandLabel', expandLabel, 'visibleItems is not false');
  const trail = getBreadcrumbTrail(items, moreLabel ? visibleItems : false, open), parent = items[trail.parent];
  const backLabel = ownText('Breadcrumb', 'getBackLabel', getBackLabel);
  // The button goes away with the items it hid, so the focus that was on it goes on to them.
  const more = useCallback((button: HTMLButtonElement) => () => { if (button.ownerDocument.activeElement === button) focusMoves.current = true; }, []);
  useEffect(() => { if (focusMoves.current && open && list.current) focusRevealedItem(list.current); focusMoves.current = false; });
  return <nav data-on-color={onColor ? 'true' : undefined} {...props} className={cx('hw-breadcrumb', className)} aria-label={rootLabel('Breadcrumb', props, label)} data-truncated={trail.truncated ? 'true' : undefined}>
    {parent && <a className="hw-breadcrumb-back" href={parent.href}><Icon name="arrow-left-01" size="sm" />{backLabel?.(parent) || parent.label}</a>}
    <ol ref={list}>{items.map((item, index) => {
      const content = item.icon ? <><Icon name={item.icon} size="sm" />{item.label}</> : item.label;
      return <Fragment key={index}>
        <li data-hw-middle={trail.middle.includes(index) ? '' : undefined}>{index === trail.current ? <span aria-current="page">{content}</span> : item.href && !item.disabled ? <a href={item.href}>{content}</a> : <span role={item.disabled ? 'link' : undefined} aria-disabled={item.disabled || undefined}>{content}</span>}</li>
        {index === 0 && trail.middle.length > 0 && <li data-hw-more=""><button ref={more} type="button" className="hw-breadcrumb-more" aria-expanded="false" aria-label={moreLabel} onClick={() => { focusMoves.current = true; setOpen(true); }}>…</button></li>}
      </Fragment>;
    })}</ol>
  </nav>;
}
