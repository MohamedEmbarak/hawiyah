import type { SummaryListAction, SummaryListActionEvent, SummaryListItem } from '@hawiyah/core';
import { checkDistinctName, checkLabelInName, createCleanup, prepareSummaryListFocus, warnInDevelopment } from '@hawiyah/core/internal';
import { emit, eventElement, named, remember, templated, writeText } from './dom.js';
import { bindSettings } from './provider.js';

export interface SummaryListOptions {
  /** The full accessible name of a link or button in .hw-summary-actions; it contains the visible label and names the row. Else the template
   * data-hw-action-label with {label}, {term} and {value}. Used where the markup has no aria-label, aria-labelledby or
   * .hw-sr-only text; required there. */
  getActionLabel?: string | ((action: SummaryListAction, item: SummaryListItem) => string);
  /** Called when a reader activates an authored button[data-hw-action] in a row with data-hw-item (also as hw:change detail {action}). When the page removes the
   * row in response, focus moves to the same action of the next row, else of the previous one, else to the list. */
  onAction?: (event: SummaryListActionEvent) => void;
}
export interface SummaryListController {
  /** Names the actions of rows that were added or changed after creation. Call it also after a row was removed later than
   * in onAction, so that focus moves on. */
  refresh(): void;
  destroy(): void;
}

const words = (element: Element | null | undefined) => (element?.textContent ?? '').replace(/\s+/gu, ' ').trim();

/** Binds the actions of an authored dl.hw-summary-list. A list without buttons, whose links are named in the markup, needs no controller. */
export function createSummaryList(root: HTMLElement, options: SummaryListOptions = {}): SummaryListController {
  const scope = createCleanup();
  bindSettings(scope, root, 'SummaryList', () => refresh());
  const own = (element: Element) => element.closest('.hw-summary-list, [data-hw="summary-list"]') === root;
  const nameOf = templated(root, 'getActionLabel', options.getActionLabel, (action, item) => ({ label: action.label, term: item.term, value: item.value ?? '' }));
  const written = new Set<Element>();
  let restoreFocus = () => {};
  remember(scope, root, ['tabindex']);
  // The list takes the focus when the last of its buttons goes. A list of links has none that goes.
  const takeFocus = () => { if (!root.hasAttribute('tabindex') && (options.onAction || [...root.querySelectorAll('button[data-hw-action]')].some(own))) root.setAttribute('tabindex', '-1'); };
  const refresh = () => {
    if (scope.destroyed) return;
    takeFocus();
    const names = new Map<string, unknown>();
    for (const control of root.querySelectorAll<HTMLElement>('.hw-summary-actions :is(a, button)')) {
      if (!own(control)) continue;
      const label = words(control), row = control.closest<HTMLElement>('.hw-summary-row');
      if (!written.has(control)) {
        // A name of the markup: an aria-label, or hidden text after the visible label. An aria-labelledby is not read.
        const given = control.getAttribute('aria-label'), authored = given || (!named(control) && control.querySelector('.hw-sr-only') ? label : '');
        if (authored) { checkLabelInName('SummaryList', 'aria-label', label, authored); checkDistinctName('SummaryList', given ? 'aria-label' : '.hw-sr-only', names, row, authored); }
        if (authored || named(control)) continue;
        remember(scope, control, ['aria-label']); written.add(control);
      }
      const value = row?.querySelector<HTMLElement>('.hw-summary-value');
      const action: SummaryListAction = { value: control.dataset.hwAction ?? '', label, href: control.getAttribute('href') ?? undefined };
      const name = nameOf(action, { id: row?.dataset.hwItem ?? '', term: words(row?.querySelector('.hw-summary-term')), value: value?.dataset.missing === 'true' ? undefined : words(value) });
      if (writeText(control, 'aria-label', 'SummaryList', 'getActionLabel', name, 'an item has actions')) { checkLabelInName('SummaryList', 'getActionLabel', label, name!); checkDistinctName('SummaryList', 'getActionLabel', names, row, name!); }
    }
    restoreFocus();
  };
  refresh();
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLButtonElement>('button[data-hw-action]');
    if (!button || !own(button) || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
    const item = button.closest<HTMLElement>('.hw-summary-row')?.dataset.hwItem;
    if (!item) { warnInDevelopment('SummaryList\u0000data-hw-item', 'Hawiyah: SummaryList found button[data-hw-action] in a row without data-hw-item, so the action is not reported.'); return; }
    const detail: SummaryListActionEvent = { item, action: button.dataset.hwAction! };
    takeFocus(); restoreFocus = prepareSummaryListFocus(button);
    emit<'SummaryList'>(root, { action: detail }); options.onAction?.(detail); restoreFocus();
  });
  return { refresh, destroy: () => scope.destroy() };
}
