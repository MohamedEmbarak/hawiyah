// Which items of a breadcrumb trail stand where. The adapters draw the whole trail at every width, with the button of its
// short form and the link back; breadcrumb.css shows one or the other by the width of the window, so nothing is measured.

export interface BreadcrumbEntry { href?: string; current?: boolean; disabled?: boolean }
export interface BreadcrumbTrail {
  /** The current page: the first item flagged `current`, else the last one. -1 in an empty trail. */
  current: number;
  /** The page above it, for the link back on a phone: the nearest item before it that is a link. -1 when there is none. */
  parent: number;
  /** The items behind the button of the short form, which stands after the first item. Without one there is no button. */
  middle: readonly number[];
  /** Whether the trail has more items than the limit, so that wide windows show the short form too. */
  truncated: boolean;
}

const LIMIT = 5;

/**
 * `visibleItems` is the limit (default 5, at least 2); `false` never shortens. The button stands for the pages between the
 * first and the current one, which is nearly always the last. A trail within the limit has a short form for windows of
 * medium width when these are two or more: for one page the button would save nothing. An `expanded` trail shows everything.
 */
export function getBreadcrumbTrail(items: readonly BreadcrumbEntry[], visibleItems: number | false = LIMIT, expanded = false): BreadcrumbTrail {
  const flagged = items.findIndex(item => item.current), current = flagged < 0 ? items.length - 1 : flagged;
  let parent = current - 1; while (parent >= 0 && (!items[parent]!.href || items[parent]!.disabled)) parent -= 1;
  const limit = visibleItems === false || expanded ? Infinity : Math.max(2, Number.isFinite(visibleItems) ? Math.floor(visibleItems) : LIMIT);
  const long = items.length > limit, middle = items.flatMap((_, index) => limit < Infinity && index > 0 && index < current && (long || current > 2) ? [index] : []);
  return { current, parent: Math.max(parent, -1), middle, truncated: long && middle.length > 0 };
}

/** Takes the focus on from the button of the short form once the hidden items are back: to the first of them that is a
 * link, else to the next link of the trail, else to the one before the button. */
export function focusRevealedItem(list: Element): void {
  const links = [...list.querySelectorAll<HTMLElement>('a[href]')], [first] = list.children;
  (links.find(link => !first?.contains(link)) ?? links[0])?.focus();
}
