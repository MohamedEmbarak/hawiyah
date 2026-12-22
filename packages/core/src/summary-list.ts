import { prepareRemovalFocus } from './removal-focus.js';
import { hasText, warnInDevelopment } from './text.js';
import { focusClickedTrigger } from './trigger-focus.js';

/** One action of a summary row: a link when it has `href`, otherwise a button that reports `value`.
 * `value` is unique in its row; `label` is the visible text. */
export interface SummaryListAction { value: string; label: string; href?: string }
/** One answer. `id` keys the row, so two items may not share one. An item whose `value` has no text is missing. */
export interface SummaryListItem<Value = string> { id: string; term: string; value?: Value; actions?: readonly SummaryListAction[] }
/** What an action button reports: the id of its item and the value of the action. */
export interface SummaryListActionEvent { item: string; action: string }

/** The actions a row shows: a link always, a button only while the application handles actions. */
export function getSummaryListActions(actions: readonly SummaryListAction[] | null | undefined, handled: boolean): SummaryListAction[] {
  return (actions ?? []).filter(action => action.href != null || handled);
}

/** Keeps keyboard focus when the application answers an action by removing its row or its button. Call at activation
 * with the button, which carries `data-hw-action`, and call the result after every later render: the row may leave
 * later, for example after a confirmation. Once the button is gone, focus goes to the same action of the next row,
 * else of the previous one, else to the list, which has tabindex="-1" for it (prepareRemovalFocus). While a dialog
 * outside the list, such as that confirmation, still holds focus, this waits until the dialog has closed: the dialog
 * would return focus to the button, which is gone. */
export function prepareSummaryListFocus(button: HTMLElement): () => void {
  const list = button.closest('dl');
  if (!list) return () => {};
  // Safari does not focus a button that is clicked, and focus moves on from the focused button only.
  focusClickedTrigger(button);
  const action = (button.dataset.hwAction ?? '').replace(/["\\]/g, '\\$&');
  const restore = prepareRemovalFocus(list, button, { item: '.hw-summary-row', control: `.hw-summary-actions > button[data-hw-action="${action}"]`, fallback: list });
  let settled = false;
  const settle = () => {
    if (settled) return;
    const active = list.ownerDocument.activeElement as HTMLElement | null, dialog = active?.closest('dialog');
    if (dialog && !dialog.contains(list)) {
      // Added once, however many renders come before the dialog closes.
      if (dialog.open) { dialog.addEventListener('close', settle, { once: true }); return; }
      // A closed dialog holds focus until the next frame.
      active!.blur();
    }
    settled = true;
    restore();
  };
  return () => { if (!button.isConnected) settle(); };
}

const comparable = (text: string) => text.normalize('NFC').replace(/\s+/gu, ' ').trim().toLowerCase();

/** Whether an accessible name contains the visible label, so that a reader who speaks the label reaches the
 * control (WCAG 2.5.3). When it does not, warns once per component and input in development. */
export function checkLabelInName(component: string, input: string, label: string, name: string): boolean {
  if (!hasText(label) || comparable(name).includes(comparable(label))) return true;
  warnInDevelopment(`${component}\u0000${input}\u0000label-in-name`, `Hawiyah: ${component} "${input}" returned "${name}", which does not contain the visible label "${label}". A reader who speaks the visible label cannot reach the control.`);
  return false;
}

/** Whether an accessible name belongs to the actions of one row only. A reader who goes through the links or the buttons
 * of a page alone has nothing but the name to tell the rows apart (WCAG 2.4.9). `names` holds the row of every name of one
 * render, so each render starts with an empty map. A name of two rows is reported once per component and input in
 * development; two actions of one row may share theirs. */
export function checkDistinctName(component: string, input: string, names: Map<string, unknown>, row: unknown, name: string): boolean {
  const key = comparable(name);
  if (!names.has(key) || names.get(key) === row) { names.set(key, row); return true; }
  warnInDevelopment(`${component}\u0000${input}\u0000distinct-name`, `Hawiyah: ${component} "${input}" gives the name "${name}" to actions of more than one row. A reader who goes through the links or buttons alone cannot tell which answer each one changes.`);
  return false;
}
