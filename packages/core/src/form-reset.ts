export interface FormResetObserver { destroy(): void }

/** Object.is, or two arrays of equal length whose entries are pairwise Object.is.
 * The comparison behind "notify only when the reset changed the value". */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((entry, index) => Object.is(entry, b[index]));
}

/** The form that owns `control` now: its own `form` for a listed element, else the form of the first
 * control inside it, else the closest form ancestor. A control with `form=""` belongs to no form on purpose, like the month
 * select of a calendar, and says nothing about the element around it. Read at event time, so the `form` attribute,
 * a later association and a moved control are followed. */
export function owningForm(control: Element): HTMLFormElement | null {
  if (control.matches('input, select, textarea, button, output')) return (control as HTMLInputElement).form;
  const inner = control.querySelector<HTMLInputElement>(':is(input, select, textarea):not([form=""])');
  return inner ? inner.form : control.closest('form');
}

/** Where the events of a control are heard before anything else hears them. The events of a form are not composed, so inside
 * a shadow tree that is the shadow root. A tree that is not connected yet is heard at its own root and, once connected, at
 * the document. Without a DOM that can listen (server rendering) there is no such place. */
export function eventRoots(control: Element): EventTarget[] {
  const doc = control.ownerDocument;
  const origin = typeof control.getRootNode === 'function' ? control.getRootNode() : doc;
  if (!doc || typeof origin?.addEventListener !== 'function') return [];
  const detached = origin.nodeType !== 9 && !(origin.nodeType === 11 && 'host' in origin);
  return detached && typeof doc.addEventListener === 'function' ? [origin, doc] : [origin];
}

/** Runs `run` for every `type` event of the form that owns `control` at that moment, before the handlers of the form. */
export function observeFormEvent(control: Element, type: 'reset' | 'submit', run: (event: Event) => void): FormResetObserver {
  const targets = eventRoots(control);
  const seen = new WeakSet<Event>();
  const listener = (event: Event) => {
    if (seen.has(event)) return;
    seen.add(event);
    const form = owningForm(control);
    if (form && event.target === form) run(event);
  };
  for (const target of targets) target.addEventListener(type, listener, true);
  return { destroy() { for (const target of targets) target.removeEventListener(type, listener, true); } };
}

const readerEvents = ['keydown', 'pointerdown', 'click'] as const;

/** Runs `onReset` after a native reset of the form that owns `control`, once the browser has reset the
 * controls, and never for a reset that a listener prevented. A reset started from script is reported in
 * the next microtask; a reset the reader activates is still being dispatched then, and is reported
 * before the next paint and before the next key, press or click of the reader. A browser can keep frames
 * and timers back while the reader goes on, and a submission right after the reset has to find its result.
 * Without a DOM that can listen (server rendering) the observer does nothing. */
export function observeFormReset(control: Element, onReset: () => void): FormResetObserver {
  let destroyed = false;
  const settle = (event: Event) => { if (!destroyed && !event.defaultPrevented) onReset(); };
  const observer = observeFormEvent(control, 'reset', event => queueMicrotask(() => {
    // Phase 0: the dispatch is over and the browser has reset the controls already.
    if (event.eventPhase === 0) { settle(event); return; }
    const view = control.ownerDocument.defaultView;
    let done = false;
    const run = () => { if (done) return; done = true; for (const type of readerEvents) view?.removeEventListener?.(type, next, true); settle(event); };
    // While the dispatch goes on, the browser has not reset the controls yet.
    const next = () => { if (event.eventPhase === 0) run(); };
    for (const type of readerEvents) view?.addEventListener?.(type, next, true);
    if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(run);
    if (typeof view?.setTimeout === 'function') view.setTimeout(run, 0); else setTimeout(run, 0);
  }));
  return { destroy() { destroyed = true; observer.destroy(); } };
}
