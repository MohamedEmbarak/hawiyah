export interface FieldFocusHandlers {
  /** Focus is in the field, and the browser has placed the caret or the selection. */
  enter?: () => void;
  /** Focus goes away, and the press that takes it has ended. Runs before the click of that press, so what it writes into the
   * form is submitted by the button that was pressed. Always before `leave`. React and Vue render a state that it changes
   * before the click too; Angular does so only with `detectChanges()`. */
  release?: () => void;
  /** Focus has left the field. */
  leave?: () => void;
}
export interface FieldFocusObserver { destroy(): void }

/** The label that a click activates. A link or a control inside a label keeps its own click. */
function getClickedLabel(event: Event): HTMLLabelElement | undefined {
  const pressed = (event.composedPath()[0] as Element).closest?.('label, a[href], button, input, select, textarea, summary');
  return pressed?.localName === 'label' ? pressed as HTMLLabelElement : undefined;
}

/** Tells a field that focus came or went at a moment when it can change its text or its height. A press moves the focus
 * when it starts, but the browser places the caret and sends the click when it ends: a text rewritten in between gets
 * the caret at another character, and a message that appears in between moves a button away from its click. So the call
 * waits for the end of a press or a tap, and there is none when the click brought the focus back, as on the label of
 * another input of a group. A window that takes the focus is no `leave`: the reader may be looking up what to type.
 *
 * `release` is the moment for a value that the click has to find, such as text that becomes a tag when the reader presses
 * the submit button. When a key or a script moves the focus, `release` and `leave` run at once. When the press began in the
 * field or on a label of it, its click can bring the focus back, so `release` waits for it and runs right before `leave`.
 * In the document of a server (no getRootNode) nothing happens. */
export function observeFieldFocus(field: HTMLElement, { enter, release, leave }: FieldFocusHandlers): FieldFocusObserver {
  if (typeof field.getRootNode !== 'function') return { destroy() {} };
  const page = field.ownerDocument;
  const holdsFocus = () => field.contains((field.getRootNode() as Document | ShadowRoot).activeElement);
  let destroyed = false, pressed = false, mayReturn = false, released = false, waiting: 'enter' | 'leave' | undefined, timer: number | undefined;
  // What `release` does can end the observer, and then nothing more is told.
  const go = () => { if (!released) release?.(); if (!destroyed) leave?.(); };
  const settle = () => {
    if (destroyed || pressed || !waiting) return;
    const entered = waiting === 'enter'; waiting = undefined;
    if (entered !== holdsFocus()) return;
    if (entered) enter?.(); else go();
  };
  // The browser selects the text, or puts the caret back, after the event.
  const entered = () => { waiting = 'enter'; queueMicrotask(settle); };
  const moved = (event: FocusEvent) => {
    if (field.contains(event.relatedTarget as Node | null)) return;
    if (event.type === 'focusin') { entered(); return; }
    if (holdsFocus() && !page.hasFocus()) return;
    waiting = pressed ? 'leave' : undefined; released = false;
    if (!pressed) go();
  };
  // Dragging a selection and a context menu end a press without a mouseup, and the open list of a select takes it over:
  // then a pointer that moves without a button, or a key, tells that the press is over.
  const ends = ['mouseup', 'dragend', 'contextmenu', 'mousemove', 'keydown'];
  const end = (event: Event) => {
    if ((event as KeyboardEvent).repeat || (event.type === 'mousemove' && (event as MouseEvent).buttons)) return;
    pressed = false; for (const type of ends) page.removeEventListener(type, end, true);
    if (!waiting) return;
    if (waiting === 'leave' && !mayReturn && !released) { released = true; release?.(); }
    if (destroyed) return;
    // The click follows in the same task.
    page.defaultView?.clearTimeout(timer); timer = page.defaultView?.setTimeout(settle, 0);
  };
  const press = (event: Event) => {
    const label = getClickedLabel(event);
    pressed = true; mayReturn = field.contains(event.composedPath()[0] as Node) || Boolean(label && field.contains(label.control ?? (label.getRootNode() as Document | ShadowRoot).getElementById(label.htmlFor)));
    for (const type of ends) page.addEventListener(type, end, true);
  };
  field.addEventListener('focusin', moved); field.addEventListener('focusout', moved); page.addEventListener('mousedown', press, true);
  if (holdsFocus()) entered();
  return { destroy() {
    destroyed = true; page.defaultView?.clearTimeout(timer);
    field.removeEventListener('focusin', moved); field.removeEventListener('focusout', moved); page.removeEventListener('mousedown', press, true);
    for (const type of ends) page.removeEventListener(type, end, true);
  } };
}

/** Calls `focus` for a click on a label whose `for` names `group`. The browser passes such a click to an input, but
 * a fieldset takes no label. A link or a control inside the label keeps its own click, as in a label of an input. */
export function bindGroupLabel(group: HTMLElement, focus: () => void): { destroy(): void } {
  const page = group.ownerDocument;
  const click = (event: Event) => {
    if (event.defaultPrevented || !group.id) return;
    if (getClickedLabel(event)?.htmlFor === group.id) focus();
  };
  page.addEventListener('click', click);
  return { destroy: () => page.removeEventListener('click', click) };
}
