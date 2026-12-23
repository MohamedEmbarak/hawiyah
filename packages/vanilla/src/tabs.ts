import { getDirection } from '@hawiyah/core';
import { createCleanup, getNextEnabledIndex, isDisabled, observeTabOverflow, revealInline } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, focusOn, remember, required, text, writeOptional, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import type { FocusableController } from './value-controller.js';

export interface TabsOptions {
  value?: string;
  activationMode?: 'automatic' | 'manual';
  overflow?: 'menu' | 'scroll';
  /** Accessible name of the overflow disclosure (data-hw-overflow-label). Required when overflow is 'menu', the default. */
  overflowLabel?: string;
  onValueChange?: (value: string) => void;
}

export interface TabsController extends FocusableController {
  readonly value: string;
  select(value: string): void;
  destroy(): void;
}

export function createTabs(root: HTMLElement, options: TabsOptions = {}): TabsController {
  const list = required<HTMLElement>(root, '[role="tablist"]');
  const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')]
    .filter(tab => tab.closest('[role="tablist"]') === list);
  if (!tabs.length) throw new Error('Hawiyah: tabs requires at least one tab.');
  const panels = tabs.map(tab => {
    const id = tab.getAttribute('aria-controls');
    // Looked up inside the root, so a root built before it is inserted into the document works too.
    const panel = id ? [...root.querySelectorAll<HTMLElement>('[id]')].find(node => node.id === id) : undefined;
    if (!panel) throw new Error('Hawiyah: each tab requires aria-controls pointing to a panel inside its root.');
    return panel;
  });
  const scope = createCleanup();
  const values = tabs.map((tab, index) => tab.dataset.hwValue ?? ensureId(scope, tab, `tab-${index}`));
  if (new Set(values).size !== values.length) { scope.destroy(); throw new Error('Hawiyah: tab values must be unique.'); }
  const manual = (options.activationMode ?? root.dataset.hwActivation) === 'manual';
  const overflowMode = () => (options.overflow ?? root.dataset.hwOverflow) === 'scroll' ? 'scroll' : 'menu';
  const orientation = () => list.getAttribute('aria-orientation') === 'vertical' ? 'vertical' : 'horizontal';
  const overflowEnabled = () => overflowMode() === 'menu' && orientation() === 'horizontal';
  const bar = root.ownerDocument.createElement('div'); bar.className = 'hw-tab-bar';
  const details = root.ownerDocument.createElement('details'); details.className = 'hw-tabs-overflow'; details.hidden = true;
  const summary = root.ownerDocument.createElement('summary'); summary.className = 'hw-tab-overflow-trigger'; summary.textContent = '…';
  const menu = root.ownerDocument.createElement('div'); menu.className = 'hw-tab-overflow-menu';
  details.append(summary, menu);
  list.before(bar); bar.append(list, details);
  scope.add(() => { bar.replaceWith(list); });
  remember(scope, root, ['data-orientation']);
  remember(scope, list, ['data-hw-overflow']);
  tabs.forEach((tab, index) => {
    remember(scope, tab, ['aria-selected', 'tabindex', 'data-hw-overflow-hidden', 'aria-hidden', 'disabled', 'aria-disabled']);
    // An unavailable tab can be reached and says that it is unavailable. A disabled button could not have the focus.
    if (tab.hasAttribute('disabled')) { tab.removeAttribute('disabled'); tab.setAttribute('aria-disabled', 'true'); }
    const panel = panels[index]!;
    remember(scope, panel, ['hidden', 'role', 'aria-labelledby', 'tabindex']);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', ensureId(scope, tab, 'tab'));
    if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
  });
  const overflowButtons = tabs.map((_, index) => {
    const button = root.ownerDocument.createElement('button');
    button.type = 'button'; button.className = 'hw-tab-overflow-item'; button.dataset.hwOverflowIndex = String(index);
    return button;
  });
  const shown = new WeakMap<HTMLElement, string>();
  /** The entry shows what the tab shows. Of a tab that aria-label names, it shows the icon and that name. */
  const fillEntry = (button: HTMLButtonElement, tab: HTMLElement) => {
    const name = tab.getAttribute('aria-label'), content = `${name ?? ''}\n${tab.innerHTML}`;
    if (shown.get(button) === content) return;
    shown.set(button, content);
    const parts = [...(name ? tab.querySelectorAll('.hw-icon') : tab.childNodes)].map(node => node.cloneNode(true));
    button.replaceChildren(...parts, ...(name ? [name] : []));
    for (const node of button.querySelectorAll('[id]')) node.removeAttribute('id');
  };
  let hidden = new Set<number>();
  /** The tab that has the focus. */
  let focused = -1;
  let selected = options.value === undefined
    ? tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true' && !isDisabled(tab))
    : values.findIndex((value, index) => value === options.value && !isDisabled(tabs[index]!));
  if (selected < 0) selected = tabs.findIndex(tab => !isDisabled(tab));
  const blocked = () => isDisabled(root) || tabs.every(isDisabled);
  const firstVisible = () => tabs.findIndex((tab, index) => !hidden.has(index) && !isDisabled(tab));
  /** Whether a tab cannot have the focus: it stands in the menu, or a fieldset that is off holds it. */
  const unreachable = (index: number) => hidden.has(index) || tabs[index]!.matches(':disabled');
  /** Tab enters the list at the selected tab. While the focus is in the list, its place is the tab that has it, also an unavailable one. */
  const placeEntry = () => {
    const entry = focused >= 0 && !unreachable(focused) ? focused : selected >= 0 && !hidden.has(selected) ? selected : firstVisible();
    tabs.forEach((tab, index) => { tab.tabIndex = index === entry ? 0 : -1; });
  };
  /** Brings a tab into view where the row scrolls. While tabs stand in the menu, all others are in view. */
  const reveal = (index: number, smooth: boolean) => { if (tabs[index] && !hidden.size && orientation() === 'horizontal') revealInline(list, tabs[index], { smooth }); };
  const nameOverflow = () => {
    const overflowLabel = text(root, 'overflowLabel', options.overflowLabel);
    if (overflowMode() === 'menu') writeText(summary, 'aria-label', 'Tabs', 'overflowLabel', overflowLabel, "overflow is 'menu'"); else writeOptional(summary, 'aria-label', overflowLabel);
  };
  bindSettings(scope, root, 'Tabs', nameOverflow);
  const render = () => {
    nameOverflow();
    if (selected < 0 || isDisabled(tabs[selected]!)) selected = tabs.findIndex(tab => !isDisabled(tab));
    bar.dataset.hwOverflow = overflowMode(); list.dataset.hwOverflow = overflowMode();
    bar.dataset.orientation = orientation(); if (hidden.size) bar.dataset.truncated = 'true'; else delete bar.dataset.truncated;
    if (orientation() === 'vertical') root.dataset.orientation = 'vertical'; else delete root.dataset.orientation;
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === selected));
      if (hidden.has(index)) { tab.dataset.hwOverflowHidden = 'true'; tab.setAttribute('aria-hidden', 'true'); }
      else { tab.removeAttribute('data-hw-overflow-hidden'); tab.removeAttribute('aria-hidden'); }
      panels[index]!.hidden = index !== selected;
      const button = overflowButtons[index]!;
      fillEntry(button, tab);
      if (isDisabled(tab) || isDisabled(root)) button.setAttribute('aria-disabled', 'true'); else button.removeAttribute('aria-disabled');
      button.setAttribute('aria-pressed', String(index === selected));
    });
    placeEntry();
    details.hidden = hidden.size === 0;
    summary.toggleAttribute('data-active', hidden.has(selected));
    if (hidden.has(selected)) summary.setAttribute('data-active', 'true');
    if (blocked()) { details.open = false; summary.setAttribute('aria-disabled', 'true'); summary.tabIndex = -1; }
    else { summary.removeAttribute('aria-disabled'); summary.removeAttribute('tabindex'); }
  };
  const select = (value: string) => {
    if (scope.destroyed || isDisabled(root)) return;
    const index = values.indexOf(value);
    if (index < 0 || isDisabled(tabs[index]!)) return;
    const changed = selected !== index;
    selected = index; details.open = false; render();
    if (changed) { reveal(index, true); emit<'Tabs'>(root, { value }); options.onValueChange?.(value); }
  };
  scope.listen(list, 'click', event => {
    const tab = eventElement(event)?.closest<HTMLElement>('[role="tab"]');
    const index = tab ? tabs.indexOf(tab) : -1;
    if (index >= 0) { event.preventDefault(); if (!hidden.has(index)) select(values[index]!); }
  });
  scope.listen(list, 'focusin', event => {
    const tab = eventElement(event)?.closest<HTMLElement>('[role="tab"]');
    focused = tab ? tabs.indexOf(tab) : -1; placeEntry();
  });
  scope.listen(list, 'focusout', event => { if (!list.contains((event as FocusEvent).relatedTarget as Node | null)) { focused = -1; placeEntry(); } });
  scope.listen(list, 'keydown', event => {
    const keyboard = event as KeyboardEvent;
    if (keyboard.altKey || keyboard.ctrlKey || keyboard.metaKey || keyboard.isComposing || isDisabled(root)) return;
    const tab = eventElement(event)?.closest<HTMLElement>('[role="tab"]');
    const index = tab ? tabs.indexOf(tab) : -1;
    if (index < 0 || hidden.has(index)) return;
    if (manual && (keyboard.key === 'Enter' || keyboard.key === ' ')) {
      keyboard.preventDefault(); select(values[index]!); return;
    }
    const recognized = keyboard.key === 'Home' || keyboard.key === 'End' ||
      (orientation() === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']).includes(keyboard.key);
    if (!recognized) return;
    keyboard.preventDefault();
    const next = getNextEnabledIndex(index, keyboard.key, tabs.map((_, i) => ({ disabled: unreachable(i) })), getDirection(list), orientation());
    if (next < 0) return;
    if (!manual) select(values[next]!);
    tabs[next]!.focus(); reveal(next, true);
  });
  scope.listen(details, 'click', event => {
    if (blocked()) { event.preventDefault(); details.open = false; return; }
    const button = eventElement(event)?.closest<HTMLButtonElement>('[data-hw-overflow-index]');
    if (!button || !menu.contains(button)) return;
    event.preventDefault();
    const index = Number(button.dataset.hwOverflowIndex);
    if (!hidden.has(index) || isDisabled(button) || isDisabled(tabs[index]!)) return;
    select(values[index]!); summary.focus({preventScroll: true});
  });
  scope.listen(details, 'keydown', event => {
    const key = event as KeyboardEvent;
    if (blocked()) { if (key.key === 'Enter' || key.key === ' ') event.preventDefault(); details.open = false; return; }
    if (key.key === 'Escape' && details.open) { event.preventDefault(); details.open = false; summary.focus({preventScroll: true}); }
  });
  scope.listen(details, 'toggle', () => { if (blocked() || details.hidden) details.open = false; });
  scope.listen(root.ownerDocument, 'click', event => {
    if (event.target && !details.contains(event.target as Node)) details.open = false;
  });
  const observer = observeTabOverflow(bar, () => tabs, overflowEnabled, indices => {
    if (scope.destroyed) return;
    const activeElement = root.ownerDocument.activeElement;
    const focusedTab = tabs.indexOf(activeElement as HTMLElement);
    const focusedOverflow = overflowButtons.indexOf(activeElement as HTMLButtonElement);
    const focusInDisclosure = details.contains(activeElement);
    hidden = new Set(indices);
    menu.replaceChildren(...indices.map(index => overflowButtons[index]!));
    if (!hidden.size) details.open = false;
    render(); reveal(selected, false);
    if (focusedTab >= 0 && hidden.has(focusedTab) && !blocked()) summary.focus({preventScroll: true});
    else if (focusInDisclosure && focusedOverflow >= 0 && !hidden.has(focusedOverflow)) {
      details.open = false; tabs[focusedOverflow]!.focus({preventScroll: true});
    } else if (focusInDisclosure && !hidden.size) {
      const target = selected >= 0 && !isDisabled(tabs[selected]!) ? selected : firstVisible();
      tabs[target]?.focus({preventScroll: true});
    } else if (focusInDisclosure && !blocked()) {
      // Replacing the disclosure's children can blur a retained destination too.
      if (activeElement && menu.contains(activeElement)) (activeElement as HTMLElement).focus({preventScroll: true});
      else summary.focus({preventScroll: true});
    }
  });
  scope.add(observer.destroy);
  const MutationObserver = root.ownerDocument.defaultView?.MutationObserver;
  if (MutationObserver) {
    const mutations = new MutationObserver(() => { render(); observer.refresh(); });
    mutations.observe(root, {attributes: true, attributeFilter: ['aria-disabled', 'disabled', 'data-hw-overflow', 'data-hw-overflow-label']});
    mutations.observe(list, {attributes: true, attributeFilter: ['aria-orientation', 'dir']});
    for (const tab of tabs) mutations.observe(tab, {attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'aria-label', 'data-icon'], childList: true, characterData: true, subtree: true});
    for (let ancestor = root.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.localName === 'fieldset') mutations.observe(ancestor, {attributes: true, attributeFilter: ['disabled']});
    }
    scope.add(() => mutations.disconnect());
  }
  render(); reveal(selected, false);
  return {
    get value() { return values[selected] ?? ''; }, select,
    // While no tab in the row can be chosen, the button of the menu is the only stop.
    focus: focusOn(scope, () => tabs.find(tab => tab.tabIndex === 0) ?? (details.hidden || blocked() ? undefined : summary)), destroy: () => scope.destroy(),
  };
}
