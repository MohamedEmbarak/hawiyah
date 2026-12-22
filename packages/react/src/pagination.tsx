'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { getPaginationItems } from '@hawiyah/core';
import { normalizePaginationPage, normalizePaginationTotal } from '@hawiyah/core/internal';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { assignRef, cx, rootLabel, text, useControllable, useFieldValueRef } from './shared.js';
import type { RootName } from './shared.js';

function PaginationJumpInput({start, end}: {start: number; end: number}) {
  const ref = useFieldValueRef<HTMLInputElement>(undefined);
  return <input ref={ref} className="hw-input" data-hw-jump-input="" data-hw-filled="true" form="" type="number" inputMode="numeric" required min={start} max={end} step={1} defaultValue={start} onInput={event => {
    const input = event.currentTarget;
    if(input.dataset.hwJumpTouched === 'true') {if(input.checkValidity()) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid','true');}
  }} />;
}
interface PaginationBaseProps extends Omit<ComponentPropsWithRef<'nav'>, 'onChange'> {
  page?: number; defaultPage?: number; totalPages: number; onPageChange?: (page: number) => void;
  previousLabel?: string; nextLabel?: string;
  getPageLabel?: string | ((page: number) => string); formatPage?: (page: number) => ReactNode;
  siblingCount?: number; disabled?: boolean; hideOnSinglePage?: boolean;
  getGapLabel?: string | ((start: number, end: number) => string); jumpLabel?: string; goLabel?: string;
}
export type PaginationProps = PaginationBaseProps & RootName;
export function Pagination({ page, defaultPage = 1, totalPages, onPageChange,
  label, previousLabel, nextLabel, getPageLabel, formatPage = String, siblingCount = 1,
  disabled = false, hideOnSinglePage = false, getGapLabel, jumpLabel, goLabel, className, ref, ...props
}: PaginationProps) {
  const copy = { label: rootLabel('Pagination', props, label), previous: text('Pagination', 'previousLabel', previousLabel), next: text('Pagination', 'nextLabel', nextLabel), page: text('Pagination', 'getPageLabel', getPageLabel), gap: text('Pagination', 'getGapLabel', getGapLabel), jump: text('Pagination', 'jumpLabel', jumpLabel), go: text('Pagination', 'goLabel', goLabel) };
  const total = normalizePaginationTotal(totalPages);
  const [stored, setPage] = useControllable(page, defaultPage, onPageChange);
  const current = normalizePaginationPage(stored, total), items = getPaginationItems(current, total, siblingCount);
  const root = useRef<HTMLElement | null>(null), pendingFocus = useRef<number | null>(null);
  const disabledState = useRef(disabled); disabledState.current = disabled;
  const close = (except?: HTMLDetailsElement) => root.current?.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => {if (details !== except) details.open = false;});
  const blocked = () => disabledState.current || !!root.current?.querySelector<HTMLButtonElement>(':scope > [data-hw-page]')?.matches(':disabled');
  const syncInherited = () => {
    const unavailable = blocked();
    root.current?.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
      if(unavailable) {summary.setAttribute('aria-disabled','true'); summary.tabIndex = -1;}
      else {summary.removeAttribute('aria-disabled'); summary.removeAttribute('tabindex');}
    });
    if(unavailable) close();
  };
  useEffect(() => {
    const node = root.current; if (!node) return;
    const outside = (event: Event) => {if (!node.contains(event.target as Node)) close();};
    node.ownerDocument.addEventListener('click', outside);
    const Observer = node.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer ? new Observer(syncInherited) : undefined;
    for(let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) if(ancestor.tagName === 'FIELDSET') observer?.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    syncInherited();
    return () => {node.ownerDocument.removeEventListener('click', outside);observer?.disconnect();};
  }, []);
  useLayoutEffect(() => {
    close(); syncInherited();
    if (pendingFocus.current !== null) {const requested = pendingFocus.current; pendingFocus.current = null; if(current === requested) root.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();}
  }, [current, total, disabled, siblingCount]);
  const select = (requested: number, gap?: HTMLDetailsElement | null) => {
    if (blocked() || !Number.isFinite(requested)) return;
    const next = normalizePaginationPage(requested, total);
    close();
    if (gap) {gap.querySelector<HTMLElement>('summary')?.focus(); pendingFocus.current = next !== current ? next : null;}
    setPage(held => next === normalizePaginationPage(held, total) ? held : next);
  };
  const step = (by: number) => { if (!blocked()) { close(); setPage(held => { const from = normalizePaginationPage(held, total), next = normalizePaginationPage(from + by, total); return next === from ? held : next; }); } };
  const jump = (node: HTMLElement, start: number, end: number) => {
    const input = node.querySelector<HTMLInputElement>('input');
    if(!input || blocked()) return;
    input.dataset.hwJumpTouched = 'true';
    if (input.checkValidity() && Number.isInteger(input.valueAsNumber) && input.valueAsNumber >= start && input.valueAsNumber <= end) {input.removeAttribute('aria-invalid');select(input.valueAsNumber, node.closest('details'));}
    else {input.setAttribute('aria-invalid','true');input.reportValidity();}
  };
  return <nav {...props} ref={node => {root.current = node; assignRef(ref, node);}} className={cx('hw-pagination', className)} aria-label={copy.label} data-disabled={disabled || undefined} hidden={props.hidden || hideOnSinglePage && total === 1} onClickCapture={event => {props.onClickCapture?.(event);if(blocked()) {event.preventDefault();event.stopPropagation();syncInherited();}}} onKeyDown={event => {
    props.onKeyDown?.(event);
    if(blocked() && ['Enter',' '].includes(event.key)) {event.preventDefault();syncInherited();return;}
    if (event.defaultPrevented || event.key !== 'Escape') return;
    const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
    if (details) {event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus();}
  }}>
    <button className="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-previous="" type="button" aria-label={copy.previous} disabled={disabled} aria-disabled={!disabled && current === 1 ? true : undefined} onClick={() => step(-1)} />
    {items.map(item => typeof item === 'number' ? <button key={item} className="hw-button hw-pagination-item" data-variant="ghost" data-hw-page={item} type="button" disabled={disabled} aria-label={copy.page?.(item) || undefined} aria-current={item === current ? 'page' : undefined} onClick={() => select(item)}>{formatPage(item)}</button> :
      disabled ? <span key={'gap-' + item.start} className="hw-pagination-ellipsis" aria-hidden="true">…</span> :
      <details key={'gap-' + item.start} className="hw-pagination-gap" onToggle={event => {if(blocked()) syncInherited();else if(event.currentTarget.open) close(event.currentTarget);}}>
        <summary className="hw-pagination-gap-trigger" aria-label={copy.gap?.(item.start, item.end) || undefined}>…</summary>
        <div className="hw-pagination-menu">
          {item.end - item.start < 100 ? Array.from({length: item.end - item.start + 1}, (_, index) => item.start + index).map(number => <button key={number} type="button" className="hw-button hw-pagination-item" data-variant="ghost" data-hw-page={number} aria-label={copy.page?.(number) || undefined} onClick={event => select(number, event.currentTarget.closest('details'))}>{formatPage(number)}</button>) :
          <div className="hw-pagination-jump" onKeyDown={event => {if(event.key === 'Enter') {event.preventDefault(); jump(event.currentTarget, item.start, item.end);}}}><label className="hw-label">{copy.jump}<PaginationJumpInput start={item.start} end={item.end} /></label><button type="button" className="hw-button" data-hw-jump-submit="" onClick={event => jump(event.currentTarget.parentElement!, item.start, item.end)}>{copy.go}</button></div>}
        </div>
      </details>)}
    <button className="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-next="" type="button" aria-label={copy.next} disabled={disabled} aria-disabled={!disabled && current === total ? true : undefined} onClick={() => step(1)} />
  </nav>;
}
