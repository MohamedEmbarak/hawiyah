// What createFeedback and createRatingFeedback do alike: an answer waits, is on its way, has failed, or is thanked for.
import { announce } from '@hawiyah/core';
import type { FeedbackStatus } from '@hawiyah/core';
import { focusedBeside, prepareAnnouncer } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';
import { remember, requireText, text } from './dom.js';

export interface SendingOptions {
  /** The status at the start, else data-status of the root. With either of them every status comes from `setStatus`. Without
   * them the thanks come right after the report, unless the handler calls `setStatus`. */
  status?: FeedbackStatus;
  /** What a screen reader hears once when the status becomes "loading" (data-hw-loading-message). Required then. */
  loadingMessage?: string;
  /** The thanks, which replace the question and the answer (data-hw-success-message). Required. */
  successMessage?: string;
  /** Shown below the button while the status is "error" (data-hw-error-message): the answer stays, and can be sent again.
   * Required then. */
  errorMessage?: string;
}
interface SendingParts {
  /** What the thanks replace. */
  replaced: readonly (HTMLElement | null | undefined)[];
  /** The authored status element, which says the thanks to a reader who is elsewhere. */
  live: HTMLElement | null;
  /** Puts the alert into its place, below the button that sends. */
  fail: (alert: HTMLElement) => void;
  /** Shows and hides the parts of the component for the status. */
  render: () => void;
}
const CONTROL = 'button, input:not([type="hidden"])';
const holdsFocus = (element: Element | null | undefined) => !!element && element.contains(focusedBeside(element));

/** Writes attributes for as long as the answer is on its way, and what the markup says before and after it. */
export function whileBusy(scope: CleanupScope, element: HTMLElement, ...names: string[]): (busy: boolean) => void {
  remember(scope, element, names);
  const authored = names.map(name => element.getAttribute(name));
  return busy => names.forEach((name, index) => {
    const value = busy ? name === 'readonly' ? '' : 'true' : authored[index]!;
    if (value === null) element.removeAttribute(name); else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  });
}

export function createSending(scope: CleanupScope, root: HTMLElement, component: string, options: SendingOptions, { replaced, live, fail, render }: SendingParts) {
  remember(scope, root, ['data-status']);
  const page = root.ownerDocument, given = options.status ?? (root.dataset.status as FeedbackStatus | undefined), texts: Partial<Record<FeedbackStatus, string>> = {};
  const parts = replaced.filter((part): part is HTMLElement => !!part), nodes = [...live?.childNodes ?? []];
  const element = (className: string) => { const created = page.createElement('p'); created.className = className; return created; };
  const thanks = element('hw-feedback-success'), alert = element('hw-error'), icon = page.createElement('span');
  thanks.tabIndex = -1; alert.setAttribute('role', 'alert'); icon.className = 'hw-icon'; icon.dataset.icon = 'checkmark-circle-02'; icon.setAttribute('aria-hidden', 'true');
  scope.add(() => { thanks.remove(); alert.remove(); live?.replaceChildren(...nodes); });
  let status = given ?? 'idle', changes = 0;
  const message = (name: 'loadingMessage' | 'successMessage' | 'errorMessage', when?: string) => {
    const found = texts[status] ?? text(root, name, options[name]); return requireText(component, name, found, when) ? found : undefined;
  };
  /** `beside`: the thanks take the focus, so they stand beside the status element and are not said twice. */
  const show = (beside: boolean) => {
    if (given || status !== 'idle') root.dataset.status = status; else delete root.dataset.status;
    render();
    const failure = status === 'error' ? message('errorMessage', 'status is "error"') : undefined;
    if (!failure) alert.remove(); else if (!alert.isConnected || alert.textContent !== failure) { alert.textContent = failure; fail(alert); }
    const words = status === 'success' ? message('successMessage') : undefined;
    if (!words) thanks.remove();
    else if (!thanks.isConnected || thanks.textContent !== ` ${words}`) {
      thanks.replaceChildren(icon, ` ${words}`);
      if (!thanks.isConnected) if (live && !beside) live.replaceChildren(thanks); else if (live) live.before(thanks); else root.append(thanks);
    }
  };
  const say = () => { const waiting = message('loadingMessage', 'status is "loading"'); if (waiting) announce(waiting); };
  const change = (next: FeedbackStatus) => {
    const before = status, sent = next === 'success', taken = sent && before !== next && parts.some(holdsFocus), returned = !sent && holdsFocus(thanks);
    status = next; show(taken);
    if (taken) thanks.focus(); else if (returned) parts.flatMap(part => part.matches(CONTROL) ? [part] : [...part.querySelectorAll<HTMLElement>(CONTROL)])[0]?.focus();
    if (next === 'loading' && before !== next) say();
  };
  if (live) live.replaceChildren();
  if (given) prepareAnnouncer(); if (given === 'loading') say();
  requireText(component, 'successMessage', text(root, 'successMessage', options.successMessage));
  return {
    get status() { return status; },
    /** The thanks while they are shown. */
    get thanks() { return thanks.isConnected ? thanks : undefined; },
    /** The status and its texts, after the value or the texts of the page have changed. */
    refresh() { show(false); },
    setStatus(next: FeedbackStatus, words?: string) { if (scope.destroyed) return; changes++; if (words !== undefined) texts[next] = words; change(next); },
    /** `tell` hands the answer to the application. When that sets no status, the thanks follow. */
    report(tell: () => void) { const before = changes; tell(); if (!given && changes === before && !scope.destroyed) change('success'); },
    /** The answer is taken back by its form. */
    reset() { if (status !== 'loading') change('idle'); },
  };
}
