import { createCleanup, hasText, whenLinkFollowed } from '@hawiyah/core/internal';
import { createDrawer } from './drawer.js';
import type { DialogController, DialogOptions } from './dialog.js';
import { eventElement, named, remember, text, writeText } from './dom.js';
import { enhanceNavigationList, type NavigationListController, type NavigationListOptions } from './navigation-list.js';

/** navigationLabel names the nav landmark: the option, else the nav's authored aria-label, else data-hw-navigation-label on the dialog. Required. */
export interface NavigationDrawerOptions extends DialogOptions, NavigationListOptions { navigationLabel?: string }
/** refresh() recomputes which groups hold the current page, for an application that moves aria-current while the drawer is open. */
export interface NavigationDrawerController extends DialogController, NavigationListController {}

/** Existing semantic dialog/nav/details markup stays owned by the caller. */
export function createNavigationDrawer(dialog: HTMLDialogElement, options: NavigationDrawerOptions = {}): NavigationDrawerController {
  const navigation = dialog.querySelector<HTMLElement>('.hw-navigation-drawer-nav');
  if (!navigation || navigation.closest('dialog') !== dialog) throw new Error('Hawiyah: navigation drawer requires its own .hw-navigation-drawer-nav.');
  const scope = createCleanup();
  remember(scope, dialog, ['class', 'data-side']);
  remember(scope, navigation, ['aria-label']);
  dialog.classList.add('hw-dialog', 'hw-drawer', 'hw-navigation-drawer');
  if (!dialog.hasAttribute('data-side')) dialog.dataset.side = 'start';
  if (hasText(options.navigationLabel) || !named(navigation)) writeText(navigation, 'aria-label', 'NavigationDrawer', 'navigationLabel', text(dialog, 'navigationLabel', options.navigationLabel));
  const list = enhanceNavigationList(scope, dialog, navigation, options);
  let drawer: DialogController;
  // The current page may have moved while the drawer was closed: the groups follow it each time the drawer is shown.
  try { drawer = createDrawer(dialog, { ...options, onOpenChange: open => { if (open) list.refresh(); options.onOpenChange?.(open); } }); } catch (error) { scope.destroy(); throw error; }
  scope.add(() => drawer.destroy());
  scope.listen(navigation, 'click', event => {
    if (eventElement(event)?.closest('[aria-disabled="true"], [inert]')) { event.preventDefault(); return; }
    whenLinkFollowed(event, navigation, () => { if (!scope.destroyed) drawer.close(); });
  });
  return { get open() { return drawer.open; }, show: trigger => drawer.show(trigger), close: value => drawer.close(value), get expanded() { return list.expanded; }, setExpanded: list.setExpanded, refresh: list.refresh, destroy: () => scope.destroy() };
}
