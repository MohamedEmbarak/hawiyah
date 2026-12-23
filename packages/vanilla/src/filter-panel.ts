import type { AppliedFilterItem } from '@hawiyah/core';
import { closeFilterPanel, createCleanup, observeFilterPanel, prepareAppliedFilterFocus } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, named, nameRoot, remember, required, requireText, templated, text, writeText } from './dom.js';
import { bindSettings } from './provider.js';

export type { AppliedFilterItem } from '@hawiyah/core';

/** The texts of the toggle, the submit button and the clear button are authored. `label` and `getActiveMessage` fall back
 * to `data-hw-*` attributes on the form. */
export interface FilterPanelOptions {
  /** Name of the form (data-hw-label), unless the markup names it. Required. */
  label?: string;
  /** Text shown in the toggle while the count is above 0 (data-hw-active-message="{count} active"). Required then. */
  getActiveMessage?: string | ((count: number) => string);
  /** Number of filters in use (data-hw-active-count). Without it an authored .hw-filter-panel-count stays as written. */
  activeCount?: number;
  /** Whether the content shows below 48rem; else the authored data-open, else false. From 48rem it always shows. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Receives the data of the submitted form. The native submission is prevented while this is given. */
  onApply?: (data: FormData) => void;
  /** The authored [data-hw-clear] button was activated. The controller clears nothing by itself. */
  onClear?: () => void;
}
export interface FilterPanelController { readonly open: boolean; setOpen(open: boolean): void; setActiveCount(count: number): void; destroy(): void }

/** Enhances an authored form.hw-filter-panel, which must not be inside another form. Its FilterGroups are native details,
 * named by their summary unless the markup names them; one that is closed is opened when the browser reports an invalid
 * control inside it. */
export function createFilterPanel(form: HTMLFormElement, options: FilterPanelOptions = {}): FilterPanelController {
  const toggle = required<HTMLButtonElement>(form, '.hw-filter-panel-toggle');
  const content = required<HTMLElement>(form, '.hw-filter-panel-content');
  const scope = createCleanup();
  remember(scope, form, ['data-open', 'aria-label']); remember(scope, toggle, ['type', 'aria-expanded', 'aria-controls']);
  nameRoot(form, 'FilterPanel', text(form, 'label', options.label));
  if (!toggle.hasAttribute('type')) toggle.type = 'button';
  toggle.setAttribute('aria-controls', ensureId(scope, content, 'filter-panel'));
  // Without a name the controls in a group would not say which filter they belong to.
  for (const group of form.querySelectorAll<HTMLElement>('.hw-filter-group')) {
    const summary = group.querySelector<HTMLElement>(':scope > summary');
    if (summary && !named(group)) { remember(scope, group, ['aria-labelledby']); group.setAttribute('aria-labelledby', ensureId(scope, summary, 'filter-group')); }
  }
  const activeMessage = templated(form, 'getActiveMessage', options.getActiveMessage, (count: number) => ({ count }));
  const authored = [...toggle.childNodes];
  let count = toggle.querySelector<HTMLElement>('.hw-filter-panel-count');
  if (count) { const element = count, nodes = [...element.childNodes]; remember(scope, element, ['hidden']); scope.add(() => element.replaceChildren(...nodes)); }
  scope.add(() => { if (count && !authored.some(node => node.contains(count))) toggle.replaceChildren(...authored); });
  let given: number | undefined;
  bindSettings(scope, form, 'FilterPanel', () => { if (given !== undefined) setActiveCount(given); });
  const setActiveCount = (active: number) => {
    if (scope.destroyed) return;
    given = active;
    const message = active > 0 ? activeMessage(active) : undefined;
    const shown = active > 0 && requireText('FilterPanel', 'getActiveMessage', message, 'activeCount is above 0');
    if (shown && !count) { count = form.ownerDocument.createElement('span'); count.className = 'hw-filter-panel-count'; toggle.append(' ', count); }
    if (!count) return;
    count.textContent = shown ? message! : ''; count.hidden = !shown;
  };
  const authoredCount = form.getAttribute('data-hw-active-count');
  const activeCount = options.activeCount ?? (authoredCount === null ? undefined : Number(authoredCount));
  if (activeCount !== undefined) setActiveCount(activeCount);

  let open = options.open ?? form.dataset.open === 'true';
  const render = () => { form.dataset.open = String(open); toggle.setAttribute('aria-expanded', String(open)); };
  const setOpen = (next: boolean) => {
    if (scope.destroyed || next === open) return;
    open = next; render(); emit<'FilterPanel'>(form, { open }); options.onOpenChange?.(open);
  };
  render();
  scope.listen(toggle, 'click', () => setOpen(!open));
  scope.listen(form, 'click', event => {
    const clear = eventElement(event)?.closest('[data-hw-clear]');
    if (clear && form.contains(clear)) { emit<'FilterPanel'>(form, { clear: true }); options.onClear?.(); }
  });
  scope.listen(form, 'submit', event => {
    if (!options.onApply || event.defaultPrevented) return;
    event.preventDefault();
    const data = new FormData(form);
    closeFilterPanel(form, () => setOpen(false));
    emit<'FilterPanel'>(form, { apply: data }); options.onApply(data);
  });
  // The event does not bubble, so it is heard while it is captured, before the browser looks for a control it can focus.
  // Safari finds none in what has just been opened until the layout has been read.
  scope.listen(form, 'invalid', event => {
    setOpen(true);
    for (let group = eventElement(event)?.closest<HTMLDetailsElement>('details'); group && form.contains(group); group = group.parentElement?.closest('details')) group.open = true;
    form.getBoundingClientRect();
  }, true);
  // The window became narrower while a control of a closed panel had focus.
  const observer = observeFilterPanel(form, () => setOpen(true)); scope.add(() => observer.destroy());
  return { get open() { return open; }, setOpen, setActiveCount, destroy: () => scope.destroy() };
}

export interface AppliedFiltersOptions {
  /** Name of the group (data-hw-label), unless the markup names it. Required. */
  label?: string;
  /** The filters in use. Without it the authored li[data-hw-value] are the items and stay as written. */
  items?: readonly AppliedFilterItem[];
  /** Name of a remove button that has none (data-hw-remove-label="Remove {label}"). Required then. */
  getRemoveLabel?: string | ((item: AppliedFilterItem) => string);
  /** The remove button of a chip was activated. The application removes the item, through setItems or in its own markup. */
  onRemove?: (id: string) => void;
}
export interface AppliedFiltersController { setItems(items: readonly AppliedFilterItem[]): void; destroy(): void }

/** Enhances an authored div.hw-applied-filters. It is hidden without items. When removing an item removes the button that had
 * focus, focus goes to the next chip, else the previous one, else the toggle of the nearest FilterPanel while it is
 * displayed, else the first control of that panel. */
export function createAppliedFilters(root: HTMLElement, options: AppliedFiltersOptions = {}): AppliedFiltersController {
  const doc = root.ownerDocument;
  const scope = createCleanup();
  remember(scope, root, ['role', 'aria-label', 'hidden']);
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  nameRoot(root, 'AppliedFilters', text(root, 'label', options.label));
  const removeLabel = templated(root, 'getRemoveLabel', options.getRemoveLabel, (item: AppliedFilterItem) => ({ label: item.label }));
  // An application that authored remove buttons listens to hw:change, so the chips rendered later have them too.
  const removable = !!options.onRemove || !!root.querySelector('.hw-chip > button');
  // The buttons without a name of their own.
  const unnamed = new WeakMap<Element, AppliedFilterItem>();
  const name = (button: HTMLElement, item: AppliedFilterItem) => { unnamed.set(button, item); writeText(button, 'aria-label', 'AppliedFilters', 'getRemoveLabel', removeLabel(item), 'a chip can be removed'); };
  bindSettings(scope, root, 'AppliedFilters', () => { for (const button of root.querySelectorAll<HTMLElement>('.hw-chip > button')) { const item = unnamed.get(button); if (item) name(button, item); } });
  let pending: { control: Element; focus: () => void } | undefined;
  const settle = () => {
    if (scope.destroyed) return;
    root.hidden = !root.querySelector(':scope > ul > li');
    if (pending && !pending.control.isConnected) { const { focus } = pending; pending = undefined; focus(); }
  };

  // The label each entry shows. An entry whose id and label stay the same is kept, with the focus inside it.
  const shown = new WeakMap<Element, string>();
  const removeButton = (entry: Element) => entry.querySelector<HTMLElement>('.hw-chip > button');
  for (const entry of root.querySelectorAll<HTMLElement>(':scope > ul > li[data-hw-value]')) {
    const button = removeButton(entry), label = [...(button?.parentElement ?? entry).childNodes].filter(node => node !== button).map(node => node.textContent).join('').trim();
    const item = { id: entry.dataset.hwValue!, label };
    shown.set(entry, item.label);
    if (button && !named(button) && !button.textContent!.trim()) { remember(scope, button, ['aria-label']); name(button, item); }
  }
  const chip = (item: AppliedFilterItem) => {
    const entry = doc.createElement('li'), box = doc.createElement('span');
    entry.dataset.hwValue = item.id; box.className = 'hw-chip'; box.dataset.tone = 'neutral'; box.textContent = item.label;
    if (removable) {
      const button = doc.createElement('button'), icon = doc.createElement('span');
      button.type = 'button'; name(button, item);
      icon.className = 'hw-icon'; icon.dataset.icon = 'cancel-01'; icon.dataset.size = 'md'; icon.setAttribute('aria-hidden', 'true');
      button.append(icon); box.append(button);
    }
    entry.append(box); shown.set(entry, item.label);
    return entry;
  };
  let list: HTMLElement | undefined;
  const setItems = (items: readonly AppliedFilterItem[]) => {
    if (scope.destroyed) return;
    if (!list) {
      const found = root.querySelector<HTMLElement>(':scope > ul');
      list = found ?? doc.createElement('ul');
      if (found) { const nodes = [...found.childNodes]; scope.add(() => found.replaceChildren(...nodes)); }
      else { const created = list; created.setAttribute('role', 'list'); root.append(created); scope.add(() => created.remove()); }
    }
    const target = list, current = [...target.children] as HTMLElement[], focused = current.find(entry => entry.contains(doc.activeElement))?.dataset.hwValue;
    const entries = items.map(item => current.find(entry => entry.dataset.hwValue === item.id && shown.get(entry) === item.label) ?? chip(item));
    for (const entry of current) if (!entries.includes(entry)) entry.remove();
    entries.forEach((entry, index) => { if (target.children[index] !== entry) target.insertBefore(entry, target.children[index] ?? null); });
    // An item that is still listed, with a new label, keeps the focus its button had.
    const entry = focused === undefined ? undefined : entries.find(candidate => candidate.dataset.hwValue === focused);
    if (entry && !entry.contains(doc.activeElement)) removeButton(entry)?.focus({ preventScroll: true });
    settle();
  };
  if (options.items) setItems(options.items); else settle();
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('.hw-chip > button'), entry = button?.closest<HTMLElement>('li');
    if (!button || !entry || !root.contains(button)) return;
    const id = entry.dataset.hwValue ?? '';
    pending = { control: button, focus: prepareAppliedFilterFocus(root) };
    emit<'AppliedFilters'>(root, { remove: id }); options.onRemove?.(id); settle();
  });
  // The application may take an authored item out of the document later, or without the controller.
  const Observer = doc.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(settle); observer.observe(root, { childList: true, subtree: true }); scope.add(() => observer.disconnect()); }
  return { setItems, destroy: () => scope.destroy() };
}
