import { createCleanup, focusRevealedItem, getBreadcrumbTrail } from '@hawiyah/core/internal';
import { emit, nameRoot, remember, required, requireText, templated, text } from './dom.js';
import { bindSettings } from './provider.js';

export interface BreadcrumbOptions {
  /** Name of the navigation (data-hw-label), unless the markup names it. Required. */
  label?: string;
  /** A trail of more items than this, at least 2, shows the first and the last one with a button between them
   * (data-hw-visible-items). `false` never shortens it. Default 5. */
  visibleItems?: number | false;
  /** Names the button that shows the hidden items (data-hw-expand-label). Required unless visibleItems is false. */
  expandLabel?: string;
  /** The words of the link that stands in place of the trail on a phone and leads to the parent page
   * (data-hw-back-label="Back to {label}"). Without it they are the label of that page. */
  getBackLabel?: string | ((item: BreadcrumbParent) => string);
  /** Whether every item shows from the start. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}
export interface BreadcrumbParent { label: string; href: string }
export interface BreadcrumbController { readonly expanded: boolean; setExpanded(expanded: boolean): void; destroy(): void }

/** Enhances an authored nav.hw-breadcrumb with its list: it adds the link back to the parent page and the button of the
 * short form. An authored .hw-breadcrumb-back stays as written. Without the script the whole trail shows. */
export function createBreadcrumb(root: HTMLElement, options: BreadcrumbOptions = {}): BreadcrumbController {
  const list = required<HTMLElement>(root, 'ol, ul'), entries = [...list.children] as HTMLElement[], document = root.ownerDocument, scope = createCleanup();
  const items = entries.map(entry => {
    const link = entry.querySelector<HTMLAnchorElement>('a[href]');
    return { label: (entry.textContent ?? '').trim(), href: link?.getAttribute('href') ?? undefined, current: !!entry.querySelector('[aria-current]:not([aria-current="false"])'), disabled: !!entry.querySelector('[aria-disabled="true"]') };
  });
  const limit = options.visibleItems ?? root.dataset.hwVisibleItems, visibleItems = limit === false || limit === 'false' ? false : limit === undefined ? undefined : Number(limit);
  remember(scope, root, ['aria-label', 'data-truncated']);
  for (const entry of entries) remember(scope, entry, ['data-hw-middle']);
  let expanded = options.expanded ?? false;

  const back = root.querySelector('.hw-breadcrumb-back') ? undefined : document.createElement('a'), icon = document.createElement('span'), words = document.createTextNode('');
  icon.className = 'hw-icon'; icon.dataset.icon = 'arrow-left-01'; icon.dataset.directional = 'true'; icon.dataset.size = 'sm'; icon.setAttribute('aria-hidden', 'true');
  if (back) { back.className = 'hw-breadcrumb-back'; back.append(icon, words); scope.add(() => back.remove()); }
  const more = document.createElement('li'), button = document.createElement('button');
  more.dataset.hwMore = ''; button.type = 'button'; button.className = 'hw-breadcrumb-more'; button.setAttribute('aria-expanded', 'false'); button.textContent = '…'; more.append(button);
  scope.add(() => more.remove());
  const backLabel = templated(root, 'getBackLabel', options.getBackLabel, (item: BreadcrumbParent) => ({ label: item.label }));

  const render = () => {
    nameRoot(root, 'Breadcrumb', text(root, 'label', options.label));
    const name = text(root, 'expandLabel', options.expandLabel), named = visibleItems !== false && requireText('Breadcrumb', 'expandLabel', name, 'visibleItems is not false');
    const trail = getBreadcrumbTrail(items, named ? visibleItems : false, expanded), parent = items[trail.parent] as BreadcrumbParent | undefined;
    if (trail.truncated) root.dataset.truncated = 'true'; else root.removeAttribute('data-truncated');
    entries.forEach((entry, index) => entry.toggleAttribute('data-hw-middle', trail.middle.includes(index)));
    if (trail.middle.length) { button.setAttribute('aria-label', name!); if (!more.isConnected) entries[0]!.after(more); } else more.remove();
    if (!back) return;
    if (parent) { back.setAttribute('href', parent.href); words.data = backLabel(parent) || parent.label; root.prepend(back); } else back.remove();
  };
  const setExpanded = (next: boolean) => {
    if (scope.destroyed || next === expanded) return;
    // The button goes away with the items it hid, so the focus that was on it goes on to them.
    const focused = document.activeElement === button;
    expanded = next; render(); if (focused) focusRevealedItem(list);
    emit<'Breadcrumb'>(root, { expanded }); options.onExpandedChange?.(expanded);
  };
  scope.listen(button, 'click', () => { button.focus(); setExpanded(true); });
  bindSettings(scope, root, 'Breadcrumb', render);
  render();
  return { get expanded() { return expanded; }, setExpanded, destroy: () => scope.destroy() };
}
