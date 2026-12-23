'use client';
import { useEffect, useId, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { focusErrorTarget, type ErrorSummaryItem, type HeadingLevel } from '@hawiyah/core';
import { cancelMissingErrorLink, focusErrorSummary, getErrorSummaryEntries, getFragmentHref, hasText } from '@hawiyah/core/internal';
import { assignRef, cx, headingTag, text, useFragmentLink } from './shared.js';

export type { ErrorSummaryItem } from '@hawiyah/core';
export interface ErrorSummaryProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'autoFocus'> {
  /** Heading and accessible name of the summary. */
  title: ReactNode;
  /** One link per error. Nothing is rendered while the list is empty. */
  items: readonly ErrorSummaryItem[];
  headingLevel?: HeadingLevel;
  /** Moves focus to the summary when `items` goes from none to some. */
  autoFocus?: boolean;
}
function ErrorSummaryLink({ item }: { item: ErrorSummaryItem }) {
  const { ref } = useFragmentLink(item.fieldId, { navigate: (_id, element) => focusErrorTarget(element) });
  return <a className="hw-link" ref={ref} href={getFragmentHref(item.fieldId)} onClick={event => cancelMissingErrorLink(event.nativeEvent)}>{item.message}</a>;
}
/** focus() of the root shows the summary from its title on, as in the other adapters, unless told not to scroll. */
function showOnFocus(root: HTMLDivElement): void {
  root.focus = options => { if (options?.preventScroll) HTMLElement.prototype.focus.call(root, options); else focusErrorSummary(root); };
}
/** Lists what is wrong in a form and leads to each field. The application builds `items` and empties it; the ref is
 * the root, whose focus() serves a repeated failed submission. Children are shown between the title and the list. */
export function ErrorSummary({ title, items, headingLevel = 2, autoFocus = true, children, className, ref, ...props }: ErrorSummaryProps) {
  const heading = text('ErrorSummary', 'title', title);
  const shown = getErrorSummaryEntries(items.filter(item => text('ErrorSummary', 'message', item.message)));
  const generated = useId();
  const titleId = `${props.id ?? `hw-${generated}`}-title`;
  const root = useRef<HTMLDivElement | null>(null);
  const filled = useRef(false);
  useEffect(() => {
    const appeared = !filled.current && shown.length > 0;
    filled.current = shown.length > 0;
    if (appeared && autoFocus) root.current?.focus();
  });
  if (!shown.length) return null;
  const Heading = headingTag(headingLevel, 2);
  const labelledBy = hasText(props['aria-labelledby']) ? props['aria-labelledby'] : heading !== undefined && !hasText(props['aria-label']) ? titleId : undefined;
  return <div role="group" tabIndex={-1} {...props} aria-labelledby={labelledBy} ref={node => { root.current = node; if (node) showOnFocus(node); assignRef(ref, node); }} className={cx('hw-error-summary', className)}>
    {heading !== undefined && <Heading className="hw-error-summary-title" id={titleId}>{heading}</Heading>}
    {children}
    <ul className="hw-error-summary-list">{shown.map(item => <li key={item.key}><ErrorSummaryLink item={item} /></li>)}</ul>
  </div>;
}
