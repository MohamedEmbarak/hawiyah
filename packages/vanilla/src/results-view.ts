import { announce, observeFormReset, prepareRemovalFocus } from '@hawiyah/core';
import { createCleanup, hasText, prepareAdditionFocus, prepareAnnouncer } from '@hawiyah/core/internal';
import { buttonType, emit, ensureId, eventElement, focusOn, named, ownText, remember, required, requireText, text, writeContent } from './dom.js';
import { bindSettings } from './provider.js';

export type ResultsStatus = 'ready' | 'loading' | 'empty' | 'error';
/** The heading, the labels, the options, the empty message and the buttons are authored. The status texts fall back to
 * `data-hw-*` attributes on the section. */
export interface ResultsViewOptions {
  /** Else the authored data-status, else "ready". */
  status?: ResultsStatus;
  /** Status text while the status is "ready", with the count in it (data-hw-results-message). Required then. */
  resultsMessage?: string;
  /** Status text while the status is "loading" (data-hw-loading-message), and what a screen reader hears when loading more
   * begins. Required then. */
  loadingMessage?: string;
  /** Status text and heading of .hw-empty while the status is "empty" (data-hw-empty-title), else that heading as authored. Required then. */
  emptyTitle?: string;
  /** Text of the alert while the status is "error" (data-hw-error-message), else its authored text. Required then. */
  errorMessage?: string;
  /** Else the option selected in [data-hw-results-sort]. */
  sort?: string;
  onSortChange?: (sort: string) => void;
  /** Else the option selected in [data-hw-results-page-size]. */
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** The authored [data-hw-results-retry] button in the alert was activated. */
  onRetry?: () => void;
  /** The authored [data-hw-load-more] button in .hw-results-more was activated. Add results at the end of the content and
   * count them with `setStatus('ready', message)`: the focus goes to the first new control. */
  onLoadMore?: () => void;
}
export interface ResultsViewController {
  readonly status: ResultsStatus;
  /** Shows a status. `message` replaces the text of that status from now on: the new count, or what failed. */
  setStatus(status: ResultsStatus, message?: string): void;
  /** The value of the sort select, or an empty string without one. */
  readonly sort: string;
  setSort(sort: string): void;
  /** The value of the page size select, or 0 without one. */
  readonly pageSize: number;
  setPageSize(pageSize: number): void;
  /** Whether .hw-results-more shows while the status is "ready": the content does not have all results yet. At first it
   * is whether the markup leaves out its `hidden`. */
  readonly hasMore: boolean;
  setHasMore(hasMore: boolean): void;
  /** Whether more results are on their way. The button is busy then, and a press on it does nothing. */
  readonly loadingMore: boolean;
  setLoadingMore(loadingMore: boolean): void;
  /** Focuses the heading: call it after a page change. */
  focus(options?: FocusOptions): void;
  destroy(): void;
}

/** Enhances an authored section.hw-results with its header, its content and, where the application uses them, the alert, the
 * empty message or the [data-hw-results-empty] region that replaces it, and the pagination or the button that loads more.
 * The controller shows and hides them for each status and leaves the content as it is. The application fetches, sorts and
 * counts. */
export function createResultsView(root: HTMLElement, options: ResultsViewOptions = {}): ResultsViewController {
  const title = required<HTMLElement>(root, '.hw-results-title');
  const live = required<HTMLElement>(root, '.hw-results-status');
  const content = required<HTMLElement>(root, ':scope > .hw-results-content');
  const header = title.closest<HTMLElement>('.hw-results-header') ?? root;
  const alert = root.querySelector<HTMLElement>(':scope > .hw-alert');
  const empty = root.querySelector<HTMLElement>(':scope > [data-hw-results-empty], :scope > .hw-empty');
  const pagination = root.querySelector<HTMLElement>(':scope > .hw-results-pagination');
  const more = root.querySelector<HTMLElement>(':scope > .hw-results-more'), moreButton = more?.querySelector<HTMLElement>('[data-hw-load-more]');
  const alertText = alert?.querySelector<HTMLElement>('.hw-alert-content > p');
  // A region of the application says what it wants; the default message shows the text that is announced.
  const emptyHeading = empty?.matches('[data-hw-results-empty]') ? undefined : empty?.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6');
  const sortSelect = header.querySelector<HTMLSelectElement>('select[data-hw-results-sort]');
  const pageSizeSelect = header.querySelector<HTMLSelectElement>('select[data-hw-results-page-size]');
  const scope = createCleanup();
  bindSettings(scope, root, 'ResultsView', () => render());
  remember(scope, root, ['data-status', 'aria-labelledby']); remember(scope, title, ['tabindex']); remember(scope, live, ['role']); remember(scope, content, ['aria-busy', 'hidden']);
  for (const element of [alert, empty, pagination, more]) if (element) remember(scope, element, ['hidden', 'role']);
  if (moreButton) { remember(scope, moreButton, ['aria-busy', 'aria-disabled']); buttonType(scope, moreButton); }
  for (const element of [live, alertText, emptyHeading]) if (element) { const nodes = [...element.childNodes]; scope.add(() => element.replaceChildren(...nodes)); }
  for (const select of [sortSelect, pageSizeSelect]) if (select) { const { value } = select; scope.add(() => { select.value = value; }); }

  if (requireText('ResultsView', 'title', title.textContent) && !named(root)) root.setAttribute('aria-labelledby', ensureId(scope, title, 'results-title'));
  if (!title.hasAttribute('tabindex')) title.tabIndex = -1;
  live.setAttribute('role', 'status');
  if (alert && !alert.hasAttribute('role')) alert.setAttribute('role', 'alert');

  const messages: Record<ResultsStatus, string | undefined> = {
    ready: text(root, 'resultsMessage', options.resultsMessage),
    loading: ownText(root, 'loadingMessage', options.loadingMessage),
    empty: text(root, 'emptyTitle', options.emptyTitle) ?? emptyHeading?.textContent?.trim(),
    error: text(root, 'errorMessage', options.errorMessage) ?? alertText?.textContent?.trim(),
  };
  const names: Record<ResultsStatus, string> = { ready: 'resultsMessage', loading: 'loadingMessage', empty: 'emptyTitle', error: 'errorMessage' };
  let status = options.status ?? (root.dataset.status as ResultsStatus | undefined) ?? 'ready';
  // The status text written in the markup stands until the application gives one.
  const authoredStatus = live.textContent?.trim();
  if (!hasText(messages[status]) && status !== 'error' && hasText(authoredStatus)) messages[status] = authoredStatus;
  let hasMore = !!more && !more.hidden, loadingMore = moreButton?.getAttribute('aria-busy') === 'true';
  let retried: (() => void) | undefined;
  // The common text of `enhance` comes after what the markup says.
  const loadingMessage = () => hasText(messages.loading) ? messages.loading : text(root, 'loadingMessage');
  const write = (element: HTMLElement) => {
    const message = status === 'loading' ? loadingMessage() : messages[status];
    // Text that stays the same is not written again: a live region would announce it again.
    if (!hasText(message) || element.textContent?.trim() !== message) writeContent(element, 'ResultsView', names[status], message, `status is "${status}"`);
  };
  const render = () => {
    root.dataset.status = status;
    // The alert announces an error itself. Its text is written while it is still hidden, so it is announced once.
    if (status === 'error' && alertText) { live.textContent = ''; write(alertText); } else write(live);
    if (status === 'empty' && emptyHeading) write(emptyHeading);
    if (alert) alert.hidden = status !== 'error';
    if (empty) empty.hidden = status !== 'empty';
    content.hidden = status === 'empty'; if (pagination) pagination.hidden = status === 'empty';
    if (more) more.hidden = !hasMore || status !== 'ready';
    if (moreButton) for (const name of ['aria-busy', 'aria-disabled']) if (loadingMore) moreButton.setAttribute(name, 'true'); else moreButton.removeAttribute(name);
    if (status === 'loading') content.setAttribute('aria-busy', 'true'); else content.removeAttribute('aria-busy');
    // A retry usually leads to "loading", which hides the button that has focus.
    if (status !== 'error') { retried?.(); retried = undefined; }
  };
  const setStatus = (next: ResultsStatus, message?: string) => {
    if (scope.destroyed) return;
    status = next; if (message !== undefined) messages[next] = message;
    render();
  };

  const setLoadingMore = (next: boolean) => {
    if (scope.destroyed || next === loadingMore) return;
    loadingMore = next; render();
    if (!next || !moreButton || more!.hidden) return;
    // Heard only: the ring in the button shows it, and the status keeps the count.
    const message = loadingMessage();
    if (requireText('ResultsView', 'loadingMessage', message, 'loadingMore is true')) announce(message!);
  };

  const selected = (select: HTMLSelectElement | null) => select?.value ?? '';
  const choose = (select: HTMLSelectElement | null, value: string) => { if (select && [...select.options].some(option => option.value === value)) select.value = value; };
  if (options.sort !== undefined) choose(sortSelect, options.sort);
  if (options.pageSize !== undefined) choose(pageSizeSelect, String(options.pageSize));
  const initial = { sort: selected(sortSelect), pageSize: selected(pageSizeSelect) };
  const current = { ...initial };
  /** Reports what the selects show now, when it differs from what was reported last. */
  const sync = () => {
    if (scope.destroyed) return;
    const sort = selected(sortSelect), pageSize = selected(pageSizeSelect);
    if (sort !== current.sort) { current.sort = sort; emit<'ResultsView'>(root, { sort }); options.onSortChange?.(sort); }
    if (pageSize !== current.pageSize) { current.pageSize = pageSize; const size = Number(pageSize); emit<'ResultsView'>(root, { pageSize: size }); options.onPageSizeChange?.(size); }
  };
  render();
  for (const select of [sortSelect, pageSizeSelect]) if (select) scope.listen(select, 'change', sync);
  const control = sortSelect ?? pageSizeSelect;
  if (control) {
    const observer = observeFormReset(control, () => { choose(sortSelect, initial.sort); choose(pageSizeSelect, initial.pageSize); sync(); });
    scope.add(() => observer.destroy());
  }
  if (alert) scope.listen(alert, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('[data-hw-results-retry]');
    if (!button || !alert.contains(button)) return;
    retried = prepareRemovalFocus(root, button, { item: ':scope > .hw-alert', control: '[data-hw-results-retry]', fallback: title });
    emit<'ResultsView'>(root, { retry: true }); options.onRetry?.();
  });
  if (moreButton) {
    let stop = () => {}; scope.add(() => stop());
    if (!named(moreButton)) requireText('ResultsView', 'loadMoreLabel', moreButton.textContent);
    if (loadingMessage()) prepareAnnouncer();
    scope.listen(moreButton, 'click', event => {
      if (loadingMore) return;
      stop = prepareAdditionFocus(root, moreButton, { content, scroll: (event as MouseEvent).detail === 0, item: ':scope > .hw-results-more', control: '[data-hw-load-more]', fallback: title });
      emit<'ResultsView'>(root, { loadMore: true }); options.onLoadMore?.();
    });
  }
  return {
    get status() { return status; }, setStatus,
    get sort() { return selected(sortSelect); }, setSort(sort) { if (!scope.destroyed) { choose(sortSelect, sort); sync(); } },
    get pageSize() { return Number(selected(pageSizeSelect)); }, setPageSize(pageSize) { if (!scope.destroyed) { choose(pageSizeSelect, String(pageSize)); sync(); } },
    get hasMore() { return hasMore; }, setHasMore(next) { if (!scope.destroyed) { hasMore = next; render(); } },
    get loadingMore() { return loadingMore; }, setLoadingMore,
    focus: focusOn(scope, () => title), destroy: () => scope.destroy(),
  };
}
