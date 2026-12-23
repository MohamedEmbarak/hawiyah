import { getDirection } from '@hawiyah/core';
import { createCleanup, createTypeahead, isTypeaheadKey, hasText, getNextEnabledIndex, isDisabled, warnInDevelopment } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, named, ownText, readOnly, remember, requireText, templated, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

export interface TreeViewNode { id: string; label: string }
export interface TreeViewOptions {
  value?: string; expanded?: readonly string[]; onValueChange?: (value: string) => void; onExpandedChange?: (expanded: string[]) => void;
  /** Accessible name of a collapsed branch's toggle (data-hw-expand-label="… {label}"). Required when a toggle has no authored aria-label. */
  getExpandLabel?: string | ((node: TreeViewNode) => string);
  /** Accessible name of an expanded branch's toggle (data-hw-collapse-label="… {label}"). Required when a toggle has no authored aria-label. */
  getCollapseLabel?: string | ((node: TreeViewNode) => string);
}
export interface TreeViewController extends ValueController<string> {
  readonly expanded: string[]; select(value: string): void; toggle(value: string): void;
  /** Moves the focus to the row in the tab order, or to the shown row with this value. */
  focus(options?: FocusOptions): void; focus(value: string, options?: FocusOptions): void;
}
export function createTreeView(root: HTMLElement, options: TreeViewOptions = {}): TreeViewController {
  const scope = createCleanup();
  bindSettings(scope, root, 'TreeView', () => render());
  const items = [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].filter(item => !item.parentElement?.closest('[data-hw="tree-view"]') || item.parentElement.closest('[data-hw="tree-view"]') === root);
  const values = items.map(item => item.dataset.hwValue ?? '');
  if (values.some(value => !value) || new Set(values).size !== values.length) throw new Error('Hawiyah: tree items require unique non-empty data-hw-value attributes.');
  // The tree is one flat list, as the framework adapters render it: a labelled tree item that contained its child items would show text that is not in its name (WCAG 2.5.3).
  if (items.some(item => item.parentElement?.closest('[role="treeitem"]'))) throw new Error('Hawiyah: tree items are a flat list ordered parent first; give each item its aria-level instead of nesting it.');
  remember(scope, root, ['role']); root.setAttribute('role', 'tree');
  // Structure comes from the authored aria-level: the parent of an item is the nearest earlier item one level up.
  const parents = new Map<HTMLElement, HTMLElement>(); const levels = new Map<HTMLElement, number>(); const branches = new Set<HTMLElement>();
  { const path: HTMLElement[] = []; for (const item of items) { const authored = Number(item.getAttribute('aria-level')); const level = Math.min(Number.isInteger(authored) && authored > 0 ? authored : 1, path.length + 1); path.length = level - 1; const above = path[level - 2]; if (above) { parents.set(item, above); branches.add(above); } levels.set(item, level); path.push(item); } }
  // A toggle or an authored aria-expanded on an item with no child item after it usually means that a child lost its aria-level.
  const childless = items.find(item => !branches.has(item) && (item.hasAttribute('aria-expanded') || [...item.children].some(child => child.hasAttribute('data-hw-tree-toggle'))));
  if (childless) warnInDevelopment('TreeView\u0000aria-level', `Hawiyah: TreeView item "${childless.dataset.hwValue}" has a toggle or aria-expanded but no child item after it. Give each child item its aria-level; the toggle does nothing without one.`);
  const toggles = new Map<HTMLElement, { toggle: HTMLElement; icon: HTMLElement | undefined; authored: string | null }>();
  const labelOf = (item: HTMLElement) => item.querySelector(':scope > [data-hw-tree-label]')?.textContent ?? [...item.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join('');
  const expandLabel = templated(root, 'getExpandLabel', options.getExpandLabel, (node: TreeViewNode) => ({ label: node.label, id: node.id }));
  const collapseLabel = templated(root, 'getCollapseLabel', options.getCollapseLabel, (node: TreeViewNode) => ({ label: node.label, id: node.id }));
  const parent = (item: HTMLElement): HTMLElement | undefined => parents.get(item);
  const within = (item: HTMLElement | undefined, branch: HTMLElement) => { for (let ancestor = item && parent(item); ancestor; ancestor = parent(ancestor)) if (ancestor === branch) return true; return false; };
  const authoredExpanded = items.filter(item => branches.has(item) && item.getAttribute('aria-expanded') === 'true').map(item => item.dataset.hwValue!);
  items.forEach(item => {
    remember(scope, item, ['tabindex', 'aria-selected', 'aria-expanded', 'aria-level', 'aria-posinset', 'aria-setsize', 'hidden', 'style']);
    const toggle = [...item.children].find(child => child.hasAttribute('data-hw-tree-toggle')) as HTMLElement | undefined;
    if (toggle) {
      remember(scope, toggle, ['tabindex', 'aria-label']); toggle.tabIndex = -1; buttonType(scope, toggle);
      const icon = [...toggle.children].find(child => child.classList.contains('hw-icon') && ['add-01', 'minus-sign'].includes(child.getAttribute('data-icon') ?? '')) as HTMLElement | undefined;
      if (icon) remember(scope, icon, ['data-icon']);
      toggles.set(item, { toggle, icon, authored: toggle.getAttribute('aria-label') });
    }
    // The item is named by its label alone, so the toggle's name is not part of it.
    const label = [...item.children].find(child => child.hasAttribute('data-hw-tree-label')) as HTMLElement | undefined;
    if (label && !named(item)) { remember(scope, item, ['aria-labelledby']); item.setAttribute('aria-labelledby', ensureId(scope, label, 'tree-label')); }
    const level = levels.get(item)!; const siblings = items.filter(candidate => parent(candidate) === parent(item));
    if (!branches.has(item)) item.removeAttribute('aria-expanded');
    item.style.setProperty('--hw-tree-depth', String(level - 1)); item.setAttribute('aria-level', String(level)); item.setAttribute('aria-posinset', String(siblings.indexOf(item) + 1)); item.setAttribute('aria-setsize', String(siblings.length));
  });
  let expanded = new Set(options.expanded ?? authoredExpanded);
  let value = options.value ?? root.dataset.hwValue ?? items.find(item => item.getAttribute('aria-selected') === 'true')?.dataset.hwValue ?? '';
  if (!values.includes(value)) value = '';
  let focused = value;
  const visible = () => items.filter(item => { for (let ancestor = parent(item); ancestor; ancestor = parent(ancestor)) if (!expanded.has(ancestor.dataset.hwValue!)) return false; return true; });
  const render = () => {
    // The rows of a collapsed branch are hidden; the controller owns `hidden` on the items.
    const shown = new Set(visible()); items.forEach(item => { item.hidden = !shown.has(item); });
    branches.forEach(item => item.setAttribute('aria-expanded', String(expanded.has(item.dataset.hwValue!))));
    toggles.forEach(({ toggle, icon, authored }, item) => {
      const open = expanded.has(item.dataset.hwValue!); const node = { id: item.dataset.hwValue!, label: labelOf(item).trim() };
      const input = open ? 'getCollapseLabel' : 'getExpandLabel', own = hasText(ownText<unknown>(root, input, options[input])), label = (open ? collapseLabel : expandLabel)(node);
      // The name in the markup comes after the text of the tree and before the common text of `enhance`.
      const name = (own ? [label, authored] : [authored, label]).find(hasText);
      if (name) toggle.setAttribute('aria-label', name); else { toggle.removeAttribute('aria-label'); requireText('TreeView', input, undefined); }
      icon?.setAttribute('data-icon', open ? 'minus-sign' : 'add-01');
    });
    // Tab enters the tree at an item that can be chosen. While the focus is in the tree, its place is the item that has it, also an unavailable one.
    const reachable = visible().filter(item => !isDisabled(item) || item === root.ownerDocument.activeElement);
    if (!reachable.some(item => item.dataset.hwValue === focused)) focused = (reachable.find(item => item.dataset.hwValue === value) ?? reachable.find(item => !isDisabled(item)))?.dataset.hwValue ?? '';
    items.forEach(item => { item.setAttribute('aria-selected', String(item.dataset.hwValue === value)); item.tabIndex = !blocked(root) && item.dataset.hwValue === focused ? 0 : -1; });
  };
  const focus = (row?: string | FocusOptions, options?: FocusOptions) => { const next = typeof row === 'string' ? row : focused; if (typeof row !== 'string') options = row; if (scope.destroyed || blocked(root)) return; const item = visible().find(item => item.dataset.hwValue === next); if (!item) return; if (!isDisabled(item)) { focused = next; render(); } item.focus(options); };
  const select = (next: string) => { const item = visible().find(item => item.dataset.hwValue === next); if (scope.destroyed || !item || blocked(root) || readOnly(root) || isDisabled(item) || next === value) return; value = next; focused = next; render(); emit<'TreeView'>(root, { value }); options.onValueChange?.(value); };
  const toggle = (next: string) => { const item = items.find(item => item.dataset.hwValue === next); if (scope.destroyed || !item || !branches.has(item) || blocked(root) || isDisabled(item)) return; const closing = expanded.has(next); const restoreFocus = closing && within(items.find(candidate => candidate.contains(root.ownerDocument.activeElement)), item); if (closing) expanded.delete(next); else expanded.add(next); const focusedItem = items.find(item => item.dataset.hwValue === focused); if (closing && within(focusedItem, item)) focused = next; render(); if (restoreFocus) item.focus(); emit<'TreeView'>(root, { expanded: [...expanded] }); options.onExpandedChange?.([...expanded]); };
  const typeahead = createTypeahead(); scope.add(() => typeahead.reset());
  scope.listen(root, 'focusin', event => { const item = eventElement(event)?.closest<HTMLElement>('[role="treeitem"]'); if (item && items.includes(item)) { focused = item.dataset.hwValue!; render(); } });
  scope.listen(root, 'focusout', event => { const item = eventElement(event); if (item && items.includes(item as HTMLElement) && isDisabled(item)) render(); });
  scope.listen(root, 'click', event => {
    const target = eventElement(event); const item = target?.closest<HTMLElement>('[role="treeitem"]'); if (!item || !items.includes(item) || blocked(root) || isDisabled(item)) return;
    if (target?.closest('[data-hw-tree-toggle]')) { event.preventDefault(); toggle(item.dataset.hwValue!); focus(item.dataset.hwValue!); }
    else { select(item.dataset.hwValue!); focus(item.dataset.hwValue!); }
  });
  scope.listen(root, 'keydown', event => {
    const key = event as KeyboardEvent; const item = eventElement(event)?.closest<HTMLElement>('[role="treeitem"]');
    if (!item || !items.includes(item) || blocked(root) || key.altKey || key.ctrlKey || key.metaKey || key.isComposing) return;
    const current = visible(); const index = current.indexOf(item); const rtl = getDirection(root) === 'rtl'; const id = item.dataset.hwValue!;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key.key)) { key.preventDefault(); const next = getNextEnabledIndex(index, key.key, current.map(() => ({})), 'ltr', 'vertical', false); if (current[next]) focus(current[next]!.dataset.hwValue!); }
    else if (key.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { key.preventDefault(); if (branches.has(item)) { if (!expanded.has(id)) toggle(id); else focus(current.find(candidate => parent(candidate) === item)!.dataset.hwValue!); } }
    else if (key.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { key.preventDefault(); if (branches.has(item) && expanded.has(id) && !isDisabled(item)) toggle(id); else { const ancestor = parent(item); if (ancestor) focus(ancestor.dataset.hwValue!); } }
    else if (key.key === 'Enter' || key.key === ' ') { key.preventDefault(); select(id); }
    else if (isTypeaheadKey(key)) { const next = typeahead.next(key.key, current.map(labelOf), index); if (next >= 0) { key.preventDefault(); focus(current[next]!.dataset.hwValue!); } }
  });
  watchDisabled(scope, root, render); render(); return { get value() { return value; }, get expanded() { return [...expanded]; }, select, toggle, focus, destroy: () => scope.destroy() };
}
