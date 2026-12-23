import { createCleanup } from './cleanup.js';
import { getDirection } from './direction.js';
import type { Orientation } from './direction.js';
import { getNextEnabledIndex } from './listbox.js';

export interface RovingFocusOptions {
  /** Which arrow keys move the focus: Left and Right (horizontal, the default) or Up and Down (vertical). */
  orientation?: Orientation;
  /** Whether the arrow keys go on at the other end. Default true. */
  loop?: boolean;
}
export interface RovingFocus {
  /** Reads the controls again. Changes of the content are noticed without it; call it where the tab stop has to be right at
   * once, for example before the focus is moved into controls that were just rendered. */
  refresh(): void;
  destroy(): void;
}

const EDITABLE = '[contenteditable]:not([contenteditable="false"])';
const CONTROLS = `a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, ${EDITABLE}`;
// What a control opens stands beside it in the document and has keys of its own.
const POPUPS = 'dialog, [popover], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="tree"], [role="grid"], .hw-popover-panel';
// Inputs with a caret, and inputs that are pressed like a button. The others, such as a slider, use the arrow keys.
const TYPED = /^(?:text|search|url|tel|password|email|number|textarea)$/;
const PRESSED = /^(?:button|submit|reset|image|file|color|checkbox)$/;
// A control that has moved into the menu of the toolbar keeps its place in the document and has aria-hidden.
const HIDDEN = '[hidden], [inert], [aria-hidden="true"]';
const CHANGES = ['aria-hidden', 'class', 'contenteditable', 'disabled', 'hidden', 'href', 'inert', 'open', 'style', 'type'];

/** Whether the control needs the key itself. A text field does until an arrow would leave its text: at the edge that the
 * arrow points to, with nothing selected. The caret of an email or a number field cannot be read, so there only Tab leaves
 * once it holds text. In a read-only field Safari moves no caret, so no edge is ever reached and every arrow leaves it. */
function keepsKey(control: HTMLElement, key: string): boolean {
  if (control.matches(EDITABLE)) return true;
  if (!control.matches('input, textarea')) return false;
  const field = control as HTMLInputElement | HTMLTextAreaElement;
  if (PRESSED.test(field.type)) return false;
  if (!TYPED.test(field.type) || key === 'Home' || key === 'End') return true;
  if (field.readOnly) return false;
  // A number field steps with Up and Down from nothing too, and its value is also empty while its text is no number.
  if (!field.value) return field.type === 'number' && (key === 'ArrowUp' || key === 'ArrowDown' || field.validity.badInput);
  const back = key === 'ArrowUp' || key === (getDirection(field) === 'rtl' ? 'ArrowRight' : 'ArrowLeft');
  const edge = back ? 0 : field.value.length;
  return field.selectionStart !== edge || field.selectionEnd !== edge;
}

const isShown = (element: Element) => element.checkVisibility?.({ visibilityProperty: true, checkVisibilityCSS: true }) ?? true;

/**
 * Makes the controls in `root` one stop of the Tab key, as a toolbar needs it. The control that had the focus last has
 * tabindex="0", at first the first one, and all others have -1. The arrow keys of the orientation move between them in the
 * order of the document, Left and Right as the reader sees them; Home and End go to the ends; Tab leaves. A control with
 * aria-disabled="true" can be reached, one with the native `disabled` cannot. Controls that are added, removed, hidden or
 * disabled are noticed: the control that takes the place of the last one gets the tab stop, and the focus too when it was lost.
 *
 * Both options are read at every key, so an adapter may hand over an object that changes. Keys that a control has
 * prevented, and keys with a modifier, are left alone. Without a DOM that can observe (a server) nothing happens.
 * `destroy` gives every control the tabindex back that it was written with.
 */
export function createRovingFocus(root: HTMLElement, options: RovingFocusOptions = {}): RovingFocus {
  const page = root.ownerDocument;
  const view = page?.defaultView;
  if (!view?.MutationObserver) return { refresh() {}, destroy() {} };
  const scope = createCleanup();
  const top = root.getRootNode();
  const tree = ('host' in top ? top : page) as Document | ShadowRoot;
  const written = new Map<HTMLElement, { authored: string | null; value: string }>();
  const active = () => tree.activeElement ?? page.activeElement;
  let controls: HTMLElement[] = [];
  // The control with the tab stop and its position; the control that holds the focus, as far as the events tell.
  let current: HTMLElement | undefined;
  let position = 0;
  let focused: HTMLElement | undefined;

  const find = () => {
    // In a toolbar that is hidden as a whole, in a closed dialog for example, only what is hidden inside it counts.
    const shown = isShown(root);
    return Array.from(root.querySelectorAll<HTMLElement>(`${CONTROLS}, [tabindex]`)).filter(control => {
      // An element that is no control by itself takes part when it was written with a tab stop.
      if (!control.matches(CONTROLS) && !written.has(control) && control.tabIndex < 0) return false;
      const popup = control.closest(POPUPS), hidden = control.closest(HIDDEN);
      return !control.matches(':disabled') && ![popup, hidden].some(node => node && node !== root && root.contains(node)) && (!shown || isShown(control));
    });
  };
  const write = (control: HTMLElement, value: string) => {
    const now = control.getAttribute('tabindex'), known = written.get(control);
    // Whoever else has written the attribute since gets that value back in the end.
    written.set(control, { authored: known && now === known.value ? known.authored : now, value });
    if (now !== value) control.setAttribute('tabindex', value);
  };
  const restore = (control: HTMLElement) => {
    const { authored, value } = written.get(control)!;
    written.delete(control);
    if (control.getAttribute('tabindex') !== value) return;
    if (authored === null) control.removeAttribute('tabindex'); else control.setAttribute('tabindex', authored);
  };
  const refresh = () => {
    if (scope.destroyed) return;
    controls = find();
    for (const control of [...written.keys()]) if (!controls.includes(control)) restore(control);
    const gone = !controls.includes(current!), holder = active();
    const lost = gone && current && focused === current && (!holder || holder === current || holder === page.body || holder === page.documentElement);
    if (gone) current = controls[Math.min(position, controls.length - 1)];
    if (!current) return;
    position = controls.indexOf(current);
    for (const control of controls) write(control, control === current ? '0' : '-1');
    if (lost) current.focus({ preventScroll: true });
  };
  const enter = (control: HTMLElement) => {
    // A control can get the focus in the step that rendered it, before the observer is told.
    if (!controls.includes(control)) controls = find();
    if (controls.includes(control)) { current = focused = control; refresh(); }
  };
  const leave = (control: HTMLElement) => {
    // Chrome tells that the focus is gone while it takes the control away, and the observer a moment later in the same
    // step. A press beside the toolbar tells the same but takes nothing away, and then the focus is not lost.
    void Promise.resolve().then(() => {}).then(() => { if (focused === control && active() !== control && find().includes(control)) focused = undefined; });
  };
  const press = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.isComposing) return;
    const orientation = options.orientation ?? 'horizontal', control = event.target as HTMLElement;
    if (![...(orientation === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']), 'Home', 'End'].includes(event.key) || !root.contains(control)) return;
    refresh();
    const index = controls.indexOf(control);
    if (index < 0 || keepsKey(control, event.key)) return;
    event.preventDefault();
    controls[getNextEnabledIndex(index, event.key, controls.map(() => ({})), getDirection(root), orientation, options.loop !== false)]!.focus();
  };

  current = focused = find().find(control => control === active());
  refresh();
  scope.listen(root, 'focusin', event => enter(event.target as HTMLElement));
  scope.listen(root, 'focusout', event => leave(event.target as HTMLElement));
  // React hears a key above the root. The page is heard last, so that a control, such as the trigger of a menu, goes first.
  scope.listen(tree, 'keydown', event => press(event as KeyboardEvent));
  const observer = new view.MutationObserver(refresh);
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: CHANGES });
  scope.add(() => observer.disconnect());
  // A stylesheet can hide a control at another width.
  if (view.ResizeObserver) { const resize = new view.ResizeObserver(refresh); resize.observe(root); scope.add(() => resize.disconnect()); }
  scope.add(() => { for (const control of [...written.keys()]) restore(control); controls = []; current = focused = undefined; });
  return { refresh, destroy: () => scope.destroy() };
}
