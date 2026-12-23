'use client';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, SubmitEvent } from 'react';
import type { AppliedFilterItem } from '@hawiyah/core';
import { closeFilterPanel, hasText, observeFilterPanel, prepareAppliedFilterFocus, prepareFilterClearFocus } from '@hawiyah/core/internal';
import { Chip } from './chip.js';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { assignRef, cx, focusSummary, rootLabel, text, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';

export type { AppliedFilterItem } from '@hawiyah/core';

/** The open state of an element that may show it before React renders: the browser opens details by itself (find in page),
 * and after an invalid event it looks at once for a control it can focus. `follow` writes the state to the element and
 * reports it. It reads the layout too: until then Safari cannot focus a control in what has just been opened. When the
 * application keeps its value, the element shows that value again after the render. */
function useDisclosure<T extends HTMLElement>(controlled: boolean | undefined, defaultOpen: boolean, onOpenChange: ((open: boolean) => void) | undefined, write: (element: T, open: boolean) => void) {
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const latest = useRef({ open, write }); latest.current = { open, write };
  const [followed, setFollowed] = useState<{ element: T } | undefined>(undefined);
  useEffect(() => { if (followed) latest.current.write(followed.element, latest.current.open); }, [followed]);
  return { open, setOpen, follow: (element: T, next: boolean) => { write(element, next); element.getBoundingClientRect(); setOpen(next); setFollowed({ element }); } };
}

interface FilterPanelBaseProps extends Omit<ComponentPropsWithRef<'form'>, 'action' | 'method'> {
  /** Text of the toggle, shown below 48rem. */
  filterLabel?: string;
  /** Text of the submit button. */
  applyLabel?: string;
  /** Address of the native submission, used while `onApply` is not given. */
  action?: string;
  method?: 'get' | 'post';
  /** Whether the content shows below 48rem. From 48rem it always shows. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The form was submitted. Receives its data; the native submission is prevented while this is given. */
  onApply?: (data: FormData) => void;
}
/** `getActiveMessage` is the text shown in the toggle while `activeCount` is above 0. */
type ActiveCount = { activeCount?: number; getActiveMessage?: string | ((count: number) => string) };
/** `clearLabel` names the button rendered with `onClear`. */
type ClearAction = { onClear?: () => void; clearLabel?: string };
/** Named by `label`, or by an aria-label / aria-labelledby prop. */
export type FilterPanelProps = FilterPanelBaseProps & RootName & ActiveCount & ClearAction;
/** A native form around the filters of a list. It must not be placed inside another form. The application supplies the
 * controls and does the filtering. `onClear` clears nothing by itself: the defaults of the form may be filters that are
 * applied already, so the application resets its own state. */
export function FilterPanel({ label, filterLabel, activeCount = 0, getActiveMessage, applyLabel, clearLabel, action, method = 'get', open: controlled, defaultOpen = false, onOpenChange, onApply, onClear, onSubmit, onInvalidCapture, children, className, ...props }: FilterPanelProps) {
  const generated = useId();
  const { open, setOpen, follow } = useDisclosure<HTMLFormElement>(controlled, defaultOpen, onOpenChange, (form, next) => { form.dataset.open = String(next); });
  const contentId = `${props.id ?? `hw-filter-panel-${generated}`}-content`;
  const active = activeCount > 0 ? text('FilterPanel', 'getActiveMessage', getActiveMessage, 'activeCount is above 0')?.(activeCount) : undefined;
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    onSubmit?.(event);
    const form = event.currentTarget;
    // React also hands over the submission of a form that a control renders through a portal.
    if (!onApply || event.target !== form || event.isDefaultPrevented()) return;
    event.preventDefault();
    const data = new FormData(form);
    closeFilterPanel(form, () => setOpen(false));
    onApply(data);
  };
  // The window became narrower while a control of a closed panel had focus.
  const content = useRef<HTMLDivElement>(null), reveal = useRef(follow); reveal.current = follow;
  useEffect(() => {
    const form = content.current!.parentElement as HTMLFormElement, observer = observeFilterPanel(form, () => reveal.current(form, true));
    return () => observer.destroy();
  }, []);
  const cleared = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => { if (!onClear) { cleared.current?.(); cleared.current = undefined; } }, [onClear]);
  return <form {...props} className={cx('hw-filter-panel', className)} action={action} method={method} aria-label={rootLabel('FilterPanel', props, label)} data-open={open} onSubmit={submit}
    onInvalidCapture={event => { onInvalidCapture?.(event); if (event.currentTarget.dataset.open !== 'true') follow(event.currentTarget, true); }}>
    <Button variant="outline" className="hw-filter-panel-toggle" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(held => !held)}><Icon name="filter-horizontal" />{text('FilterPanel', 'filterLabel', filterLabel)}{active && <> <span className="hw-filter-panel-count">{active}</span></>}</Button>
    <div ref={content} className="hw-filter-panel-content" id={contentId}>
      {children}
      <div className="hw-filter-panel-actions">
        <Button type="submit">{text('FilterPanel', 'applyLabel', applyLabel)}</Button>
        {onClear && <Button variant="ghost" onClick={event => { cleared.current = prepareFilterClearFocus(event.currentTarget); onClear(); }}>{text('FilterPanel', 'clearLabel', clearLabel, 'onClear is given')}</Button>}
      </div>
    </div>
  </form>;
}

export interface FilterGroupProps extends Omit<ComponentPropsWithRef<'details'>, 'open'> {
  /** Text of the summary. */
  label: string;
  open?: boolean;
  /** Open by default. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
/** A native disclosure around the controls of one filter: a group that `label` names, unless an aria-label or
 * aria-labelledby prop does. It opens when the browser reports an invalid control inside it. */
export function FilterGroup({ label, open: controlled, defaultOpen = true, onOpenChange, onToggle, onInvalidCapture, children, className, ref, ...props }: FilterGroupProps) {
  const generated = useId(), labelId = `${props.id ?? `hw-filter-group-${generated}`}-label`;
  const { open, setOpen, follow } = useDisclosure<HTMLDetailsElement>(controlled, defaultOpen, onOpenChange, (details, next) => { if (details.open !== next) details.open = next; });
  const [, assign] = useRootRef(ref, focusSummary);
  return <details {...props} ref={assign} className={cx('hw-filter-group', className)} aria-labelledby={props['aria-labelledby'] ?? (hasText(props['aria-label']) || !hasText(label) ? undefined : labelId)} open={open}
    onToggle={event => { onToggle?.(event); const details = event.currentTarget; if (details.open !== open) follow(details, details.open); }}
    onInvalidCapture={event => { onInvalidCapture?.(event); if (!event.currentTarget.open) follow(event.currentTarget, true); }}>
    <summary className="hw-filter-group-summary" id={labelId} onClick={event => { event.preventDefault(); setOpen(held => !held); }}>{text('FilterGroup', 'label', label)}</summary>
    <div className="hw-filter-group-content">{children}</div>
  </details>;
}

interface AppliedFiltersBaseProps<Item extends AppliedFilterItem> extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'role'> { items: readonly Item[] }
/** Named by `label`, or by an aria-label / aria-labelledby prop. `getRemoveLabel` names the button rendered in each chip with `onRemove`. */
export type AppliedFiltersProps<Item extends AppliedFilterItem = AppliedFilterItem> = AppliedFiltersBaseProps<Item> & RootName & { onRemove?: (id: string) => void; getRemoveLabel?: string | ((item: Item) => string) };
/** The filters in use, as chips; nothing is rendered without items. The application removes the item. When that removes the
 * button that had focus, focus goes to the next chip, else the previous one, else the toggle of the nearest FilterPanel
 * while it is displayed, else the first control of that panel. */
export function AppliedFilters<Item extends AppliedFilterItem = AppliedFilterItem>({ items, label, getRemoveLabel, onRemove, className, ref: forwarded, ...props }: AppliedFiltersProps<Item>) {
  const root = useRef<HTMLDivElement | null>(null);
  const ref = useCallback((node: HTMLDivElement | null) => { root.current = node; if (typeof forwarded === 'function') return forwarded(node); assignRef(forwarded, node); }, [forwarded]);
  const pending = useRef<{ id: string; focus: () => void } | undefined>(undefined);
  useLayoutEffect(() => {
    const removal = pending.current;
    if (removal && !items.some(item => item.id === removal.id)) { pending.current = undefined; removal.focus(); }
  });
  // The application may remove the whole list with its last item. The cleanup runs before React detaches the node, hence the microtask.
  useLayoutEffect(() => () => { const removal = pending.current; if (removal) queueMicrotask(removal.focus); }, []);
  if (!items.length) return null;
  const removeLabel = onRemove ? text('AppliedFilters', 'getRemoveLabel', getRemoveLabel, 'onRemove is given') : undefined;
  return <div {...props} ref={ref} className={cx('hw-applied-filters', className)} role="group" aria-label={rootLabel('AppliedFilters', props, label)}>
    <ul role="list">{items.map(item => <li key={item.id}>{onRemove
      ? <Chip removeLabel={removeLabel?.(item) ?? ''} onRemove={() => { if (root.current) pending.current = { id: item.id, focus: prepareAppliedFilterFocus(root.current) }; onRemove(item.id); }}>{item.label}</Chip>
      : <Chip>{item.label}</Chip>}</li>)}</ul>
  </div>;
}
