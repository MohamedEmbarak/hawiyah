import type { IconName } from './icons.js';

/** One link of a navigation, the same in the header, the footer, the row of a section and the lists of pages, so that one array
 * can feed them all. React uses it with ReactNode as the label, Vue and Angular with text. A component that does not show a
 * field says so in its own table. */
export interface NavigationLink<Label = string> {
  label: Label;
  href: string;
  /** The page that is shown now. */
  current?: boolean;
  /** Leads to another site, in a new tab. */
  external?: boolean;
  /** Shown as text that cannot be followed. */
  disabled?: boolean;
  /** Icon before the label. */
  icon?: IconName;
  /** A second line under the label. On a disabled link it is the place for the reason. */
  description?: Label;
  /** A short text at the end, such as a number. */
  badge?: string;
  /** What the badge means, read in place of it. */
  badgeLabel?: string;
  /** Language of the label when it is not that of the page. */
  lang?: string;
}

/** Links under a common heading: a column of the footer or of an open branch in the header. */
export interface NavigationLinkGroup<Label = string> {
  label?: string;
  links: readonly NavigationLink<Label>[];
}
