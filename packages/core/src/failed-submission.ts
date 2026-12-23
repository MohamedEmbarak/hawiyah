import { observeFormEvent, observeFormReset } from './form-reset.js';

export interface FailedSubmissionObserver { refresh(): void; destroy(): void }

const controls = 'input, select, textarea';

/** Follows the failed submission of `control` (CONTRACT.md "Validation state"): a native control, the element that groups
 * several, or their list when that element can hold others too. `report(true)` runs when a native `invalid` event fires, and
 * `report(false)` when every enabled native control is valid after a value change, and after a form reset.
 * A state that does not change can be reported again. Call `refresh` after a change that fires no event.
 * `later` runs the check of a value change once a framework that renders after the event has applied the value and its rules. */
export function observeFailedSubmission(control: Element | readonly Element[], report: (failed: boolean) => void, later = (check: () => void): void => check()): FailedSubmissionObserver {
  const parts = (Array.isArray(control) ? control : [control]) as readonly Element[];
  const first = parts[0];
  const doc = first?.ownerDocument;
  const origin = typeof first?.getRootNode === 'function' ? first.getRootNode() : doc;
  if (!first || !doc || typeof origin?.addEventListener !== 'function') return { refresh() {}, destroy() {} };
  const natives = () => parts.flatMap(part => part.matches(controls) ? [part] : Array.from(part.querySelectorAll(controls))) as HTMLInputElement[];
  // A disabled control is not validated, whatever its validity still says.
  const refresh = () => { if (natives().every(native => native.matches(':disabled') || native.validity?.valid !== false)) report(false); };
  let failures = 0, known = 0;
  const failed = () => { failures++; report(true); };
  // A radio becomes valid when another member of its group is chosen, and only that member fires the event.
  const peer = (target: HTMLInputElement) => target.type === 'radio' && natives().some(native => native.type === 'radio' && native.name === target.name && native.form === target.form);
  const changed = (event: Event) => {
    const target = event.target as Element;
    // The browser fires `change` right after the `input` of a choice, and a component takes the choice, or takes it back, with `change`.
    if (event.type === 'input' && target.matches?.('[type=checkbox], [type=radio], select')) return;
    if (parts.some(part => part.contains(target)) || peer(target as HTMLInputElement)) later(refresh);
  };
  // The root is heard last: the listeners of the application and of a framework have set the value and the custom validity.
  const targets: EventTarget[] = origin.nodeType !== 9 && !(origin.nodeType === 11 && 'host' in origin) ? [origin, doc] : [origin];
  for (const part of parts) part.addEventListener('invalid', failed, true);
  for (const target of targets) { target.addEventListener('input', changed); target.addEventListener('change', changed); }
  // The end of a reset is reported a moment after its event. A submission that failed in between came after it, and stays.
  const starts = observeFormEvent(first, 'reset', () => { known = failures; });
  const resets = observeFormReset(first, () => { if (failures === known) report(false); });
  return { refresh, destroy() {
    for (const part of parts) part.removeEventListener('invalid', failed, true);
    for (const target of targets) { target.removeEventListener('input', changed); target.removeEventListener('change', changed); }
    starts.destroy(); resets.destroy();
  } };
}
