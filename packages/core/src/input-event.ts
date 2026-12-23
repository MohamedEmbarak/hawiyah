/** Sends the event of the browser for a value that a script has changed for the reader, so that every listener of the input and
 * of its form hears it. The value is written with `valueAsNumber` or `stepUp()` before, not with `value`: React tracks that one
 * and would ignore the event. */
export function sendInputEvent(input: HTMLInputElement, type: 'input' | 'change'): void {
  const EventType = input.ownerDocument.defaultView?.Event;
  if (EventType) input.dispatchEvent(new EventType(type, { bubbles: true, composed: type === 'input' }));
}
