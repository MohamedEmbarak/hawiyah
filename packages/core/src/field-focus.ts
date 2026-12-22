export interface FieldFocusHandlers {
  /** Focus is in the field, and the browser has placed the caret or the selection. */
  enter?: () => void;
  /** Focus has left the field. */
  leave?: () => void;
}
export interface FieldFocusObserver { destroy(): void }

/** Tells a field that focus came or went at a moment when it can change its text or its height. A press moves the focus
 * when it starts, but the browser places the caret and sends the click when it ends: a text rewritten in between gets
 * the caret at another character, and a message that appears in between moves a button away from its click. So the call
 * waits for the end of a press or a tap, and there is none when the click brought the focus back, as on the label of
 * another input of a group. A window that takes the focus is no `leave`: the reader may be looking up what to type. */
export function observeFieldFocus(field: HTMLElement, { enter, leave }: FieldFocusHandlers): FieldFocusObserver {
  const page = field.ownerDocument;
  const holdsFocus = () => field.contains((field.getRootNode() as Document | ShadowRoot).activeElement);
  let destroyed = false, pressed = false, waiting: 'enter' | 'leave' | undefined;
  const settle = () => {
    if (destroyed || pressed || !waiting) return;
    const entered = waiting === 'enter'; waiting = undefined;
    if (entered === holdsFocus()) (entered ? enter : leave)?.();
  };
  // The browser selects the text, or puts the caret back, after the event.
  const entered = () => { waiting = 'enter'; queueMicrotask(settle); };
  const moved = (event: FocusEvent) => {
    if (field.contains(event.relatedTarget as Node | null)) return;
    if (event.type === 'focusin') { entered(); return; }
    if (holdsFocus() && !page.hasFocus()) return;
    waiting = pressed ? 'leave' : undefined;
    if (!pressed) leave?.();
  };
  // Dragging a selection and a context menu end a press without a mouseup, and the open list of a select takes it over:
  // then a pointer that moves without a button, or a key, tells that the press is over.
  const releases = ['mouseup', 'dragend', 'contextmenu', 'mousemove', 'keydown'];
  const release = (event: Event) => {
    if ((event as KeyboardEvent).repeat || (event.type === 'mousemove' && (event as MouseEvent).buttons)) return;
    pressed = false; for (const type of releases) page.removeEventListener(type, release, true);
    // The click follows in the same task.
    if (waiting) setTimeout(settle, 0);
  };
  const press = () => { pressed = true; for (const type of releases) page.addEventListener(type, release, true); };
  field.addEventListener('focusin', moved); field.addEventListener('focusout', moved); page.addEventListener('mousedown', press, true);
  if (holdsFocus()) entered();
  return { destroy() {
    destroyed = true;
    field.removeEventListener('focusin', moved); field.removeEventListener('focusout', moved); page.removeEventListener('mousedown', press, true);
    for (const type of releases) page.removeEventListener(type, release, true);
  } };
}

/** Calls `focus` for a click on a label whose `for` names `group`. The browser passes such a click to an input, but
 * a fieldset takes no label. A link or a control inside the label keeps its own click, as in a label of an input. */
export function bindGroupLabel(group: HTMLElement, focus: () => void): { destroy(): void } {
  const page = group.ownerDocument;
  const click = (event: Event) => {
    if (event.defaultPrevented || !group.id) return;
    const label = (event.composedPath()[0] as Element).closest?.('label, a[href], button, input, select, textarea, summary');
    if (label?.localName === 'label' && (label as HTMLLabelElement).htmlFor === group.id) focus();
  };
  page.addEventListener('click', click);
  return { destroy: () => page.removeEventListener('click', click) };
}
