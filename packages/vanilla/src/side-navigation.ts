import { createCleanup, foldNavigation, revealNavigationCurrent } from '@hawiyah/core/internal';
import { emit, ensureId, nameRoot, remember, text } from './dom.js';
import { enhanceNavigationList, type NavigationListController, type NavigationListOptions } from './navigation-list.js';

export interface SideNavigationOptions extends NavigationListOptions {
  /** Name of the nav landmark: an authored aria-label or aria-labelledby, else the option, else data-hw-label. Required. */
  label?: string;
  /** Whether a navigation with an authored `button.hw-side-navigation-toggle` is unfolded below 64rem; else the authored
   * data-open, else false. From 64rem the list always shows. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}
export interface SideNavigationController extends NavigationListController { readonly open: boolean; setOpen(open: boolean): void; destroy(): void }

/** Enhances the authored NavigationDrawer list outside a drawer. Entries are native links, buttons and disclosures. An
 * authored `button.hw-side-navigation-toggle` at the start of the nav, whose text the application writes, folds the rest. */
export function createSideNavigation(nav: HTMLElement, options: SideNavigationOptions = {}): SideNavigationController {
  const scope = createCleanup();
  remember(scope, nav, ['class', 'aria-label']);
  const own = ['hw-side-navigation', 'hw-navigation-drawer-nav'];
  if (!own.every(name => nav.classList.contains(name))) nav.className = [...own, ...[...nav.classList].filter(name => !own.includes(name))].join(' ');
  nameRoot(nav, 'SideNavigation', text(nav, 'label', options.label));
  let revealed: Element | null = null;
  // Scrolls only the box of the navigation, never on a server DOM. In a low window header, list and footer scroll together,
  // so the box is then the nav itself.
  const reveal = () => { if (!revealNavigationCurrent(nav.querySelector<HTMLElement>(':scope > .hw-side-navigation-body'))) revealNavigationCurrent(nav); };
  const follow = () => {
    const current = nav.querySelector('a[href][aria-current="page"]');
    if (current === revealed) return;
    revealed = current; if (current) reveal();
  };
  const list = enhanceNavigationList(scope, nav, nav, options, reveal);

  const toggle = nav.querySelector<HTMLButtonElement>(':scope > .hw-side-navigation-toggle');
  let open = options.open ?? nav.dataset.open === 'true';
  const render = () => { if (toggle) { nav.dataset.open = String(open); toggle.setAttribute('aria-expanded', String(open)); } };
  const setOpen = (next: boolean) => {
    if (scope.destroyed || !toggle || next === open) return;
    open = next; render(); if (open) reveal(); emit<'SideNavigation'>(nav, { open }); options.onOpenChange?.(open);
  };
  if (toggle) {
    remember(scope, nav, ['data-collapsible', 'data-open']); remember(scope, toggle, ['type', 'aria-expanded', 'aria-controls']);
    nav.dataset.collapsible = 'true'; if (!toggle.hasAttribute('type')) toggle.type = 'button';
    toggle.setAttribute('aria-controls', [...nav.children].filter((part): part is HTMLElement => part !== toggle).map(part => ensureId(scope, part, 'side-navigation')).join(' '));
    render();
    scope.listen(toggle, 'click', () => setOpen(!open));
    for (const type of ['click', 'keydown']) scope.listen(nav, type, event => { if (open) foldNavigation(event, nav, toggle, () => setOpen(false)); });
  }
  follow();
  return {
    get open() { return toggle ? open : true; }, setOpen, get expanded() { return list.expanded; }, setExpanded: list.setExpanded,
    refresh() { list.refresh(); if (!scope.destroyed) follow(); }, destroy: () => scope.destroy(),
  };
}
