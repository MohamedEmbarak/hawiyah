import type { FocusTarget } from '@hawiyah/core';
import { createCleanup, focusAfterRemoval, hasText } from '@hawiyah/core/internal';
import { buttonType, emit, eventElement, named, ownItems, remember, required, text, writeText } from './dom.js';
import { bindSettings } from './provider.js';

export interface AlertOptions {
  /** The [data-hw-dismiss] button was pressed. The message does not remove itself: the application does it. */
  onDismiss?: () => void;
  /** Accessible name of a close button that has neither text nor a name in the markup (data-hw-close-label). Required then. */
  closeLabel?: string;
  /** What takes the focus when the message has gone after a press on its close button or on an action: the option, else
   * data-hw-final-focus, a selector for the document. A function is asked at that moment. Without it the application places the focus. */
  finalFocus?: FocusTarget;
}
export interface AlertController { destroy(): void }

/** Connects the authored close button `[data-hw-dismiss]` of a `.hw-alert`. Only a message that says where the focus goes may
 * be without one: an action takes it away then. */
export function createAlert(root: HTMLElement, options: AlertOptions = {}): AlertController {
  const scope = createCleanup(), write = bindSettings(scope, root, 'Alert');
  const target = (): FocusTarget | undefined => {
    const selector = root.dataset.hwFinalFocus;
    return options.finalFocus ?? (selector ? () => root.ownerDocument.querySelector<HTMLElement>(selector) : undefined);
  };
  if (!target()) required(root, '[data-hw-dismiss]');
  const buttons = ownItems<HTMLElement>(root, '[data-hw-dismiss]');
  for (const button of buttons) {
    buttonType(scope, button);
    if (named(button) || hasText(button.textContent)) continue;
    remember(scope, button, ['aria-label']);
    write(() => { writeText(button, 'aria-label', 'Alert', 'closeLabel', text(root, 'closeLabel', options.closeLabel), 'the close button has no name in the markup'); });
  }
  // In the capture phase, before a listener of the application takes the message away.
  scope.listen(root, 'click', event => focusAfterRemoval(root, event, target()), true);
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('[data-hw-dismiss]');
    if (!button || !buttons.includes(button)) return;
    emit<'Alert'>(root, { dismiss: true }); options.onDismiss?.();
  });
  return { destroy: () => scope.destroy() };
}
