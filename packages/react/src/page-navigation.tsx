'use client';
import type { ComponentPropsWithRef } from 'react';
import { Icon } from './icon.js';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

export interface PageNavigationLink {
  href: string;
  /** Which page it is, such as "Previous page". */
  label: string;
  /** The title of that page. It follows `label` in the name of the link. */
  title?: string;
}
interface PageNavigationBaseProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'> {
  /** The page before this one. The first page has none. */
  previous?: PageNavigationLink;
  /** The page after this one. The last page has none. */
  next?: PageNavigationLink;
}
export type PageNavigationProps = PageNavigationBaseProps & RootName;
/** What a link shows after its icon. The space parts the two words of its name. */
const words = ({ label, title }: PageNavigationLink) => <><span className="hw-page-navigation-direction">{label}</span>{title && <> <span className="hw-page-navigation-title">{title}</span></>}</>;
/** Plain links to the page before and the page after this one. Without either of them there is nothing. */
export function PageNavigation({ label, previous, next, className, ...props }: PageNavigationProps) {
  if (!previous && !next) return null;
  return <nav {...props} className={cx('hw-page-navigation', className)} aria-label={rootLabel('PageNavigation', props, label)}>
    {previous && <a className="hw-page-navigation-link" data-hw-previous="" rel="prev" href={previous.href}><Icon name="arrow-left-01" />{words(previous)}</a>}
    {next && <a className="hw-page-navigation-link" data-hw-next="" rel="next" href={next.href}><Icon name="arrow-right-01" />{words(next)}</a>}
  </nav>;
}
