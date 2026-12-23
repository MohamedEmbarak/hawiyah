import type { ConsentChoice } from '@hawiyah/core';
import { createCleanup, isDisabled } from '@hawiyah/core/internal';
import { emit, eventElement, remember, ownItems, buttonType, blocked } from './dom.js';
export type { ConsentChoice } from '@hawiyah/core';

export interface CookieConsentOptions {
  /** Initial visibility; true when omitted. Nothing is stored: the application passes false while it holds a choice. */
  open?: boolean; onOpenChange?: (open: boolean) => void;
  onConsent?: (choice: ConsentChoice) => void;
}
export interface CookieConsentController { readonly open: boolean; setOpen(open: boolean): void; choose(choice: ConsentChoice): void; destroy(): void }
export function createCookieConsent(root: HTMLElement, options: CookieConsentOptions = {}): CookieConsentController {
  const scope = createCleanup(); remember(scope, root, ['hidden']);
  const buttons = ownItems<HTMLElement>(root, '[data-hw-consent]'); buttons.forEach(button => buttonType(scope, button));
  let open = options.open ?? true;
  const setOpen = (next: boolean) => {
    if (scope.destroyed || open === next) return;
    open = next; root.hidden = !open; emit<'CookieConsent'>(root, { open }); options.onOpenChange?.(open);
  };
  const choose = (choice: ConsentChoice) => {
    if (scope.destroyed || blocked(root) || (choice !== 'accepted' && choice !== 'rejected')) return;
    emit<'CookieConsent'>(root, { consent: choice }); options.onConsent?.(choice); setOpen(false);
  };
  scope.listen(root, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-consent]'); if (!button || !buttons.includes(button) || isDisabled(button)) return; const choice = button.dataset.hwConsent; if (choice === 'accepted' || choice === 'rejected') { event.preventDefault(); choose(choice); } });
  root.hidden = !open;
  return { get open() { return open; }, setOpen, choose, destroy: () => scope.destroy() };
}
