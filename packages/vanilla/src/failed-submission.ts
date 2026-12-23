import { observeFailedSubmission } from '@hawiyah/core/internal';

const marks = new WeakMap<Element, { references: number; refresh(): void; release(): void }>();

/** Puts aria-invalid="true" on `control`, a native control or the root of a group, after a failed submission
 * (CONTRACT.md "Validation state"). The authored attribute returns when the state ends. A controller and
 * enhance() can both mark one control. Call `refresh` after a value written without an event. `own` are the
 * controls that count for a group whose root can hold the control of another component too. */
export function markFailedSubmission(control: HTMLElement, own?: readonly HTMLElement[]): { refresh(): void; destroy(): void } {
  let mark = marks.get(control);
  if (!mark) {
    let marked = false; let authored: string | null = null;
    const report = (failed: boolean) => {
      if (failed === marked) return;
      marked = failed;
      if (failed) { authored = control.getAttribute('aria-invalid'); control.setAttribute('aria-invalid', 'true'); }
      else if (authored === null) control.removeAttribute('aria-invalid');
      else control.setAttribute('aria-invalid', authored);
    };
    const observer = observeFailedSubmission(own ?? control, report);
    mark = { references: 0, refresh: observer.refresh, release() { observer.destroy(); report(false); } };
    marks.set(control, mark);
  }
  const shared = mark; shared.references++; let destroyed = false;
  return { refresh: shared.refresh, destroy() {
    if (destroyed) return; destroyed = true;
    if (--shared.references === 0) { marks.delete(control); shared.release(); }
  } };
}
