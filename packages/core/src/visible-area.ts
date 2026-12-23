// What an overlay has to know about its height: how much of the window is left while the on-screen keyboard is open, and
// whether its own content scrolls.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { focusedBeside } from './dialog.js';
import { createFrameTask } from './frame-task.js';
import { watchContent } from './overflow.js';

const VISIBLE_SIZE = '--hw-visible-block-size';
const KEYBOARD = '--hw-keyboard-inset';
const FIELD = 'input, select, textarea, [contenteditable]:not([contenteditable="false"])';

/**
 * Writes on `element` how high the visible part of the window is, `--hw-visible-block-size`, and how much of its lower edge
 * the on-screen keyboard covers, `--hw-keyboard-inset`: at once, then with every change of `visualViewport`. When the keyboard
 * comes up while a field inside `element` has the focus, the field is brought back into view without an animation. A pinch
 * zoom changes nothing. Without `visualViewport` nothing is written. The returned function ends it and removes both.
 */
export function observeVisibleArea(element: HTMLElement): () => void {
  const view = getView(element); const visual = view?.visualViewport; if (!view || !visual) return () => {};
  const root = element.ownerDocument.documentElement; const scope = createCleanup(); let inset = 0;
  const measure = () => {
    if (visual.scale > 1.01) return;
    const { height, offsetTop } = visual;
    // A horizontal scroll bar takes height from the visible part as well. It is no keyboard.
    const covered = height < (root.clientHeight || view.innerHeight) - 1 ? Math.max(0, view.innerHeight - height - offsetTop) : 0;
    writeProperty(element, VISIBLE_SIZE, pixels(height)); writeProperty(element, KEYBOARD, pixels(covered));
    const grew = covered > inset; inset = covered; const field = grew ? focusedBeside(element) : null;
    if (field && element.contains(field) && field.matches(FIELD)) field.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  };
  const task = createFrameTask(view, measure);
  for (const type of ['resize', 'scroll']) scope.listen(visual, type, task.request);
  scope.add(() => { task.cancel(); removeProperties(element, VISIBLE_SIZE, KEYBOARD); });
  measure();
  return scope.destroy;
}

const BODY_SCROLLED = 'data-hw-body-scrolled';
const BODY_WIDE = 'data-hw-body-wide';
const TAB_STOPS = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** Whether Tab stops somewhere inside `area`. The attribute is asked, because the property `tabIndex` of an editable text and of
 * a player is -1 although Tab stops there. */
function hasTabStop(area: HTMLElement): boolean {
  return [...area.querySelectorAll<HTMLElement>(TAB_STOPS)].some(control => !(Number(control.getAttribute('tabindex')) < 0) && !control.matches(':disabled')
    && !control.closest('[hidden], [inert]') && (typeof control.checkVisibility !== 'function' || control.checkVisibility({ visibilityProperty: true })));
}

/**
 * Lets the keyboard scroll the body of a dialog. While the body overflows and Tab stops nowhere inside it, it is a stop of its
 * own: `tabindex="0"` with `role="group"` and the title as its name. A role or a name of the application stays. The stop goes
 * when it is no longer needed, but not while it has the focus. The dialog around the body carries `data-hw-body-scrolled`
 * while the body is scrolled, from which the stylesheet draws a line under the header, and `data-hw-body-wide` while it holds
 * more than its width shows: then a finger scrolls it sideways, and does not push a drawer away.
 *
 * Call it when the dialog has opened. The returned function ends it when the dialog closes and puts the attributes back.
 */
export function observeScrollableBody(body: HTMLElement, titleId: string | null): () => void {
  const view = getView(body); if (!view) return () => {};
  const scope = createCleanup(); const dialog = body.closest('dialog, [role="dialog"], [role="alertdialog"]');
  let takeBack: (() => void) | undefined;
  const makeStop = () => {
    const given: Record<string, string> = { tabindex: '0' }; const authored = body.getAttribute('tabindex');
    if (!body.hasAttribute('role')) given.role = 'group';
    if (titleId && !body.hasAttribute('aria-label') && !body.hasAttribute('aria-labelledby')) given['aria-labelledby'] = titleId;
    for (const [name, value] of Object.entries(given)) body.setAttribute(name, value);
    takeBack = () => {
      takeBack = undefined;
      for (const name of Object.keys(given)) body.removeAttribute(name);
      if (authored !== null) body.setAttribute('tabindex', authored);
    };
  };
  const measure = () => {
    const wide = body.scrollWidth - body.clientWidth > 1;
    dialog?.toggleAttribute(BODY_SCROLLED, body.scrollTop > 0); dialog?.toggleAttribute(BODY_WIDE, wide);
    if (!(wide || body.scrollHeight - body.clientHeight > 1) || hasTabStop(body)) { if (focusedBeside(body) !== body) takeBack?.(); } else if (!takeBack) makeStop();
  };
  const task = createFrameTask(view, measure);
  for (const type of ['scroll', 'blur']) scope.listen(body, type, task.request, { passive: true });
  scope.add(watchContent(body, task.request, { subtree: true, attributeFilter: ['disabled', 'hidden', 'href', 'inert', 'tabindex'] }));
  scope.add(() => { task.cancel(); takeBack?.(); for (const name of [BODY_SCROLLED, BODY_WIDE]) dialog?.removeAttribute(name); });
  measure();
  return scope.destroy;
}
