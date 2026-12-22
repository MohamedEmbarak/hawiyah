import { getFragmentId } from './fragment-link.js';
import { warnInDevelopment } from './text.js';

/** One entry of ErrorSummary. The message is the whole text of its link. */
export interface ErrorSummaryItem {
  /** Id of the control, or of the fieldset, group or wrapper that holds it. */
  fieldId: string;
  message: string;
}

const fields = 'input:not([type="hidden"]), select, textarea, [contenteditable=""], [contenteditable="true"]';
const focusable = `${fields}, button, a[href], summary, [tabindex]`;

/** Content of a closed `details` counts as visible, because focusErrorTarget opens it. */
function available(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view || element.matches(':disabled') || element.closest('[inert]') || view.getComputedStyle(element).visibility !== 'visible') return false;
  for (let node: Element | null = element; node; node = node.parentElement) if (view.getComputedStyle(node).display === 'none') return false;
  return true;
}

/** Where focus goes for an error on `element`: the element itself when it can take focus, else its first enabled,
 * visible form field, else its first other control in the tab order (a toggle group of buttons), else null.
 * The checked radio of a radio group wins over the first one: Tab would land there too. */
export function getErrorTarget(element: Element): HTMLElement | null {
  if (element.matches(focusable) && available(element)) return element as HTMLElement;
  const controls = [...element.querySelectorAll<HTMLElement>(focusable)].filter(available);
  const first = controls.find(control => control.matches(fields)) ?? controls.find(control => control.tabIndex >= 0);
  if (!first?.matches('input[type="radio"]')) return first ?? null;
  const { name, form } = first as HTMLInputElement;
  return (controls as HTMLInputElement[]).find(radio => radio.type === 'radio' && radio.checked && radio.name === name && radio.form === form) ?? first;
}

/** Opens every closed `details` that hides `element`, the outermost first. The summary is clicked, as the reader would,
 * so that an accordion or a controlled disclosure opens through its own state. */
function reveal(element: Element): void {
  const closed: HTMLDetailsElement[] = [];
  for (let details = element.closest('details'); details; details = details.parentElement?.closest('details') ?? null) {
    if (!details.open && element.closest('summary')?.parentElement !== details) closed.unshift(details);
  }
  for (const details of closed) {
    ([...details.children].find(child => child.localName === 'summary') as HTMLElement | undefined)?.click();
    details.open = true;
    // An accordion that still opens would move the field away from the place it is scrolled to.
    for (const animation of details.getAnimations?.() ?? []) try { animation.finish(); } catch { /* one without an end */ }
  }
}

/** Px between what the reader is led to and the edge above it. */
const room = 8;

/** What is on top at a point of the viewport, in the document or shadow root of `element`; null without layout. */
const hit = (element: Element, x: number, y: number): Element | null => (element.getRootNode() as Document | ShadowRoot).elementFromPoint?.(x, y) ?? null;

/** The lower edge of what stays on the screen over the start of `element`, such as a sticky header; 0 without one. */
function getCover(element: Element): number {
  const view = element.ownerDocument.defaultView!; const { left, right, top } = element.getBoundingClientRect(); const inset = Math.min(16, (right - left) / 2);
  let edge = 0;
  // Three points: a bar can be narrower than the page.
  for (const x of [left + inset, (left + right) / 2, right - inset]) {
    for (let node = hit(element, x, top + 1); node && !element.contains(node) && !node.contains(element); node = node.parentElement) {
      if (/sticky|fixed/.test(view.getComputedStyle(node).position)) edge = Math.max(edge, node.getBoundingClientRect().bottom);
    }
  }
  return edge;
}

/** Scrolls `element` to the start of the visible area. A sticky header covers that place unless the page sets
 * scroll-padding for it: `element` then goes below the header. */
function showStart(element: HTMLElement): void {
  const view = element.ownerDocument.defaultView;
  if (!view || typeof element.scrollIntoView !== 'function') return;
  const { style } = element; const authored = style.scrollMarginBlockStart;
  let margin = Math.max(room, Number.parseFloat(view.getComputedStyle(element).scrollMarginBlockStart) || 0);
  // One turn for each bar: a second one can stand below the first.
  for (let turn = 0; turn < 4; turn++) {
    style.scrollMarginBlockStart = `${margin}px`;
    element.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
    const cover = getCover(element), { top } = element.getBoundingClientRect();
    // Below something that fills the screen, such as a panel at its side, nothing would be seen.
    if (cover <= top || cover > view.innerHeight - 48) break;
    margin += cover + room - top;
  }
  style.scrollMarginBlockStart = authored;
  if (!element.getAttribute('style')) element.removeAttribute('style');
}

/** Moves focus to the summary and shows it from its title on, unless all of it is in view. The browser's own scrolling
 * is not enough: WebKit leaves it out for a summary that has just appeared above the reader, and a sticky header can
 * cover the title. */
export function focusErrorSummary(summary: HTMLElement): void {
  summary.focus({ preventScroll: true });
  const { left, right, top, bottom } = summary.getBoundingClientRect();
  if (![top + 1, bottom - 1].every(y => summary.contains(hit(summary, (left + right) / 2, y)))) showStart(summary);
}

/** The errors with a key for a keyed list, made of the field and the place among the errors of that field. An error then
 * keeps its link, and the focus on that link, when an earlier one leaves the list. */
export function getErrorSummaryEntries(items: readonly ErrorSummaryItem[]): (ErrorSummaryItem & { key: string })[] {
  const counts = new Map<string, number>();
  return items.map(item => {
    const count = counts.get(item.fieldId) ?? 0; counts.set(item.fieldId, count + 1);
    return { ...item, key: `${count} ${item.fieldId}` };
  });
}

/** What a link of ErrorSummary does with the element it names: opens the closed `details` around the field, scrolls the
 * whole field into view, so that its label is seen, also below a sticky header, and focuses getErrorTarget(element). An
 * element without an available control takes focus itself, until it loses it. */
export function focusErrorTarget(element: HTMLElement): void {
  const view = element.ownerDocument.defaultView;
  const move = () => {
    const control = getErrorTarget(element);
    const target = control ?? element;
    reveal(target);
    // The outermost field: a group inside a Field takes its label from there.
    let field = target.closest<HTMLElement>('.hw-field');
    for (let outer = field; outer; outer = outer.parentElement?.closest<HTMLElement>('.hw-field') ?? null) field = outer;
    // An Angular host has no box of its own to scroll to (display: contents).
    showStart(field && (field.contains(element) || view?.getComputedStyle(element).display === 'contents') ? field : element);
    if (control || element.matches(focusable)) { target.focus(); return; }
    const restore = () => element.removeAttribute('tabindex');
    element.setAttribute('tabindex', '-1');
    element.addEventListener('blur', restore, { once: true });
    element.focus({ preventScroll: true });
    if (element.ownerDocument.activeElement !== element) { element.removeEventListener('blur', restore); restore(); }
  };
  reveal(element);
  // A framework accordion lifts `inert` from its content with its next render.
  if (element.closest('[inert]') && view?.requestAnimationFrame) view.requestAnimationFrame(move); else move();
}

/** Click listener for the links of ErrorSummary, run after bindFragmentLink. A plain activation left to the browser
 * found no field: following it would only change the address, which a hash router takes for a route. It is cancelled
 * and reported once per field in development. */
export function cancelMissingErrorLink(event: MouseEvent): void {
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const id = getFragmentId(link.getAttribute('href'));
  if (id && link.ownerDocument.getElementById(id)) return;
  event.preventDefault();
  warnInDevelopment(`ErrorSummary\u0000${id}`, `Hawiyah: ErrorSummary links to "#${id}", but no element has that id. Give the control, or the group that holds it, this id.`);
}
