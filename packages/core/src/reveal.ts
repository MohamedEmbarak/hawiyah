// How an in-page link reaches what stands in a closed section: a link of ErrorSummary, a skip link, a link of ContentNavigation.

const summaryOf = (details: Element) => [...details.children].find(child => child.localName === 'summary') as HTMLElement | undefined;
/** A section that still folds is open for the browser, and its summary says that it is closed. */
const isClosed = (details: HTMLDetailsElement) => !details.open || summaryOf(details)?.getAttribute('aria-expanded') === 'false';

/** Opens every closed `details` that hides `element`, the outermost first. The summary is clicked, as the reader would, so
 * that an accordion or a controlled disclosure opens through its own state and reports once. One that the reader may not
 * open stays closed. Returns whether a framework still has to render the opened section. */
export function reveal(element: Element): boolean {
  const closed: HTMLDetailsElement[] = [];
  for (let details = element.closest('details'); details; details = details.parentElement?.closest('details') ?? null) {
    if (isClosed(details) && !summaryOf(details)?.contains(element)) closed.unshift(details);
  }
  let waiting = Boolean(element.closest('[inert]')?.closest('details'));
  for (const details of closed) {
    const summary = summaryOf(details);
    if (summary?.getAttribute('aria-disabled') === 'true') return false;
    summary?.click();
    // An owner that says so in `aria-expanded` answers when it renders. Any other element is open with this.
    if (isClosed(details)) { waiting ||= summary?.hasAttribute('aria-expanded') ?? false; details.open = true; }
    settle(details);
  }
  return waiting;
}

/** Ends the motion of a section and of those beside it. One that still opens, or that closes because another one opened,
 * would move what the reader is led to away from the place that is scrolled to. */
function settle(details: Element): void {
  for (const section of [...details.parentElement?.children ?? []]) {
    if (section.localName === 'details') for (const animation of section.getAnimations?.() ?? []) try { animation.finish(); } catch { /* one without an end */ }
  }
}

/** Opens what hides `element` and then runs `action`, which scrolls to it and gives it the focus: at once, or in the next
 * frame while a framework renders the opened section. */
export function whenRevealed(element: Element, action: () => void): void {
  const view = element.ownerDocument.defaultView;
  if (!reveal(element) || !view?.requestAnimationFrame) { action(); return; }
  view.requestAnimationFrame(() => {
    for (let details = element.closest('details'); details; details = details.parentElement?.closest('details') ?? null) settle(details);
    action();
  });
}
