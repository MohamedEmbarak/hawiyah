import type { IconName } from './icons.js';
import type { NavigationLink } from './navigation-link.js';

/** A link, or a group when it has `children`. An entry without a `type` is one. */
interface NavigationLinkEntry extends Omit<NavigationLink, 'href'> {
  type?: 'link';
  id: string;
  href?: string;
  /** Opens the group when it does not hold the current page. */
  expanded?: boolean;
  children?: readonly NavigationEntry[];
}

/** Entries under a heading that is always visible and does not fold; without a label only the line above them shows. It
 * stands on the first level or directly in a group and never in another section, so that all its headings have one level. */
interface NavigationSection {
  type: 'section';
  id: string;
  label?: string;
  children: readonly NavigationEntry[];
}

/** An entry that runs something, such as signing out, and leads nowhere. */
interface NavigationAction {
  type: 'action';
  id: string;
  label: string;
  icon?: IconName;
  description?: string;
  badge?: string;
  badgeLabel?: string;
  disabled?: boolean;
}

/** The next form of NavigationItem in navigation-list.ts: one entry of a list of pages, told apart by its `type`. No
 * component reads it yet. */
export type NavigationEntry = NavigationLinkEntry | NavigationSection | NavigationAction;
