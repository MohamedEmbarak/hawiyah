import { eventRoots, observeFormReset } from './form-reset.js';
import { hasText } from './text.js';

type RequiredControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Whether two controls answer one question. The browser keeps one choice for the radio buttons with one name in one form. */
const isSameGroup = (control: RequiredControl, other: RequiredControl) => control === other ||
  control.type === 'radio' && other.type === 'radio' && control.name !== '' && control.name === other.name && control.form === other.form;

/** Whether the answer is missing. A text that the browser cannot read, such as "1e" in a number field, leaves the value empty
 * too, but then the reader has typed something, and the browser says what is wrong with it. */
const isMissing = ({ validity }: RequiredControl) => validity.valueMissing && !validity.badInput;

/**
 * Gives native controls the words of the application for a missing answer, in place of those of the browser. While the answer
 * is missing the message is their custom validity, so the browser shows it with a failed submission. It goes when the answer is
 * there, also after a reset, and when `getMessage` returns nothing. A custom validity that the application or the component set
 * for another reason is never touched.
 *
 * `inputs` is read again at every check, so a live collection such as `root.getElementsByTagName('input')` follows options
 * that come and go. A radio button stands for its whole group, that is every one with its name and its form, because the
 * browser shows the message of the first of them. Call `refresh` with each render, as observeReadonlySelect says: a value
 * that a script writes fires no event. `destroy` takes the messages of this observer back. In the document of a server
 * nothing happens.
 */
export function observeRequiredMessage(inputs: Iterable<RequiredControl>, getMessage: () => string | null | undefined): { refresh(): void; destroy(): void } {
  // Angular creates it on the server too, where a list of elements cannot be iterated.
  if (typeof inputs[Symbol.iterator] !== 'function') return { refresh() {}, destroy() {} };
  // `shown` is what the browser answers once the message is set: it tells ours from one of the application. Firefox shortens it.
  const written = new Map<RequiredControl, { message: string; shown: string }>();
  let destroyed = false, first: RequiredControl | undefined, stop = () => {};
  const isOurs = (control: RequiredControl) => {
    const ours = written.get(control);
    // A control that is not validated now, such as a disabled one, keeps its message to itself.
    return ours !== undefined && (!control.willValidate || control.validity.customError && control.validationMessage === ours.shown);
  };
  const clear = (control: RequiredControl) => {
    if (isOurs(control)) control.setCustomValidity('');
    written.delete(control);
  };
  const getControls = () => {
    const controls = new Set<RequiredControl>();
    for (const control of inputs) {
      if (controls.has(control) || typeof control?.setCustomValidity !== 'function') continue;
      controls.add(control);
      if (control.type === 'radio') for (const peer of (control.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type="radio"]')) if (isSameGroup(control, peer)) controls.add(peer);
    }
    return controls;
  };
  const refresh = () => {
    if (destroyed) return;
    const message = getMessage(), controls = getControls();
    follow(controls.values().next().value);
    for (const control of [...written.keys()]) if (!controls.has(control)) clear(control);
    for (const control of controls) {
      if (!hasText(message) || !control.willValidate || !isMissing(control)) { clear(control); continue; }
      if (!isOurs(control)) {
        // The application has set a text since. That is noted now, because a disabled control does not tell whose text it has.
        written.delete(control);
        if (control.validity.customError) continue;
      } else if (written.get(control)!.message === message) continue;
      control.setCustomValidity(message!);
      written.set(control, { message: message!, shown: control.validationMessage });
    }
  };
  const listener = (event: Event) => {
    for (const control of inputs) if (isSameGroup(control, event.target as RequiredControl)) return refresh();
  };
  /** Listens where the first control stands. The controls of one question are in one tree and belong to one form. */
  function follow(control: RequiredControl | undefined): void {
    if (control === first) return;
    stop(); first = control; stop = () => {};
    if (!control) return;
    const roots = eventRoots(control), resets = observeFormReset(control, refresh);
    // First before the handlers of the application, which then find a right answer valid, and once more after them, because a
    // component whose value the application holds may have taken the answer back. `invalid` finds one that a script removed.
    const listened: [type: string, capture: boolean][] = [['input', true], ['input', false], ['change', true], ['change', false], ['invalid', true]];
    for (const root of roots) for (const [type, capture] of listened) root.addEventListener(type, listener, capture);
    stop = () => { for (const root of roots) for (const [type, capture] of listened) root.removeEventListener(type, listener, capture); resets.destroy(); };
  }
  refresh();
  return { refresh, destroy() {
    destroyed = true; stop(); stop = () => {};
    for (const control of [...written.keys()]) clear(control);
  } };
}
