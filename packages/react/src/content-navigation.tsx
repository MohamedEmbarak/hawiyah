'use client';
import {useEffect, useId, useImperativeHandle, useRef, useState} from 'react';
import type {ComponentPropsWithRef, ReactNode, RefObject} from 'react';
import {flushSync} from 'react-dom';
import {hasText, observeContentNavigation} from '@hawiyah/core/internal';
import type {ContentNavigationItem, HeadingLevel} from '@hawiyah/core';
import {Icon} from './icon.js';
import {cx, headingTag, rootLabel, text, useControllable, useFragmentLink} from './shared.js';
import type {RootName} from './shared.js';

export type {ContentNavigationItem} from '@hawiyah/core';
interface ContentNavigationBaseProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'> {
  items: readonly ContentNavigationItem[];
  showHeading?: boolean;
  /** Level of the heading, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  sticky?: boolean;
  scrollRoot?: HTMLElement | null;
  offset?: number;
  /** The address follows the reader: a followed link adds an entry to the history, so Back returns to the section before,
   * and scrolling to another section replaces the address. Off by default. */
  updateHash?: boolean;
  /** Below 1200px the list folds behind a button that shows `label`. From there on it always stands open. */
  collapsible?: boolean;
  /** Whether a collapsible list is unfolded. */
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  onCurrentChange?: (id: string) => void;
}
/** `label` names the navigation landmark and is the text of its heading. An aria-label or
 * aria-labelledby from the application names the landmark instead; no heading is printed then.
 * With `collapsible` it is also the text of the button. */
export type ContentNavigationProps = ContentNavigationBaseProps & RootName;
type Observer = ReturnType<typeof observeContentNavigation>;

function ContentNavigationLink({item, current, observer}: {item: ContentNavigationItem; current: boolean; observer: RefObject<Observer | undefined>}) {
  const link = useFragmentLink(item.id, {navigate: id => observer.current?.follow(id) ?? false});
  return <a className="hw-content-nav-link" ref={link.ref} href={link.href} data-hw-section={item.id} aria-current={current ? 'location' : undefined}><span className="hw-content-nav-marker" aria-hidden="true" /><span className="hw-content-nav-label">{item.label}</span></a>;
}

/** Local section navigation; the application owns section elements and their IDs. */
export function ContentNavigation({items, label, showHeading = true, headingLevel, sticky = false, scrollRoot = null, offset = 80, updateHash = false, collapsible = false, open: controlledOpen, defaultOpen = false, onOpenChange, onCurrentChange, className, ref, ...props}: ContentNavigationProps) {
  const name = rootLabel('ContentNavigation', props, label); const Heading = headingTag(headingLevel, 2);
  const listId = useId(), toggleText = collapsible ? text('ContentNavigation', 'label', label, 'collapsible is set') : undefined;
  const [open, setOpen] = useControllable(controlledOpen, defaultOpen, onOpenChange);
  const navigation = useRef<HTMLElement>(null), toggle = useRef<HTMLButtonElement>(null);
  const observer = useRef<Observer | undefined>(undefined);
  const latest = useRef({items, scrollRoot, offset, updateHash, open, setOpen, onCurrentChange}); latest.current = {items, scrollRoot, offset, updateHash, open, setOpen, onCurrentChange};
  const [current, setCurrent] = useState('');
  useImperativeHandle(ref, () => navigation.current!, []);
  useEffect(() => {
    if (!navigation.current) return;
    observer.current = observeContentNavigation({navigation: navigation.current, getItems: () => latest.current.items, getScrollRoot: () => latest.current.scrollRoot, offset: () => latest.current.offset, updateHash: () => latest.current.updateHash,
      // The page folds the list before it scrolls, because the sections below move up.
      fold: {button: () => toggle.current, isOpen: () => latest.current.open, close: () => flushSync(() => latest.current.setOpen(false))},
      onCurrentChange: id => {setCurrent(id); latest.current.onCurrentChange?.(id);}});
    return () => observer.current?.destroy();
  }, []);
  useEffect(() => {observer.current?.refresh();}, [items, scrollRoot, offset]);
  const renderItems = (entries: readonly ContentNavigationItem[], nested = false): ReactNode => <ul className={nested ? 'hw-content-nav-sublist' : 'hw-content-nav-list'} id={collapsible && !nested ? listId : undefined}>{entries.map(item => <li key={item.id}>
    {item.disabled ? <span className="hw-content-nav-link" role="link" aria-disabled="true" data-hw-section={item.id}><span className="hw-content-nav-marker" aria-hidden="true" /><span className="hw-content-nav-label">{item.label}</span></span> : <ContentNavigationLink item={item} current={current === item.id} observer={observer} />}
    {!!item.children?.length && renderItems(item.children, true)}
  </li>)}</ul>;
  const button = collapsible && <button ref={toggle} type="button" className="hw-content-nav-toggle" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(value => !value)}>{toggleText}<Icon name="arrow-down-01" /></button>;
  return <nav {...props} ref={navigation} className={cx('hw-content-nav', className)} aria-label={name} data-sticky={sticky || undefined} data-collapsible={collapsible || undefined} data-open={collapsible ? open : undefined}>
    {showHeading && hasText(label) ? <Heading className="hw-content-nav-heading">{button ? <><span className="hw-content-nav-title">{label}</span>{button}</> : label}</Heading> : button}{renderItems(items)}
  </nav>;
}
