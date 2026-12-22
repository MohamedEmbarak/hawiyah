import { prepareRemovalFocus } from './removal-focus.js';

/** One entry of AppliedFilters: `id` is what the remove action reports, `label` is the text of the chip. */
export interface AppliedFilterItem { id: string; label: string }

const PANEL = '.hw-filter-panel';

/** False while CSS takes the element, or an ancestor, out of the page. The stylesheet decides at which width the
 * toggle of a filter panel shows, so the question is asked of the computed style and never of the window size. */
function isRendered(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  for (let node: Element | null = element; node; node = node.parentElement) if (view.getComputedStyle(node).display === 'none') return false;
  return true;
}

/** The toggle of a filter panel while it is displayed (below 48rem). */
function displayedToggle(panel: HTMLElement): HTMLElement | undefined {
  const toggle = panel.querySelector<HTMLElement>('.hw-filter-panel-toggle');
  return toggle && isRendered(toggle) ? toggle : undefined;
}

/** Call when the filters of a panel are applied, before the application is told, so that a focus move of its own wins.
 * While the toggle is displayed this runs `close` and moves focus to the toggle, unless focus is outside the panel, for
 * example on a submit button elsewhere in the page. While the toggle is not displayed nothing happens. */
export function closeFilterPanel(panel: HTMLElement, close: () => void): void {
  const toggle = displayedToggle(panel);
  if (!toggle) return;
  const active = (panel.getRootNode() as Document | ShadowRoot).activeElement;
  close();
  // On the body too: Safari does not focus a button that is clicked, and the button is about to disappear.
  if (!active || active === panel.ownerDocument.body || panel.contains(active)) toggle.focus();
}

/** The content of a closed panel leaves the page when the toggle starts to show: the reader zooms in, or turns the device.
 * When focus is in that content, `reveal` is called and has to open the panel at once: the browser drops the focus of a
 * control that is no longer displayed. Chrome may do so before it reports the size of the toggle, and then the control gets
 * its focus back. A panel that closes while the toggle shows stays closed: whoever closes it places the focus. */
export function observeFilterPanel(panel: HTMLElement, reveal: () => void): { destroy(): void } {
  const toggle = panel.querySelector<HTMLElement>('.hw-filter-panel-toggle'), Observer = panel.ownerDocument.defaultView?.ResizeObserver;
  if (!toggle || !Observer) return { destroy() {} };
  const concealed = () => { const content = panel.querySelector('.hw-filter-panel-content'); return content && displayedToggle(panel) && !isRendered(content) ? content : undefined; };
  let shown = false, dropped: HTMLElement | undefined;
  const leave = (event: FocusEvent) => { const control = event.target as HTMLElement; dropped = concealed()?.contains(control) ? control : undefined; };
  const observer = new Observer(() => {
    const starts = !shown, control = dropped, content = concealed(), active = (panel.getRootNode() as Document | ShadowRoot).activeElement;
    shown = Boolean(displayedToggle(panel)); dropped = undefined;
    if (!starts || !content) return;
    if (content.contains(active)) reveal();
    else if (control && (!active || active === panel.ownerDocument.body)) { reveal(); control.focus(); }
  });
  observer.observe(toggle); panel.addEventListener('focusout', leave);
  return { destroy() { observer.disconnect(); panel.removeEventListener('focusout', leave); } };
}

/** Call when the clear button is activated, and the result once after a render without that button: an application may offer
 * it only while filters are in use. Focus that was on it goes to the submit button beside it. */
export function prepareFilterClearFocus(button: HTMLElement): () => void {
  return prepareRemovalFocus(button.parentElement!, button, { item: ':scope > [type="button"]', control: 'button', fallback: button.previousElementSibling as HTMLElement | null });
}

/** The panel around `place`, else the first one in the closest ancestor that contains one. */
function panelOf(place: Element): HTMLElement | null {
  let panel = place.closest<HTMLElement>(PANEL);
  for (let node: Element | null = place; node && !panel; node = node.parentElement) panel = node.querySelector<HTMLElement>(PANEL);
  return panel;
}

/** The first form control of the panel the reader can reach now. The buttons of a list placed inside the panel do not count. */
function firstControl(panel: HTMLElement, list: HTMLElement): HTMLElement | undefined {
  return Array.from(panel.querySelectorAll<HTMLElement>('.hw-filter-panel-content :is(input:not([type="hidden"]), select, textarea, button)'))
    .find(control => control.tabIndex >= 0 && !list.contains(control) && !control.matches(':disabled, [aria-disabled="true"]') && !control.closest('[inert], details:not([open])') && isRendered(control));
}

/** Focus after an applied filter is removed. Call at activation with the root of AppliedFilters, before the item is
 * removed, and call the result once after the render that removed it: focus goes to the remove button of the next chip,
 * else of the previous one, else to the toggle of the filter panel while it is displayed, else to the first control of
 * the panel. The panel is the one around the list, else the nearest one in the document tree. Without a panel the
 * application places focus. */
export function prepareAppliedFilterFocus(list: HTMLElement): () => void {
  const control = list.ownerDocument.activeElement as HTMLElement | null, place = list.parentElement;
  if (!control || !list.contains(control)) return () => {};
  return prepareRemovalFocus(list, control, {
    item: ':scope > ul > li', control: '.hw-chip > button',
    // Read once it is needed: the removal may render the panel again, or take the list out of the document.
    get fallback() { const panel = place && panelOf(place); return panel && (displayedToggle(panel) ?? firstControl(panel, list)); },
  });
}
