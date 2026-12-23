// One page-navigation list feeds NavigationDrawer and SideNavigation. Adapters render it;
// the rules that must not differ between them live here.
import type { IconName } from './icons.js';
import type { NavigationLink } from './navigation-link.js';
import { revealInline } from './overflow.js';
import { warnInDevelopment } from './text.js';

/** What an entry holds in the form of an adapter: text here, nodes in React. */
export interface NavigationItemText {
  /** A second line under the label. On a disabled entry it is the place for the reason. */
  description?: string;
}
interface LinkEntry<Own> extends Omit<NavigationLink, 'href' | 'icon' | 'description'> {
  type?: 'link';
  id: string;
  href?: string;
  icon?: IconName;
  /** The group stands open at the start. The group that holds the current page does so without it. */
  expanded?: boolean;
  children?: readonly NavigationItem<Own>[];
}
interface ActionEntry {
  type: 'action';
  id: string;
  label: string;
  icon?: IconName;
  badge?: string;
  badgeLabel?: string;
  disabled?: boolean;
}
/** A link, or a group when it has `children`, which the reader can fold. */
export type NavigationLinkItem<Own = NavigationItemText> = LinkEntry<Own> & Own;
/** Entries under a heading that is always visible and does not fold; without a label only the line above them shows. It
 * stands on the first level or directly in a group and never in another section, so that all its headings have one level. */
export interface NavigationSection<Own = NavigationItemText> {
  type: 'section';
  id: string;
  label?: string;
  children: readonly NavigationItem<Own>[];
}
/** An entry that runs something, such as signing out, and leads nowhere. */
export type NavigationAction<Own = NavigationItemText> = ActionEntry & Own;
/** One entry of a list of pages, told apart by its `type`; without one it is a link or a group. */
export type NavigationItem<Own = NavigationItemText> = NavigationLinkItem<Own> | NavigationSection<Own> | NavigationAction<Own>;

/** What the rules below read, the same in every adapter. */
export type AnyNavigationItem = NavigationItem<object>;
/** The part of an entry that holds others. */
interface Parent<Entry> { id: string; href?: string; children?: readonly Entry[] }
/** A link of a header or a footer, or what holds some. */
interface LinkHolder { external?: boolean; links?: readonly LinkHolder[]; groups?: readonly LinkHolder[] }

export type NavigationItemKind = 'section' | 'action' | 'disabled' | 'group' | 'link' | 'text';

/** How an entry is rendered, in this order: a section is a heading over its entries; a disabled entry is text with
 * aria-disabled and its children are not rendered; an action is a button; an entry with children is a native
 * disclosure; an entry with an href is a link; anything else is plain text. */
export function getNavigationItemKind(item: AnyNavigationItem): NavigationItemKind {
  if (item.type === 'section') return 'section';
  if (item.disabled) return 'disabled';
  if (item.type === 'action') return 'action';
  return item.children?.length ? 'group' : item.href ? 'link' : 'text';
}

/** The entries of a list as they are rendered: a section without entries is left out, and one inside another section is
 * refused, because its heading would need a level of its own. */
export function getNavigationEntries<Entry extends AnyNavigationItem>(items: readonly Entry[], inSection = false): readonly Entry[] {
  return items.filter(item => {
    if (item.type !== 'section') return true;
    if (inSection) warnInDevelopment(`navigation\u0000${item.id}`, `Hawiyah: the navigation section "${item.id}" stands inside another section and is not rendered. A section belongs on the first level or directly in a group.`);
    return !inSection && getNavigationEntries(item.children, true).length > 0;
  });
}

/** Entries inside a group. A group with its own href repeats itself as the first link,
 * under an id that no sibling uses, because a summary cannot also be a link. */
export function getNavigationGroupEntries<Entry extends { id: string }>(item: Parent<Entry>): readonly Entry[] {
  const children = item.children ?? [];
  if (!item.href) return children;
  let id = `${item.id}-page`;
  while (children.some(child => child.id === id)) id += '-page';
  return [{ ...item, id, children: undefined, expanded: undefined } as unknown as Entry, ...children];
}

/** Whether the entry is rendered as a link with aria-current="page". An external link never is: it leads to another site. */
export function isNavigationLinkCurrent(item: { href?: string; current?: boolean; external?: boolean }): boolean {
  return Boolean(item.current && item.href && !item.external);
}

/** Whether a list of links holds one of another site: the links of a header with their groups, or the columns of a footer. */
export function hasExternalLink(items: readonly LinkHolder[] | undefined): boolean {
  return items?.some(item => item.external || hasExternalLink(item.links) || hasExternalLink(item.groups)) ?? false;
}

/** Whether a link rendered inside the entry, or the entry itself as a link, is the current page. */
export function isNavigationGroupCurrent(item: AnyNavigationItem): boolean {
  if (item.type === 'section') return item.children.some(isNavigationGroupCurrent);
  if (item.type === 'action' || item.disabled) return false;
  return isNavigationLinkCurrent(item) || (item.children?.some(isNavigationGroupCurrent) ?? false);
}

/** A group stands open when `expanded` is true or when a link inside it is the current page. */
export function isNavigationGroupOpen(item: { expanded?: boolean; children?: readonly AnyNavigationItem[] }): boolean {
  return item.expanded === true || isNavigationGroupCurrent(item as AnyNavigationItem);
}

/** `data-hw-value` of the first link rendered with aria-current="page", in document order,
 * or '' when there is none. Adapters reveal the current link when this value changes. */
export function getNavigationCurrentId(items: readonly AnyNavigationItem[], inSection = false): string {
  for (const item of getNavigationEntries(items, inSection)) {
    if (item.type === 'action' || item.type !== 'section' && item.disabled) continue;
    const found = item.type === 'section' ? getNavigationCurrentId(item.children, true)
      : item.children?.length ? getNavigationCurrentId(getNavigationGroupEntries<AnyNavigationItem>(item), inSection)
        : isNavigationLinkCurrent(item) ? item.id : '';
    if (found) return found;
  }
  return '';
}

/** Brings the current link (`a[aria-current="page"]`) into view inside the navigation's own
 * scroll box, centred, without animation. It never scrolls the page and never moves focus.
 * Returns whether it scrolled. Nothing happens when the navigation does not overflow, when
 * the link is already fully visible or sits in a closed group, or without layout (a server DOM). */
export function revealNavigationCurrent(navigation: HTMLElement | null | undefined): boolean {
  if (!navigation?.ownerDocument?.defaultView || typeof navigation.getBoundingClientRect !== 'function') return false;
  if (navigation.clientHeight <= 0 || navigation.scrollHeight <= navigation.clientHeight) return false;
  const link = navigation.querySelector<HTMLElement>('a[aria-current="page"]');
  if (!link) return false;
  const outer = navigation.getBoundingClientRect(), inner = link.getBoundingClientRect();
  if (inner.height <= 0) return false;
  const top = outer.top + navigation.clientTop, bottom = top + navigation.clientHeight;
  if (inner.top >= top && inner.bottom <= bottom) return false;
  const next = navigation.scrollTop + inner.top - top - navigation.clientHeight / 2 + inner.height / 2;
  const clamped = Math.min(Math.max(0, next), navigation.scrollHeight - navigation.clientHeight);
  if (typeof navigation.scrollTo === 'function') navigation.scrollTo({ top: clamped, behavior: 'instant' as ScrollBehavior });
  else navigation.scrollTop = clamped;
  return true;
}

/** The same for a navigation that is one row and scrolls sideways. A part of the neighbour stays in view, which shows that
 * the row goes on. */
export function revealNavigationRow(navigation: HTMLElement | null | undefined): void {
  const link = navigation?.querySelector<HTMLElement>('a[aria-current="page"]');
  if (link) revealInline(navigation!, link);
}
