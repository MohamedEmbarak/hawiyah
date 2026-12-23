import { getDirection } from './direction.js';
import { getNextEnabledIndex } from './listbox.js';

/**
 * The keydown of a group whose `controls` each keep their place in the tab order, such as the buttons of a ToggleGroup with
 * several choices. The right and left arrow keys move the focus to the next or the previous control in the direction of the
 * text, the down and up arrow keys in the order of the document, both around the ends, and Home and End go to the first and
 * the last. Nothing is pressed by it. A control that is natively disabled is passed over. Keys with Alt, Ctrl, Meta or Shift
 * stay with the browser, and in a toolbar the arrow keys lead through all its controls, so there the toolbar moves the focus.
 */
export function moveGroupFocus(event: KeyboardEvent, controls: readonly HTMLElement[]): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
  const vertical = event.key === 'ArrowDown' || event.key === 'ArrowUp';
  if (!vertical && !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const index = controls.findIndex(control => control === event.target);
  if (index < 0 || controls[index]!.closest('[role="toolbar"]')) return;
  const next = getNextEnabledIndex(index, event.key, controls.map(control => ({ disabled: control.matches(':disabled') })), getDirection(controls[index]!), vertical ? 'vertical' : 'horizontal');
  if (next < 0) return;
  event.preventDefault();
  controls[next]!.focus();
}
