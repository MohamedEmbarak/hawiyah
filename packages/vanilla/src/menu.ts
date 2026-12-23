import { checkItemContent, createCleanup, createTypeahead, getNextEnabledIndex, isDisabled, isTypeaheadKey, restoreFocus } from '@hawiyah/core/internal';
import { emit, eventElement, remember, required } from './dom.js';
import type { PopoverOptions, PopoverController } from './popover.js';
import { createPopover } from './popover.js';

export interface MenuOptions { onAction?: (value: string) => void; onOpenChange?: (open: boolean) => void; align?: PopoverOptions['align'] }
export type MenuController = PopoverController;
export function createMenu(root: HTMLElement, options: MenuOptions = {}): MenuController {
  const trigger = required<HTMLElement>(root, '[data-hw-trigger]'); const panel = required<HTMLElement>(root, '[data-hw-panel]');
  const items = [...panel.querySelectorAll<HTMLElement>('[role="menuitem"]')]; const scope = createCleanup();
  remember(scope, trigger, ['aria-haspopup']); remember(scope, panel, ['role']); trigger.setAttribute('aria-haspopup', 'menu'); panel.setAttribute('role', 'menu');
  items.forEach(item => { remember(scope, item, ['tabindex']); item.tabIndex = -1; }); checkItemContent('Menu', items);
  const typeahead = createTypeahead(); scope.add(() => typeahead.reset());
  const disclosure = createPopover(root, { align: options.align, onOpenChange: open => { if (!open) typeahead.reset(); options.onOpenChange?.(open); } });
  const focus = (index: number) => { if (index < 0) return; items.forEach((item, position) => { item.tabIndex = position === index ? 0 : -1; }); items[index]!.focus(); };
  const navigate = (current: number, key: string) => focus(getNextEnabledIndex(current, key, items.map(item => ({ disabled: isDisabled(item) })), 'ltr', 'vertical'));
  scope.listen(trigger, 'keydown', event => { const key = event as KeyboardEvent; if (isDisabled(trigger) || key.altKey || key.ctrlKey || key.metaKey) return; if (['ArrowDown', 'ArrowUp'].includes(key.key)) { event.preventDefault(); disclosure.show(); navigate(-1, key.key); } });
  scope.listen(trigger, 'click', () => { if (disclosure.open) navigate(-1, 'ArrowDown'); });
  scope.listen(panel, 'keydown', event => {
    const key = event as KeyboardEvent; if (key.altKey || key.ctrlKey || key.metaKey || key.isComposing) return;
    const current = items.indexOf(eventElement(event)?.closest<HTMLElement>('[role="menuitem"]') as HTMLElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key.key)) { event.preventDefault(); navigate(current, key.key); }
    else if ((key.key === 'Enter' || key.key === ' ') && current >= 0 && !isDisabled(items[current]!)) { event.preventDefault(); items[current]!.click(); }
    else if (key.key === 'Tab') disclosure.close(false);
    else if (isTypeaheadKey(key)) { const next = typeahead.next(key.key, items.map(item => item.textContent ?? ''), current, index => isDisabled(items[index]!)); if (next >= 0) { event.preventDefault(); focus(next); } }
  });
  // The trigger takes focus before the action, so a dialog the action opens returns focus to it; an action that moves focus elsewhere wins.
  scope.listen(panel, 'click', event => { const item = eventElement(event)?.closest<HTMLElement>('[role="menuitem"]'); if (!item || !items.includes(item)) return; if (isDisabled(item)) { event.preventDefault(); return; } const value = item.dataset.hwValue ?? item.textContent?.trim() ?? ''; restoreFocus(trigger); emit<'Menu'>(root, { action: value }); options.onAction?.(value); disclosure.close(true); });
  return { get open() { return disclosure.open; }, show() { disclosure.show(); navigate(-1, 'ArrowDown'); }, close: disclosure.close, focus: disclosure.focus, destroy() { disclosure.destroy(); scope.destroy(); } };
}
