// What `focus()` of a component does (CONTRACT.md "Refs and focus"): which control of a group it reaches, how a title takes
// focus, and how a control that opens a list on focus tells a script from the reader.

/** Selector of the form fields that can take focus. */
export const formFields = 'input:not([type="hidden"]), select, textarea, [contenteditable=""], [contenteditable="true"]';
/** Selector of everything that can take focus. */
export const focusableElements = `${formFields}, button, a[href], summary, [tabindex]`;

/** Whether focus can go to `element`. Content of a closed `details` counts as visible, because focusErrorTarget opens it. */
export function canTakeFocus(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view || element.matches(':disabled') || element.closest('[inert]') || view.getComputedStyle(element).visibility !== 'visible') return false;
  for (let node: Element | null = element; node; node = node.parentElement) if (view.getComputedStyle(node).display === 'none') return false;
  return true;
}

/** The control inside a group that takes its focus: the first enabled, visible form field, else the first other control in
 * the tab order (a toggle group of buttons), else null. The checked radio of a radio group wins over the first one: Tab
 * would land there too. A control hidden from assistive technology, which only carries a constraint, is passed over. */
export function getGroupControl(group: Element): HTMLElement | null {
  const controls = [...group.querySelectorAll<HTMLElement>(focusableElements)].filter(control => !control.closest('[aria-hidden="true"]') && canTakeFocus(control));
  const first = controls.find(control => control.matches(formFields)) ?? controls.find(control => control.tabIndex >= 0);
  if (!first?.matches('input[type="radio"]')) return first ?? null;
  const { name, form } = first as HTMLInputElement;
  return (controls as HTMLInputElement[]).find(radio => radio.type === 'radio' && radio.checked && radio.name === name && radio.form === form) ?? first;
}

/** Moves focus to an element that is no control, such as a title or a section of the page. It has the attribute that makes
 * this possible only while it has the focus. Returns a function that takes the attribute away earlier. */
export function focusContent(element: HTMLElement, options?: FocusOptions): () => void {
  let end = () => {};
  if (element.tabIndex < 0 && !element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
    end = () => { element.removeEventListener('blur', end); if (element.getAttribute('tabindex') === '-1') element.removeAttribute('tabindex'); };
    element.addEventListener('blur', end);
  }
  element.focus(options);
  if ((element.getRootNode() as Document | ShadowRoot).activeElement !== element) end();
  return end;
}

/** Gives one element a `focus()` of its own until the returned function is called. A ref hands out the native element, so
 * this is where a component says what `focus()` does. `native` is the method that the element had before. */
export function replaceFocus(element: HTMLElement, focus: (native: (options?: FocusOptions) => void, options?: FocusOptions) => void): () => void {
  const before = Object.getOwnPropertyDescriptor(element, 'focus'), native = element.focus;
  const replacement = (options?: FocusOptions) => focus(next => native.call(element, next), options);
  Object.defineProperty(element, 'focus', { configurable: true, writable: true, value: replacement });
  return () => {
    if (element.focus !== replacement) return;
    if (before) Object.defineProperty(element, 'focus', before); else delete (element as Partial<HTMLElement>).focus;
  };
}

export interface ScriptFocus {
  /** True while a script moves the focus to the control. */
  readonly active: boolean;
  destroy(): void;
}
/** For a control that opens a list when the reader reaches it. The browser moves the focus of the reader without a call of
 * `focus()`; a call comes from a script, such as a link of ErrorSummary, a form library or the application, and opens
 * nothing. The focus listener of the control asks `active`. */
export function observeScriptFocus(control: HTMLElement): ScriptFocus {
  let active = false;
  const destroy = replaceFocus(control, (native, options) => {
    const outer = active; active = true;
    try { native(options); } finally { active = outer; }
  });
  return { get active() { return active; }, destroy };
}
