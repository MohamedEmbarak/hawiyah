import { createCleanup, reserveStickySpace, revealNavigationRow } from '@hawiyah/core/internal';

export interface SecondaryNavController {
  /** Call it when the current page has changed: brings its link into view. */
  refresh(): void;
  destroy(): void;
}

/** Enhances an authored `nav.hw-secondary-nav`. The row scrolls without a script; this brings the link of the current page into
 * view, and a bar with data-placement="bottom" writes its height, so that what floats above the page stays clear of it. */
export function createSecondaryNav(navigation: HTMLElement): SecondaryNavController {
  const scope = createCleanup();
  const refresh = () => { if (!scope.destroyed) revealNavigationRow(navigation); };
  if (navigation.dataset.placement === 'bottom') scope.add(reserveStickySpace(navigation));
  refresh();
  return { refresh, destroy: () => scope.destroy() };
}
