import type { ConsentChoice } from '@hawiyah/core';
import { createCleanup, isDisabled } from '@hawiyah/core/internal';
import { createConsentFlow } from './consent-flow.js';
import type { ConsentFlowController, ConsentFlowOptions } from './consent-flow.js';
import { emit, eventElement, ownItems, buttonType, blocked } from './dom.js';
export type { ConsentChoice } from '@hawiyah/core';
export type { ConsentStatus } from './consent-flow.js';

export interface CookieConsentOptions extends ConsentFlowOptions {
  onConsent?: (choice: ConsentChoice) => void;
}
export interface CookieConsentController extends ConsentFlowController { choose(choice: ConsentChoice): void }
/** Enhances an authored region with [data-hw-consent="accepted"] and [data-hw-consent="rejected"]. A choice is reported and
 * nothing is stored; then the region closes, or it shows its .hw-cookie-consent-message until the reader hides it or takes the
 * choice back. */
export function createCookieConsent(root: HTMLElement, options: CookieConsentOptions = {}): CookieConsentController {
  const scope = createCleanup();
  const buttons = ownItems<HTMLElement>(root, '[data-hw-consent]'); buttons.forEach(button => buttonType(scope, button));
  ownItems<HTMLElement>(root, '[data-hw-consent-hide], [data-hw-consent-undo]').forEach(button => buttonType(scope, button));
  const flow = createConsentFlow(scope, root, 'CookieConsent', options, { choices: buttons, report: detail => emit<'CookieConsent'>(root, detail) });
  const choose = (choice: ConsentChoice, button = buttons.find(item => item.dataset.hwConsent === choice)) => {
    if (scope.destroyed || blocked(root) || (choice !== 'accepted' && choice !== 'rejected')) return;
    flow.choose(button, () => { emit<'CookieConsent'>(root, { consent: choice }); options.onConsent?.(choice); });
  };
  scope.listen(root, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-consent]'); if (!button || !buttons.includes(button) || isDisabled(button)) return; const choice = button.dataset.hwConsent; if (choice === 'accepted' || choice === 'rejected') { event.preventDefault(); choose(choice, button); } });
  return { get open() { return flow.open; }, setOpen: flow.setOpen, get status() { return flow.status; }, setStatus: flow.setStatus, choose: choice => choose(choice), destroy: () => scope.destroy() };
}
