import { announce } from '@hawiyah/core';
import type { ConsentStatus, FocusTarget } from '@hawiyah/core';
import { createConsentFocus, getConsentView, hasText, isDisabled, prepareAnnouncer, reserveConsentSpace } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';
import { emit, eventElement, ownText, remember, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';
export type { ConsentStatus } from '@hawiyah/core';

export interface ConsentFlowOptions {
  /** Initial visibility; true when omitted. Nothing is stored: the application passes false while it holds a choice. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How far saving the choice has come at the start. Without it the controller shows the message right after the choice, unless
   * the application calls setStatus while the choice is reported; with it, for example "idle", it waits for setStatus. */
  status?: ConsentStatus;
  /** Said to screen readers while the status is "loading" (data-hw-loading-message). Required then. */
  loadingMessage?: string;
  /** Text of the authored .hw-cookie-consent-message (data-hw-success-message), else as authored. It should say what was chosen. */
  successMessage?: string;
  /** Text of the authored .hw-error above the buttons (data-hw-error-message), else as authored. Required while the status is "error". */
  errorMessage?: string;
  /** The authored [data-hw-consent-undo] button was pressed: the application takes back what it stored, and the question shows again. */
  onUndo?: () => void;
  /** Where the focus goes when the region closes while the focus is in it. Without the option the selector in data-hw-final-focus. */
  finalFocus?: FocusTarget;
}
export interface ConsentFlowController {
  readonly open: boolean;
  setOpen(open: boolean): void;
  readonly status: ConsentStatus;
  /** Shows how far saving has come. `message` replaces the text of that status from now on. "success" closes a region without a
   * .hw-cookie-consent-message. */
  setStatus(status: ConsentStatus, message?: string): void;
  destroy(): void;
}

/** The parts that the markup may hold besides the question: the message after the choice, and the group with the buttons that
 * take it back and hide it. Everything else in the region is the question. The controller shows one of the two. */
export function createConsentFlow(scope: CleanupScope, root: HTMLElement, component: string, options: ConsentFlowOptions, { choices, stays = false, restore, saving: wait }: {
  /** The buttons of the question that report a choice. */
  choices: readonly HTMLElement[];
  stays?: boolean;
  /** Runs before the undo is reported. */
  restore?: () => void;
  /** Runs with every change of the view: whether the choice is being saved. */
  saving?: (saving: boolean) => void;
}) {
  const parts = [...root.children].filter((child): child is HTMLElement => 'hidden' in child);
  const message = parts.find(part => part.matches('.hw-cookie-consent-message')), error = parts.find(part => part.matches('.hw-error'));
  const ways = '[data-hw-consent-hide], [data-hw-consent-undo]', after = parts.filter(part => part.matches(ways) || part.querySelector(ways));
  const question = parts.filter(part => part !== message && part !== error && !after.includes(part));
  const authored = new Map(question.map(part => [part, part.hidden])), unavailable = new Map(choices.map(button => [button, button.getAttribute('aria-disabled')]));
  remember(scope, root, ['hidden']); for (const part of parts) remember(scope, part, ['hidden']);
  for (const button of choices) remember(scope, button, ['aria-busy', 'aria-disabled']);
  for (const element of [message, error]) if (element) { const nodes = [...element.childNodes]; scope.add(() => element.replaceChildren(...nodes)); }
  if (message) { remember(scope, message, ['tabindex']); if (!message.hasAttribute('tabindex')) message.tabIndex = -1; }
  if (error) { remember(scope, error, ['role']); if (!error.hasAttribute('role')) error.setAttribute('role', 'alert'); }

  const given: Partial<Record<ConsentStatus, string | undefined>> = {
    success: ownText(root, 'successMessage', options.successMessage) ?? message?.textContent?.trim(),
    error: ownText(root, 'errorMessage', options.errorMessage) ?? error?.textContent?.trim(),
  };
  // A page that a server sends after the choice shows the message at once.
  let open = options.open ?? true, status: ConsentStatus = options.status ?? (message && !message.hidden ? 'success' : 'idle');
  let pressed: HTMLElement | undefined, changes = 0;
  const view = () => getConsentView(open, status, !!message, stays), focus = createConsentFocus(root, view());
  const target = (): FocusTarget | undefined => { const selector = root.dataset.hwFinalFocus; return options.finalFocus ?? (selector ? root.ownerDocument.querySelector<HTMLElement>(selector) : options.finalFocus); };
  const write = (element: HTMLElement, name: string, value: string | undefined, when: string) => {
    const words = requireText(component, name, value, when) ? value! : '';
    // Text that stays the same is not written again: an alert would be read once more.
    if (element.textContent?.trim() !== words) element.textContent = words;
  };
  const render = () => {
    const answered = status === 'success' && !!message, saving = status === 'loading';
    if (message && answered) write(message, 'successMessage', given.success, 'the status is "success"');
    // An alert gets its text while it is still hidden, so it is read once.
    if (error) { if (status === 'error') write(error, 'errorMessage', given.error, 'the status is "error"'); error.hidden = status !== 'error'; }
    for (const part of question) part.hidden = answered || authored.get(part)!;
    for (const part of message ? [message, ...after] : after) part.hidden = !answered;
    for (const button of choices) {
      const disabled = saving ? 'true' : unavailable.get(button)!;
      if (disabled === null) button.removeAttribute('aria-disabled'); else button.setAttribute('aria-disabled', disabled);
      if (saving && button === pressed) button.setAttribute('aria-busy', 'true'); else button.removeAttribute('aria-busy');
    }
    wait?.(saving); root.hidden = view() === 'closed';
    focus.follow(view(), target());
  };
  const setOpen = (next: boolean) => {
    if (scope.destroyed || open === next) return;
    // A region that opens again asks again.
    if (next) status = 'idle';
    open = next; render(); emit<'CookieConsent'>(root, { open }); options.onOpenChange?.(open);
  };
  const setStatus = (next: ConsentStatus, words?: string) => {
    if (scope.destroyed) return;
    changes += 1; if (words !== undefined) given[next] = words;
    const saves = next === 'loading' && status !== 'loading'; status = next;
    if (saves) { const spoken = words ?? text(root, 'loadingMessage', options.loadingMessage); if (requireText(component, 'loadingMessage', spoken, 'the status is "loading"')) announce(spoken!); }
    if (view() === 'closed') setOpen(false); else render();
  };
  /** A choice: `notify` reports it, and what follows is up to the application when it has given a status. */
  const choose = (button: HTMLElement | undefined, notify: () => void) => {
    if (status === 'loading') return;
    focus.pressed(); pressed = button; const before = changes; notify();
    if (scope.destroyed || options.status !== undefined || changes !== before) return;
    if (message) { status = 'success'; render(); } else if (!stays) setOpen(false);
  };
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>(ways);
    if (!button || !after.some(part => part.contains(button)) || isDisabled(button)) return;
    event.preventDefault(); focus.pressed();
    if (button.hasAttribute('data-hw-consent-hide')) { setOpen(false); return; }
    pressed = undefined; status = 'idle'; restore?.(); render(); emit<'CookieConsent'>(root, { undo: true }); options.onUndo?.();
  });
  bindSettings(scope, root, component, () => render());
  if (options.status !== undefined || hasText(ownText(root, 'loadingMessage', options.loadingMessage))) prepareAnnouncer();
  render(); scope.add(reserveConsentSpace(root));
  return { choose, get open() { return open; }, setOpen, get status() { return status; }, setStatus };
}
