'use client';
import { useId, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { checkDistinctName, checkLabelInName, getSummaryListActions, hasText, prepareSummaryListFocus } from '@hawiyah/core/internal';
import type { SummaryListAction, SummaryListActionEvent, SummaryListItem as SummaryListItemOf } from '@hawiyah/core';
import { cx, headingTag, text } from './shared.js';

export type { SummaryListAction, SummaryListActionEvent } from '@hawiyah/core';
/** A string or number `value` is isolated in bdi; any other content is rendered as given. */
export type SummaryListItem = SummaryListItemOf<ReactNode>;
export interface SummaryListProps<Item extends SummaryListItem = SummaryListItem> extends Omit<ComponentPropsWithRef<'dl'>, 'children'> {
  /** The answers. `id` keys the row, so two items may not share one. */
  items: readonly Item[];
  /** Text in place of an answer that has no value. */
  missingMessage?: string;
  /** The full accessible name of an action, such as "Change full name" or "{label} {term}"; it contains the visible label and names the row. Required when an item has actions. */
  getActionLabel?: string | ((action: SummaryListAction, item: Item) => string);
  /** An action without `href` is a button that is rendered only with this handler. When the application removes the row in response,
   * focus moves to the same action of the next row, else of the previous one, else to the list. */
  onAction?: (event: SummaryListActionEvent) => void;
}

/** The answers a reader checks before submitting, each with the links or buttons that change it. */
export function SummaryList<Item extends SummaryListItem = SummaryListItem>({ items, missingMessage, getActionLabel, onAction, className, ...props }: SummaryListProps<Item>) {
  const restoreFocus = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => { restoreFocus.current?.(); });
  const names = new Map<string, unknown>();
  const actionName = (action: SummaryListAction, item: Item) => {
    const name = text('SummaryList', 'getActionLabel', getActionLabel, 'an item has actions')?.(action, item) || undefined;
    if (name) { checkLabelInName('SummaryList', 'getActionLabel', action.label, name); checkDistinctName('SummaryList', 'getActionLabel', names, item.id, name); }
    return name;
  };
  return <dl {...props} className={cx('hw-summary-list', className)} tabIndex={props.tabIndex ?? (onAction ? -1 : undefined)}>{items.map(item => {
    const actions = getSummaryListActions(item.actions, Boolean(onAction));
    return <div key={item.id} className="hw-summary-row">
      <dt className="hw-summary-term">{item.term}</dt>
      {hasText(item.value)
        ? <dd className="hw-summary-value">{typeof item.value === 'string' || typeof item.value === 'number' ? <bdi>{item.value}</bdi> : item.value}</dd>
        : <dd className="hw-summary-value" data-missing="true">{text('SummaryList', 'missingMessage', missingMessage, 'an item has no value')}</dd>}
      {actions.length > 0 && <dd className="hw-summary-actions">{actions.map(action => action.href != null
        ? <a key={action.value} className="hw-link" href={action.href} aria-label={actionName(action, item)}>{action.label}</a>
        : <button key={action.value} type="button" className="hw-button" data-variant="link" data-hw-action={action.value} aria-label={actionName(action, item)} onClick={event => { restoreFocus.current = prepareSummaryListFocus(event.currentTarget); onAction?.({ item: item.id, action: action.value }); }}>{action.label}</button>)}</dd>}
    </div>;
  })}</dl>;
}

export interface SummaryCardProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** Heading of the card and name of its region. */
  title: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Links or buttons beside the heading that act on the whole group. */
  actions?: ReactNode;
}
/** Groups the answers of one step under a heading. An aria-label or aria-labelledby replaces the reference to the heading. */
export function SummaryCard({ title, headingLevel = 3, actions, children, className, ...props }: SummaryCardProps) {
  const generated = useId();
  const titleId = `${props.id ?? generated}-title`;
  const heading = text('SummaryCard', 'title', title);
  const Heading = headingTag(headingLevel, 3);
  return <section {...props} className={cx('hw-card', 'hw-summary-card', className)} aria-labelledby={props['aria-labelledby'] ?? (heading && !hasText(props['aria-label']) ? titleId : undefined)}>
    {(heading || hasText(actions)) && <div className="hw-summary-card-header">
      {heading && <Heading className="hw-summary-card-title" id={titleId}>{heading}</Heading>}
      {hasText(actions) && <div className="hw-summary-card-actions">{actions}</div>}
    </div>}
    {children}
  </section>;
}
