'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { focusCurrentPage, getPaginationJump, getPaginationView, isPlainClick, normalizePaginationPage, placeGapMenus } from '@hawiyah/core/internal';
import { assignRef, cx, ownText, rootLabel, text, useControllable, useFieldValueRef } from './shared.js';
import type { RootName } from './shared.js';

interface PaginationBaseProps extends Omit<ComponentPropsWithRef<'nav'>, 'onChange'> {
  previousLabel?: string;
  nextLabel?: string;
  /** Shows `previousLabel` and `nextLabel` beside the arrows. */
  showArrowLabels?: boolean;
  getPageLabel?: string | ((page: number) => string);
  formatPage?: (page: number) => ReactNode;
  /** Where the reader is, such as "Page 2 of 12". It stands in place of the numbers on a narrow page. `total` is undefined
   * while it is not known. */
  getStatusLabel?: string | ((page: number, total: number | undefined) => string);
  /** With `getStatusLabel`: `compact` shows it in place of the numbers at every width. */
  display?: 'responsive' | 'compact';
  siblingCount?: number;
  disabled?: boolean;
  hideOnSinglePage?: boolean;
  getGapLabel?: string | ((start: number, end: number) => string);
  jumpLabel?: string;
  goLabel?: string;
}
/** The number of pages or, while it is not known, whether another page follows. */
type PaginationLength = { totalPages: number; hasNextPage?: boolean } | { totalPages?: number; hasNextPage: boolean };
/** Buttons that select a page, or links to the pages. With links `page` is what the application read from the address, and
 * the browser or the router of the application goes to the page. */
type PaginationTarget = { getPageHref?: undefined; page?: number; defaultPage?: number; onPageChange?: (page: number) => void }
  | { getPageHref: string | ((page: number) => string); page: number; defaultPage?: undefined; onPageChange?: undefined };
export type PaginationProps = PaginationBaseProps & PaginationLength & PaginationTarget & RootName;

/** A link to a page. One that leads to no page keeps its place in the tab order, so that the focus stays on it. */
const linkTo = (address: string | undefined) => address ? { href: address } : { role: 'link', 'aria-disabled': true, tabIndex: 0 };

/** The field for a page of a gap with more than a hundred of them. */
function PaginationJump({ start, end, label, go, getHref, onGo }: { start: number; end: number; label: string | undefined; go: string | undefined; getHref: ((page: number) => string) | undefined; onGo: (page: number, event: MouseEvent<HTMLElement>) => void }) {
  const field = useRef<HTMLInputElement>(null), button = useRef<HTMLElement | null>(null), ref = useFieldValueRef(field);
  const [typed, setTyped] = useState(String(start)), [tried, setTried] = useState(false);
  const page = getPaginationJump(typed, { start, end });
  const props = {
    ref: (node: HTMLElement | null) => { button.current = node; }, className: 'hw-button', 'data-variant': 'secondary', 'data-hw-jump-submit': '', children: go,
    onClick: (event: MouseEvent<HTMLElement>) => {
      // Read from the field: a browser that restores a form sends no event for the value.
      const { value } = field.current!, wanted = getPaginationJump(value, { start, end });
      setTyped(value);
      if (wanted === undefined) { event.preventDefault(); setTried(true); field.current!.reportValidity(); return; }
      if (getHref) event.currentTarget.setAttribute('href', getHref(wanted));
      onGo(wanted, event);
    },
  };
  return <div className="hw-pagination-jump">
    <label className="hw-label">{label}<input ref={ref} className="hw-input" data-hw-jump-input="" data-hw-filled="true" form="" type="number" inputMode="numeric" required min={start} max={end} step={1} defaultValue={start} aria-invalid={tried && page === undefined || undefined}
      onInput={event => setTyped(event.currentTarget.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); button.current?.click(); } }} /></label>
    {getHref ? <a {...props} {...linkTo(page === undefined ? undefined : getHref(page))} /> : <button {...props} type="button" />}
  </div>;
}

export function Pagination({ page, defaultPage = 1, totalPages, hasNextPage, onPageChange, getPageHref,
  label, previousLabel, nextLabel, showArrowLabels = false, getPageLabel, formatPage = String, getStatusLabel, display = 'responsive', siblingCount = 1,
  disabled = false, hideOnSinglePage = false, getGapLabel, jumpLabel, goLabel, className, ref, ...props
}: PaginationProps) {
  const copy = { label: rootLabel('Pagination', props, label), previous: text('Pagination', 'previousLabel', previousLabel), next: text('Pagination', 'nextLabel', nextLabel), page: text('Pagination', 'getPageLabel', getPageLabel), gap: text('Pagination', 'getGapLabel', getGapLabel), jump: text('Pagination', 'jumpLabel', jumpLabel), go: text('Pagination', 'goLabel', goLabel) };
  const getHref = ownText('Pagination', 'getPageHref', getPageHref);
  const [stored, setPage] = useControllable(page, defaultPage, onPageChange);
  const { total, current, last, items, more } = getPaginationView('Pagination', stored, totalPages, hasNextPage, siblingCount);
  const status = ownText('Pagination', 'getStatusLabel', getStatusLabel)?.(current, total);
  const root = useRef<HTMLElement | null>(null), pendingFocus = useRef<number | null>(null);
  const disabledState = useRef(disabled); disabledState.current = disabled;
  const close = (except?: HTMLDetailsElement) => root.current?.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => { if (details !== except) details.open = false; });
  // A fieldset that is off takes the buttons with it. A link has no such state and stays.
  const blocked = () => disabledState.current || !!root.current?.querySelector(':scope > [data-hw-page]')?.matches(':disabled');
  const syncInherited = () => {
    const unavailable = blocked();
    root.current?.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
      if (unavailable) { summary.setAttribute('aria-disabled', 'true'); summary.tabIndex = -1; }
      else { summary.removeAttribute('aria-disabled'); summary.removeAttribute('tabindex'); }
    });
    if (unavailable) close();
  };
  useEffect(() => {
    const node = root.current; if (!node) return;
    const outside = (event: Event) => { if (!node.contains(event.target as Node)) close(); };
    node.ownerDocument.addEventListener('click', outside);
    const stopMenus = placeGapMenus(node);
    const Observer = node.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer ? new Observer(syncInherited) : undefined;
    for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) if (ancestor.tagName === 'FIELDSET') observer?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
    syncInherited();
    return () => { node.ownerDocument.removeEventListener('click', outside); stopMenus(); observer?.disconnect(); };
  }, []);
  useLayoutEffect(() => {
    close(); syncInherited();
    const requested = pendingFocus.current; pendingFocus.current = null;
    if (requested === current && root.current) focusCurrentPage(root.current);
  }, [current, last, disabled, siblingCount]);
  const select = (requested: number, gap?: HTMLDetailsElement | null) => {
    if (blocked()) return;
    const next = normalizePaginationPage(requested, last);
    close();
    if (gap) { gap.querySelector<HTMLElement>('summary')?.focus(); pendingFocus.current = next !== current ? next : null; }
    setPage(held => next === normalizePaginationPage(held, last) ? held : next);
  };
  const step = (by: number) => { if (!blocked()) { close(); setPage(held => { const from = normalizePaginationPage(held, last), next = normalizePaginationPage(from + by, last); return next === from ? held : next; }); } };
  /** A page chosen in a gap: selected at once, or shown later by the router that follows the link. */
  const choose = (number: number, event: MouseEvent<HTMLElement>) => { if (!getHref) select(number, event.currentTarget.closest('details')); else if (isPlainClick(event)) pendingFocus.current = number; };
  const address = (to: number) => !disabled && to >= 1 && to <= last ? getHref?.(to) : undefined;
  const arrow = (by: -1 | 1, name: string | undefined) => {
    const words = showArrowLabels && name ? <span className="hw-pagination-arrow-label">{name}</span> : undefined;
    const shared = { className: 'hw-button hw-pagination-arrow', 'data-variant': 'ghost', [by < 0 ? 'data-hw-previous' : 'data-hw-next']: '', 'aria-label': words ? undefined : name, children: words }, target = address(current + by);
    return getHref ? <a {...shared} {...linkTo(target)} rel={target && (by < 0 ? 'prev' : 'next')} />
      : <button {...shared} type="button" disabled={disabled} aria-disabled={!disabled && current === (by < 0 ? 1 : last) || undefined} onClick={() => step(by)} />;
  };
  const number = (value: number, inGap?: boolean) => {
    const shared = { className: 'hw-button hw-pagination-item', 'data-variant': 'ghost', 'data-hw-page': value, 'aria-label': copy.page?.(value) || undefined, 'aria-current': value === current ? 'page' as const : undefined, children: formatPage(value) };
    return getHref ? <a key={value} {...shared} {...linkTo(address(value))} onClick={inGap ? event => choose(value, event) : undefined} />
      : <button key={value} {...shared} type="button" disabled={disabled} onClick={event => inGap ? choose(value, event) : select(value)} />;
  };
  return <nav {...props} ref={node => { root.current = node; assignRef(ref, node); }} className={cx('hw-pagination', className)} aria-label={copy.label} data-disabled={disabled || undefined} data-display={status ? display : undefined} hidden={props.hidden || hideOnSinglePage && last === 1} onClickCapture={event => { props.onClickCapture?.(event); if (blocked()) { event.preventDefault(); event.stopPropagation(); syncInherited(); } }} onKeyDown={event => {
    props.onKeyDown?.(event);
    if (blocked() && ['Enter', ' '].includes(event.key)) { event.preventDefault(); syncInherited(); return; }
    if (event.defaultPrevented || event.key !== 'Escape') return;
    const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
    if (details) { event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus(); }
  }}>
    {arrow(-1, copy.previous)}
    {status && <span className="hw-pagination-status">{status}</span>}
    {items.map(item => typeof item === 'number' ? number(item) :
      disabled ? <span key={'gap-' + item.start} className="hw-pagination-ellipsis" aria-hidden="true">…</span> :
      <details key={'gap-' + item.start} className="hw-pagination-gap" onToggle={event => { if (blocked()) syncInherited(); else if (event.currentTarget.open) close(event.currentTarget); }}>
        <summary className="hw-pagination-gap-trigger" aria-label={copy.gap?.(item.start, item.end) || undefined}>…</summary>
        <div className="hw-pagination-menu">
          {item.end - item.start < 100 ? Array.from({ length: item.end - item.start + 1 }, (_, index) => number(item.start + index, true)) :
            <PaginationJump start={item.start} end={item.end} label={copy.jump} go={copy.go} getHref={getHref} onGo={choose} />}
        </div>
      </details>)}
    {more && <span className="hw-pagination-ellipsis" aria-hidden="true">…</span>}
    {arrow(1, copy.next)}
  </nav>;
}
