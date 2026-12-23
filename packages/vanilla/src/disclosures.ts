import { createCleanup, createTypeahead, focusClickedTrigger, keepPanelInView, requireText, getNextEnabledIndex, isDisabled, isTypeaheadKey, restoreFocus, prepareToastDismissFocus } from '@hawiyah/core/internal';
import { createDialog, type DialogController, type DialogOptions } from './dialog.js';
import { emit, ensureId, eventElement, named, remember, required, templated, text, writeText } from './dom.js';

export interface PopoverOptions {
  onOpenChange?: (open: boolean) => void; focusOnOpen?: boolean;
  /** The edge of the trigger that the panel lines up with (data-align on the root); 'start' without it. */
  align?: 'start' | 'end';
}
export interface PopoverController { readonly open: boolean; show(): void; /** Focus that is inside the panel returns to the trigger; `restore` true or false decides it instead. */ close(restore?: boolean): void; destroy(): void }
export function createPopover(root: HTMLElement, options: PopoverOptions = {}): PopoverController {
  const trigger = required<HTMLElement>(root, '[data-hw-trigger]');
  const panel = required<HTMLElement>(root, '[data-hw-panel]');
  const scope = createCleanup();
  remember(scope, trigger, ['aria-expanded', 'aria-controls']); remember(scope, panel, ['hidden', 'role', 'tabindex']); remember(scope, root, ['data-align']);
  if (options.align) root.dataset.align = options.align;
  trigger.setAttribute('aria-controls', ensureId(scope, panel, 'popover'));
  if (!panel.hasAttribute('role')) panel.setAttribute('role', 'region');
  let open = !panel.hidden; let release: (() => void) | undefined; scope.add(() => release?.());
  const render = () => { panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open)); release?.(); release = open ? keepPanelInView(panel) : undefined; };
  const close = (restore = panel.contains(root.ownerDocument.activeElement)) => { if (scope.destroyed || !open) return; open = false; render(); if (restore) restoreFocus(trigger); emit(root, { open }); options.onOpenChange?.(open); };
  const show = () => {
    if (scope.destroyed || open || isDisabled(trigger)) return; open = true; render();
    if (options.focusOnOpen) { const focus = panel.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled), a[href], select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'); if (focus) focus.focus(); else { panel.tabIndex = -1; panel.focus(); } }
    emit(root, { open }); options.onOpenChange?.(open);
  };
  scope.listen(trigger, 'click', event => { if (isDisabled(trigger)) return; event.preventDefault(); focusClickedTrigger(trigger); if (open) close(); else show(); });
  scope.listen(root, 'click', event => { if (eventElement(event)?.closest('[data-hw-close]')) { event.preventDefault(); close(true); } });
  // An Escape that a control inside the panel has used for itself (default-prevented) is not the popover's.
  scope.listen(root, 'keydown', event => { if ((event as KeyboardEvent).key === 'Escape' && open && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); close(true); } });
  scope.listen(root.ownerDocument, 'pointerdown', event => { if (!root.contains(event.target as Node | null)) close(false); });
  scope.listen(root, 'focusout', event => { const next = (event as FocusEvent).relatedTarget as Node | null; if (next && !root.contains(next)) close(false); });
  render();
  return { get open() { return open; }, show, close, destroy() { if (scope.destroyed) return; if (open && panel.contains(root.ownerDocument.activeElement)) restoreFocus(trigger); scope.destroy(); } };
}

export interface MenuOptions { onAction?: (value: string) => void; onOpenChange?: (open: boolean) => void; align?: PopoverOptions['align'] }
export type MenuController = PopoverController;
export function createMenu(root: HTMLElement, options: MenuOptions = {}): MenuController {
  const trigger = required<HTMLElement>(root, '[data-hw-trigger]'); const panel = required<HTMLElement>(root, '[data-hw-panel]');
  const items = [...panel.querySelectorAll<HTMLElement>('[role="menuitem"]')]; const scope = createCleanup();
  remember(scope, trigger, ['aria-haspopup']); remember(scope, panel, ['role']); trigger.setAttribute('aria-haspopup', 'menu'); panel.setAttribute('role', 'menu');
  items.forEach(item => { remember(scope, item, ['tabindex']); item.tabIndex = -1; });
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
  scope.listen(panel, 'click', event => { const item = eventElement(event)?.closest<HTMLElement>('[role="menuitem"]'); if (!item || !items.includes(item)) return; if (isDisabled(item)) { event.preventDefault(); return; } const value = item.dataset.hwValue ?? item.textContent?.trim() ?? ''; restoreFocus(trigger); emit(root, { action: value }); options.onAction?.(value); disclosure.close(true); });
  return { get open() { return disclosure.open; }, show() { disclosure.show(); navigate(-1, 'ArrowDown'); }, close: disclosure.close, destroy() { disclosure.destroy(); scope.destroy(); } };
}

export type DrawerOptions = DialogOptions;
export type DrawerController = DialogController;
export function createDrawer(dialog: HTMLDialogElement, options: DrawerOptions = {}): DrawerController { return createDialog(dialog, options); }

/** Title of a toast for the `{title}` placeholder of data-hw-dismiss-label. */
function toastTitle(toast: HTMLElement): string {
  const heading = toast.querySelector('[data-hw-toast-title], strong, h2, h3, h4');
  return (heading ?? toast.querySelector('.hw-toast-content, p'))?.textContent?.trim() ?? '';
}
export interface ToastRegionOptions {
  variant?: 'default' | 'inline' | 'banner';
  position?: 'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
  /** Accessible name of the region (data-hw-label), unless the markup names it. Required. */
  label?: string;
  /** Accessible name of a toast's dismiss button that has no authored name (data-hw-dismiss-label="… {title}"). Required when a message can be dismissed. */
  getDismissLabel?: (toast: HTMLElement) => string;
  onDismiss?: (id: string) => void;
}
export interface ToastRegionController { dismiss(target: string | HTMLElement): void; destroy(): void }
export function createToastRegion(root: HTMLElement, options: ToastRegionOptions = {}): ToastRegionController {
  const scope = createCleanup();
  remember(scope, root, ['role', 'aria-live', 'aria-label', 'tabindex', 'data-variant', 'data-position']);
  const originalRole = root.getAttribute('role');
  const originalLive = root.getAttribute('aria-live');
  const own = (element: HTMLElement) => {
    const owner = element.closest('.hw-toast-region, [data-hw="toast-region"]');
    return root.contains(element) && (!owner || owner === root || !root.contains(owner));
  };
  if (options.variant) root.dataset.variant = options.variant;
  if (options.position) root.dataset.position = options.position;
  if (options.label !== undefined || !named(root)) writeText(root, 'aria-label', 'ToastRegion', 'label', text(root, 'label', options.label));
  const dismissLabel = templated(root, 'getDismissLabel', options.getDismissLabel, (toast: HTMLElement) => ({ title: toastTitle(toast) }));
  if (!root.hasAttribute('tabindex')) root.tabIndex = -1;

  const grouped = root.querySelectorAll<HTMLElement>(':scope > :is([data-hw-live="polite"], [data-hw-live="assertive"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]):not([data-hw-toast], .hw-toast)');
  for (const bucket of grouped) {
    const urgency = bucket.dataset.hwLive ?? bucket.getAttribute('aria-live');
    const urgent = urgency ? urgency === 'assertive' : bucket.getAttribute('role') === 'alert';
    remember(scope, bucket, ['role', 'aria-live', 'aria-relevant']);
    bucket.setAttribute('role', urgent ? 'alert' : 'status');
    bucket.setAttribute('aria-live', urgent ? 'assertive' : 'polite');
    if (!bucket.hasAttribute('aria-relevant')) bucket.setAttribute('aria-relevant', 'additions text');
  }
  if (grouped.length) {
    if (!originalRole || originalRole === 'alert' || originalRole === 'status') root.setAttribute('role', 'region');
    if (originalLive !== 'off') root.removeAttribute('aria-live');
  } else {
    if (!originalRole) root.setAttribute('role', 'status');
    if (!originalLive) root.setAttribute('aria-live', originalRole === 'alert' ? 'assertive' : 'polite');
  }

  const protectedControls = new Map<HTMLElement, string | null>();
  const generatedLabels = new Map<HTMLElement, string>();
  const dismissedNotices = new Set<HTMLElement>();
  const restoreControl = (button: HTMLElement) => {
    const hidden = protectedControls.get(button);
    if (hidden === null) button.removeAttribute('hidden');
    else if (hidden !== undefined) button.setAttribute('hidden', hidden);
    protectedControls.delete(button);
  };
  const restoreLabel = (button: HTMLElement) => {
    if (button.getAttribute('aria-label') === generatedLabels.get(button)) button.removeAttribute('aria-label');
    generatedLabels.delete(button);
  };
  const sync = () => {
    for (const button of protectedControls.keys()) if (!own(button)) restoreControl(button);
    for (const button of generatedLabels.keys()) if (!own(button)) restoreLabel(button);
    for (const notice of dismissedNotices) if (!own(notice)) { notice.hidden = false; dismissedNotices.delete(notice); }
    for (const button of root.querySelectorAll<HTMLElement>('[data-hw-dismiss]')) {
      const toast = button.closest<HTMLElement>('[data-hw-toast]');
      if (!toast || !own(toast) || !own(button)) continue;
      if (toast.dataset.hwDismissible === 'false') {
        if (!protectedControls.has(button)) protectedControls.set(button, button.getAttribute('hidden'));
        button.hidden = true;
      } else if (protectedControls.has(button)) restoreControl(button);
      const generated = generatedLabels.get(button);
      const current = button.getAttribute('aria-label');
      if (current?.trim() && current !== generated) { generatedLabels.delete(button); continue; }
      if (button.hasAttribute('aria-labelledby') || (!options.getDismissLabel && button.textContent?.replace(/[×x\s]/gi, ''))) {
        if (generated !== undefined) restoreLabel(button);
        continue;
      }
      const label = dismissLabel(toast);
      if (!requireText('ToastRegion', 'getDismissLabel', label, 'a message can be dismissed')) { if (generated !== undefined) restoreLabel(button); continue; }
      button.setAttribute('aria-label', label!);
      generatedLabels.set(button, label!);
    }
  };
  sync();
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(sync);
    observer.observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-hw-dismissible']});
    scope.add(() => observer.disconnect());
  }
  scope.add(() => {
    for (const button of protectedControls.keys()) restoreControl(button);
    for (const button of generatedLabels.keys()) restoreLabel(button);
    for (const notice of dismissedNotices) notice.hidden = false;
    dismissedNotices.clear();
  });
  const dismiss = (target: string | HTMLElement) => {
    if (scope.destroyed) return;
    const toast = typeof target === 'string' ? [...root.querySelectorAll<HTMLElement>('[data-hw-toast]')].find(node => own(node) && (node.id === target || node.dataset.hwToast === target)) : target;
    if (!toast || !own(toast) || !toast.hasAttribute('data-hw-toast') || toast.hidden || toast.dataset.hwDismissible === 'false') return;
    dismissedNotices.add(toast);
    const recover = prepareToastDismissFocus(root, toast);
    toast.hidden = true;
    const id = toast.id || toast.dataset.hwToast || '';
    try { emit(root, {dismiss: id}); options.onDismiss?.(id); } finally { recover(); }
  };
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('[data-hw-dismiss]');
    if (!button || !own(button) || isDisabled(button)) return;
    const toast = button.closest<HTMLElement>('[data-hw-toast]');
    if (toast && own(toast)) { event.preventDefault(); dismiss(toast); }
  });
  return {dismiss, destroy: () => scope.destroy()};
}
