'use client';
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { announce, prepareRemovalFocus } from '@hawiyah/core';
import { hasText, prepareAdditionFocus, prepareAnnouncer } from '@hawiyah/core/internal';
import type { Option } from '@hawiyah/core';
import { Alert } from './alert.js';
import { useFormReset } from './expanded-shared.js';
import { Button } from './button.js';
import { Select } from './select.js';
import { cx, headingTag, text, useControllable } from './shared.js';

export type ResultsStatus = 'ready' | 'loading' | 'empty' | 'error';
interface ResultsViewBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** Text of the heading, which names the section unless an aria-label or aria-labelledby prop does. */
  title: string;
  /** Level of the heading. The heading of the empty message is one level below it. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  status?: ResultsStatus;
  /** Status text while `status` is "ready", with the count in it. Required then. */
  resultsMessage?: string;
  /** Status text while `status` is "loading", and what a screen reader hears when `loadingMore` begins. Required then. */
  loadingMessage?: string;
  /** Heading of the empty message, also announced while `status` is "empty". Required then. */
  emptyTitle?: string;
  emptyDescription?: string;
  /** Text of the alert while `status` is "error". Required then. */
  errorMessage?: string;
  /** Visible label of the sort select, which is rendered when `sortOptions` has entries. */
  sortLabel?: string;
  sortOptions?: readonly Option[];
  sort?: string;
  /** Else the first option that is not disabled. */
  defaultSort?: string;
  onSortChange?: (sort: string) => void;
  /** Visible label of the page size select, which is rendered when `pageSizeOptions` has entries. */
  pageSizeLabel?: string;
  pageSizeOptions?: readonly number[];
  /** Text of a page size in the select, for example in Arabic-Indic digits. Else the number in Latin digits. */
  formatPageSize?: (pageSize: number) => string;
  pageSize?: number;
  /** Else the first option. */
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** The content does not show all results yet: with `onLoadMore` a button stands below it while `status` is "ready". Use
   * this or a pagination, not both. */
  hasMore?: boolean;
  /** More results are on their way. The button is busy and a press on it does nothing; the results shown stay as they are. */
  loadingMore?: boolean;
  /** Text of the button. Required with `hasMore`. */
  loadMoreLabel?: string;
  /** Adds results at the end of the content and counts them in `resultsMessage`. The focus goes to the first new control. */
  onLoadMore?: () => void;
  /** Controls after the two selects, such as a view switch. */
  toolbar?: ReactNode;
  /** Replaces the default empty message, unless it is null or false. */
  empty?: ReactNode;
  /** Shown below the content, and hidden with it. */
  pagination?: ReactNode;
}
/** `retryLabel` names the button rendered in the alert with `onRetry`. */
export type ResultsViewProps = ResultsViewBaseProps & { onRetry?: () => void; retryLabel?: string };
/** The states around a list: loading, none, failed, sorted, paged. The content and the pagination stay mounted in every
 * state and are hidden only while `status` is "empty". The application fetches, sorts and counts. `ref` receives the
 * section, whose `focus()` focuses the heading: call it after a page change. */
export function ResultsView({ title, headingLevel = 2, status = 'ready', resultsMessage, loadingMessage, emptyTitle, emptyDescription, errorMessage, retryLabel, onRetry, sortLabel, sortOptions, sort: controlledSort, defaultSort, onSortChange, pageSizeLabel, pageSizeOptions, formatPageSize = String, pageSize: controlledPageSize, defaultPageSize, onPageSizeChange, hasMore = false, loadingMore = false, loadMoreLabel, onLoadMore, toolbar, empty, pagination, children, className, ref, ...props }: ResultsViewProps) {
  const generated = useId(), id = props.id ?? `hw-results-${generated}`;
  const firstSort = sortOptions?.find(option => !option.disabled)?.value ?? '', firstPageSize = pageSizeOptions?.[0] ?? 0;
  const [heldSort, setSort] = useControllable(controlledSort, defaultSort ?? firstSort, onSortChange);
  const [heldPageSize, setPageSize] = useControllable(controlledPageSize, defaultPageSize ?? firstPageSize, onPageSizeChange);
  // A value that no option carries shows the first option, also after a form reset.
  const shownSort = (value?: string) => value !== undefined && sortOptions?.some(option => option.value === value) ? value : firstSort;
  const shownPageSize = (value?: number) => value !== undefined && pageSizeOptions?.includes(value) ? value : firstPageSize;
  const sort = shownSort(heldSort), pageSize = shownPageSize(heldPageSize);
  const root = useRef<HTMLElement>(null), heading = useRef<HTMLHeadingElement>(null), content = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => Object.assign(root.current!, { focus: (options?: FocusOptions) => heading.current?.focus(options) }), []);
  useFormReset(root, () => {
    const initialSort = shownSort(defaultSort), initialPageSize = shownPageSize(defaultPageSize);
    if (initialSort !== sort) setSort(initialSort);
    if (initialPageSize !== pageSize) setPageSize(initialPageSize);
  });
  // A retry usually leads to "loading", which removes the button that has focus; so does a retry that takes the handler away.
  const retried = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => { if (status !== 'error' || !onRetry) { retried.current?.(); retried.current = undefined; } }, [status, onRetry]);
  const retry = (event: MouseEvent<HTMLButtonElement>) => { retried.current = prepareRemovalFocus(root.current!, event.currentTarget, { item: ':scope > .hw-alert', control: 'button', fallback: heading.current }); onRetry?.(); };
  const more = status === 'ready' && hasMore && onLoadMore !== undefined;
  const loadMore = (event: MouseEvent<HTMLButtonElement>) => {
    if (loadingMore) return;
    prepareAdditionFocus(root.current!, event.currentTarget, { content: content.current!, scroll: event.detail === 0, item: ':scope > .hw-results-more', control: 'button', fallback: heading.current });
    onLoadMore?.();
  };
  // Heard only: the ring in the button shows it, and the status keeps the count.
  const moreMessage = more && loadingMore ? text('ResultsView', 'loadingMessage', loadingMessage, 'loadingMore is true') : undefined;
  useEffect(() => { if (more) prepareAnnouncer(); }, [more]);
  useEffect(() => { if (moreMessage) announce(moreMessage); }, [moreMessage]);

  const name = text('ResultsView', 'title', title), named = hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  const Heading = headingTag(headingLevel, 2), EmptyHeading = headingTag(headingLevel, 2, 1);
  const emptyName = status === 'empty' ? text('ResultsView', 'emptyTitle', emptyTitle, 'status is "empty"') : undefined;
  const message = status === 'ready' ? text('ResultsView', 'resultsMessage', resultsMessage, 'status is "ready"') : status === 'loading' ? text('ResultsView', 'loadingMessage', loadingMessage, 'status is "loading"') : emptyName;
  const sortName = sortOptions?.length ? text('ResultsView', 'sortLabel', sortLabel, 'sortOptions is given') : undefined;
  const pageSizeName = pageSizeOptions?.length ? text('ResultsView', 'pageSizeLabel', pageSizeLabel, 'pageSizeOptions is given') : undefined;
  return <section {...props} ref={root} className={cx('hw-results', className)} data-status={status} aria-labelledby={props['aria-labelledby'] ?? (named || !name ? undefined : `${id}-title`)}>
    <div className="hw-results-header hw-toolbar">
      {name && <Heading ref={heading} className="hw-results-title" id={`${id}-title`} tabIndex={-1}>{name}</Heading>}
      {/* The alert announces an error itself. */}
      <p className="hw-results-status" role="status">{message}</p>
      {(sortName || pageSizeName || toolbar) && <div className="hw-results-controls">
        {sortName && <div className="hw-results-control"><Select id={`${id}-sort`} label={sortName} options={sortOptions} value={sort} onChange={event => setSort(event.currentTarget.value)} /></div>}
        {pageSizeName && <div className="hw-results-control"><Select id={`${id}-page-size`} label={pageSizeName} options={pageSizeOptions!.map(size => ({ value: String(size), label: formatPageSize(size) }))} value={String(pageSize)} onChange={event => setPageSize(Number(event.currentTarget.value))} /></div>}
        {toolbar}
      </div>}
    </div>
    {status === 'error' && <Alert tone="danger"><p>{text('ResultsView', 'errorMessage', errorMessage, 'status is "error"')}</p>{onRetry && <Button variant="secondary" onClick={retry}>{text('ResultsView', 'retryLabel', retryLabel, 'onRetry is given')}</Button>}</Alert>}
    {status === 'empty' && (empty || <div className="hw-empty">{emptyName && <EmptyHeading>{emptyName}</EmptyHeading>}{emptyDescription && <p>{emptyDescription}</p>}</div>)}
    <div ref={content} className="hw-results-content" aria-busy={status === 'loading' || undefined} hidden={status === 'empty'}>{children}</div>
    {more && <div className="hw-results-more"><Button variant="secondary" aria-busy={loadingMore || undefined} aria-disabled={loadingMore || undefined} onClick={loadMore}>{text('ResultsView', 'loadMoreLabel', loadMoreLabel, 'hasMore is true')}</Button></div>}
    {pagination && <div className="hw-results-pagination" hidden={status === 'empty'}>{pagination}</div>}
  </section>;
}
