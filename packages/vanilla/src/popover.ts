import { afterMotion, createCleanup, focusClickedTrigger, keepPanelInView, isDisabled, restoreFocus } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, focusOn, remember, required } from './dom.js';
import type { FocusableController } from './value-controller.js';

export interface PopoverOptions {
  onOpenChange?: (open: boolean) => void; focusOnOpen?: boolean;
  /** The movement of opening or closing has ended, with the state that was reached. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** The edge of the trigger that the panel lines up with (data-align on the root); 'start' without it. */
  align?: 'start' | 'end';
}
export interface PopoverController extends FocusableController { readonly open: boolean; show(): void; /** Focus that is inside the panel returns to the trigger; `restore` true or false decides it instead. */ close(restore?: boolean): void; destroy(): void }
export function createPopover(root: HTMLElement, options: PopoverOptions = {}): PopoverController {
  return createDisclosure(root, options, open => { emit<'Popover'>(root, { openChangeComplete: open }); options.onOpenChangeComplete?.(open); });
}
/** What a popover and a menu share. Internal: only a popover says when its movement has ended, so a menu gives no `completed`. */
export function createDisclosure(root: HTMLElement, options: Omit<PopoverOptions, 'onOpenChangeComplete'>, completed?: (open: boolean) => void): PopoverController {
  const trigger = required<HTMLElement>(root, '[data-hw-trigger]');
  const panel = required<HTMLElement>(root, '[data-hw-panel]');
  const scope = createCleanup();
  remember(scope, trigger, ['aria-expanded', 'aria-controls']); remember(scope, panel, ['hidden', 'role', 'tabindex']); remember(scope, root, ['data-align']);
  if (options.align) root.dataset.align = options.align;
  trigger.setAttribute('aria-controls', ensureId(scope, panel, 'popover'));
  if (!panel.hasAttribute('role')) panel.setAttribute('role', 'region');
  let open = !panel.hidden; let release: (() => void) | undefined; scope.add(() => release?.());
  const render = () => { panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open)); release?.(); release = open ? keepPanelInView(panel) : undefined; };
  let endMotion: (() => void) | undefined; scope.add(() => endMotion?.());
  const settle = () => { if (!completed) return; endMotion?.(); endMotion = afterMotion(panel, () => completed(open)); };
  const close = (restore = panel.contains(root.ownerDocument.activeElement)) => { if (scope.destroyed || !open) return; open = false; render(); if (restore) restoreFocus(trigger); settle(); emit<'Popover'>(root, { open }); options.onOpenChange?.(open); };
  const show = () => {
    if (scope.destroyed || open || isDisabled(trigger)) return; open = true; render();
    if (options.focusOnOpen) { const focus = panel.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled), a[href], select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'); if (focus) focus.focus(); else { panel.tabIndex = -1; panel.focus(); } }
    settle(); emit<'Popover'>(root, { open }); options.onOpenChange?.(open);
  };
  scope.listen(trigger, 'click', event => { if (isDisabled(trigger)) return; event.preventDefault(); focusClickedTrigger(trigger); if (open) close(); else show(); });
  scope.listen(root, 'click', event => { if (eventElement(event)?.closest('[data-hw-close]')) { event.preventDefault(); close(true); } });
  // An Escape that a control inside the panel has used for itself (default-prevented) is not the popover's.
  scope.listen(root, 'keydown', event => { if ((event as KeyboardEvent).key === 'Escape' && open && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); close(true); } });
  scope.listen(root.ownerDocument, 'pointerdown', event => { if (!root.contains(event.target as Node | null)) close(false); });
  scope.listen(root, 'focusout', event => { const next = (event as FocusEvent).relatedTarget as Node | null; if (next && !root.contains(next)) close(false); });
  render(); if (open) settle();
  return { get open() { return open; }, show, close, focus: focusOn(scope, () => trigger), destroy() { if (scope.destroyed) return; if (open && panel.contains(root.ownerDocument.activeElement)) restoreFocus(trigger); scope.destroy(); } };
}
