import { getView } from './browser-view.js';
import { revealNavigationCurrent } from './navigation-list.js';
import { reserveTopSpace } from './sticky-offset.js';
import { observeScrollableBody } from './visible-area.js';

/** What stays in view while the page scrolls: the header, the side areas, or both. */
export type AppShellSticky = 'none' | 'header' | 'sidebar' | 'all';

/** Shows the link of the current page in a side area that scrolls: at once, and when another link becomes the current one. */
function followCurrentLink(side: HTMLElement): () => void {
  const reveal = () => { revealNavigationCurrent(side); };
  const view = getView(side); const changes = view?.MutationObserver ? new view.MutationObserver(reveal) : undefined;
  reveal(); changes?.observe(side, { attributes: true, attributeFilter: ['aria-current'], subtree: true });
  return () => { changes?.disconnect(); };
}

/**
 * What the stylesheet cannot do for the parts of a shell that stay in view. The height of the header is kept free at the top
 * of the page. A side area scrolls by itself: it shows the link of the current page, and one that holds nothing for the Tab
 * key is a stop of its own while it overflows. The returned function ends all of it.
 */
export function observeAppShell(sticky: AppShellSticky | undefined, header: HTMLElement | null | undefined, sides: readonly (HTMLElement | null | undefined)[]): () => void {
  const ends: Array<() => void> = [];
  if (header && (sticky === 'header' || sticky === 'all')) ends.push(reserveTopSpace(header));
  if (sticky === 'sidebar' || sticky === 'all') for (const side of sides) if (side) ends.push(observeScrollableBody(side, null), followCurrentLink(side));
  return () => { for (const end of ends.splice(0)) end(); };
}
