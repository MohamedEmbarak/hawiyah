import { eventRoots, observeFormReset } from './form-reset.js';
import { isTypeaheadKey } from './typeahead.js';

const listKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', ' ', 'Enter', 'F4']);

/** Whether a key opens the list of a native select or changes its value. With Alt only the two arrows do that that open the
 * list; the others belong to the browser, as every key with Ctrl or Meta does. */
function isListKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey) return false;
  return event.altKey ? event.key === 'ArrowUp' || event.key === 'ArrowDown' : listKeys.has(event.key) || isTypeaheadKey(event);
}

/**
 * Keeps the value of a native select while it is read-only, which HTML does not know for a select: while
 * `data-hw-readonly="true"` stands on it. The select stays enabled, so it can be focused, is read with its value and is
 * submitted. The attribute is read at each event, so one observer serves the select in both states.
 *
 * The keys and the press that open the list or change the value do nothing. A press of the mouse still focuses the select; one
 * with a finger or a pen does not, because the focus opens the picker of iOS. Should a picker open all the same, the choice is
 * taken back before any handler of the application hears of it.
 *
 * Nothing tells that a script has written a value, so call `refresh` in the same step as each render: from a layout effect in
 * React, from onUpdated in Vue, and from afterEveryRender in Angular, where ngAfterViewChecked does not run when a signal
 * renders the component. A choice before that call would bring back the value of before, and it would stay. In the document of
 * a server (no getRootNode) nothing happens.
 */
export function observeReadonlySelect(select: HTMLSelectElement): { refresh(): void; destroy(): void } {
  if (typeof select.getRootNode !== 'function') return { refresh() {}, destroy() {} };
  const roots = eventRoots(select);
  let kept: HTMLOptionElement[] = [], value = '', pointer = '', destroyed = false;
  const isReadonly = () => select.getAttribute('data-hw-readonly') === 'true';
  const refresh = () => { if (!destroyed) { kept = Array.from(select.options).filter(option => option.selected); value = select.value; } };
  const restore = () => {
    // A framework may have replaced the options since; the value then finds its option again.
    if (kept.some(option => option.closest('select') !== select)) select.value = value;
    else if (kept.length) for (const option of Array.from(select.options)) option.selected = kept.includes(option);
    else select.selectedIndex = -1;
  };
  const report = (event: Event) => {
    if (event.target !== select || !isReadonly()) return;
    event.stopImmediatePropagation();
    restore();
  };
  const keydown = (event: KeyboardEvent) => { refresh(); if (isReadonly() && isListKey(event)) event.preventDefault(); };
  const pointerdown = (event: PointerEvent) => { refresh(); pointer = event.pointerType; };
  const mousedown = (event: MouseEvent) => {
    if (!isReadonly() || event.button !== 0) return;
    event.preventDefault();
    if (pointer !== 'touch' && pointer !== 'pen') select.focus({ preventScroll: true });
  };
  // A finger that has moved the page ends with an event that cannot be prevented.
  const touchend = (event: TouchEvent) => { if (isReadonly() && event.cancelable) event.preventDefault(); };
  refresh();
  select.addEventListener('focus', refresh, true);
  select.addEventListener('keydown', keydown, true);
  select.addEventListener('pointerdown', pointerdown, true);
  select.addEventListener('mousedown', mousedown, true);
  select.addEventListener('touchend', touchend, { capture: true, passive: false });
  for (const root of roots) { root.addEventListener('input', report, true); root.addEventListener('change', report, true); }
  const resets = observeFormReset(select, refresh);
  return { refresh, destroy() {
    destroyed = true; kept = [];
    select.removeEventListener('focus', refresh, true);
    select.removeEventListener('keydown', keydown, true);
    select.removeEventListener('pointerdown', pointerdown, true);
    select.removeEventListener('mousedown', mousedown, true);
    select.removeEventListener('touchend', touchend, true);
    for (const root of roots) { root.removeEventListener('input', report, true); root.removeEventListener('change', report, true); }
    resets.destroy();
  } };
}
