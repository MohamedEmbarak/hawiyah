import { focusErrorTarget, type ErrorSummaryItem, type HeadingLevel } from '@hawiyah/core';
import { bindFragmentLink, cancelMissingErrorLink, createCleanup, focusErrorSummary, getErrorSummaryEntries, getFragmentHref, hasText, normalizeHeadingLevel, requireText, type FragmentLink } from '@hawiyah/core/internal';
import { ensureId, named, remember, text } from './dom.js';

export type { ErrorSummaryItem } from '@hawiyah/core';
export interface ErrorSummaryOptions {
  /** Heading and accessible name when no .hw-error-summary-title is authored: this option, else data-hw-title. */
  title?: string;
  /** Level of the heading when none is authored (data-hw-heading-level). 2 by default. */
  headingLevel?: HeadingLevel;
  /** Moves focus to the summary when it goes from no errors to some (data-hw-auto-focus="false" turns it off). */
  autoFocus?: boolean;
  /** Replaces the authored list. */
  items?: readonly ErrorSummaryItem[];
}
export interface ErrorSummaryController {
  /** Shows these errors instead of the current ones; an empty list hides the summary. */
  update(items: readonly ErrorSummaryItem[]): void;
  /** For a repeated failed submission with the same errors. Shows the summary from its title on. */
  focus(options?: FocusOptions): void;
  destroy(): void;
}
/** Whether a link leads to a place in its own page, also under a `<base href>`. */
function inPage(link: HTMLAnchorElement): boolean {
  const page = (url: string) => url.split('#', 1)[0];
  return link.getAttribute('href')!.startsWith('#') || page(link.href) === page(link.ownerDocument.URL);
}
/** Lists what is wrong in a form and leads to each field. The root is hidden while it lists nothing. An authored
 * .hw-error-summary-list is shown until update() replaces it: its links to a field of this page keep working, and
 * an entry without a link or with a link to another page is left as it is. */
export function createErrorSummary(root: HTMLElement, options: ErrorSummaryOptions = {}): ErrorSummaryController {
  const document = root.ownerDocument; const scope = createCleanup();
  remember(scope, root, ['role', 'tabindex', 'aria-labelledby', 'hidden']);
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
  const authoredTitle = root.querySelector<HTMLElement>('.hw-error-summary-title');
  const titleText = hasText(authoredTitle?.textContent) ? authoredTitle!.textContent : text(root, 'title', options.title);
  if (requireText('ErrorSummary', 'title', titleText)) {
    const title = authoredTitle ?? document.createElement(`h${normalizeHeadingLevel(options.headingLevel ?? root.dataset.hwHeadingLevel, 2)}`);
    if (!authoredTitle) { title.className = 'hw-error-summary-title'; root.prepend(title); scope.add(() => title.remove()); }
    else if (title.textContent !== titleText) { const children = [...title.childNodes]; scope.add(() => title.replaceChildren(...children)); }
    if (title.textContent !== titleText) title.textContent = titleText!;
    if (!title.id && root.id) { remember(scope, title, ['id']); title.id = `${root.id}-title`; }
    if (!named(root)) root.setAttribute('aria-labelledby', ensureId(scope, title, 'error-summary-title'));
  }
  let list = root.querySelector<HTMLElement>('.hw-error-summary-list');
  if (!list) { const created = document.createElement('ul'); created.className = 'hw-error-summary-list'; root.append(created); scope.add(() => created.remove()); list = created; }
  const host = list;
  const bindings = new Map<HTMLAnchorElement, FragmentLink>();
  const bind = (link: HTMLAnchorElement) => {
    bindings.set(link, bindFragmentLink(link, { navigate: (_id, element) => focusErrorTarget(element) }));
    // Runs after the listener of bindFragmentLink.
    link.addEventListener('click', cancelMissingErrorLink);
  };
  const release = (link: HTMLAnchorElement) => { bindings.get(link)?.destroy(); bindings.delete(link); link.removeEventListener('click', cancelMissingErrorLink); };
  scope.add(() => { for (const link of [...bindings.keys()]) release(link); });
  for (const link of host.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')) if (inPage(link)) bind(link);
  const autoFocus = options.autoFocus ?? root.dataset.hwAutoFocus !== 'false';
  let filled = false;
  const show = (some: boolean) => {
    const appeared = !filled && some;
    filled = some; root.hidden = !some;
    if (appeared && autoFocus) focusErrorSummary(root);
  };
  // Links of this controller. An error keeps its link across updates, so that a changed message, or an earlier error
  // that leaves, does not take focus from it.
  let rows: Map<string, HTMLAnchorElement> | undefined;
  const update = (items: readonly ErrorSummaryItem[]) => {
    if (scope.destroyed) return;
    if (!rows) {
      const authored = [...host.childNodes]; scope.add(() => host.replaceChildren(...authored));
      for (const link of [...bindings.keys()]) release(link);
      host.replaceChildren(); rows = new Map();
    }
    const shown = getErrorSummaryEntries(items.filter(item => requireText('ErrorSummary', 'message', item.message)));
    const previous = rows; rows = new Map(shown.map(({ key }) => [key, previous.get(key) ?? document.createElement('a')]));
    for (const [key, link] of previous) if (!rows.has(key)) { release(link); link.parentElement!.remove(); }
    shown.forEach((item, index) => {
      const link = rows!.get(item.key)!;
      if (!bindings.has(link)) { link.className = 'hw-link'; bind(link); document.createElement('li').append(link); }
      link.setAttribute('href', getFragmentHref(item.fieldId));
      if (link.textContent !== item.message) link.textContent = item.message;
      if (host.children[index] !== link.parentElement) host.insertBefore(link.parentElement!, host.children[index] ?? null);
    });
    show(shown.length > 0);
  };
  if (options.items) update(options.items);
  else show(hasText(host.textContent));
  return { update, focus: options => { if (!scope.destroyed) focusErrorSummary(root, options); }, destroy: () => scope.destroy() };
}
