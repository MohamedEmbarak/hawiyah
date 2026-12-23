'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { getDirection } from '@hawiyah/core';
import type { ContentMount, IconName, Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow, revealInline } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { cx, rootLabel, text, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';

export interface TabItem {
  value: string;
  /** What the tab shows and is called: text, and what belongs to it, such as a count. It holds no link, button or field. */
  label: ReactNode;
  /** An icon before the label. It is decoration: the label names the tab. */
  icon?: IconName;
  content: ReactNode;
  /** The tab can be reached and is announced as unavailable. It cannot be selected. */
  disabled?: boolean;
}
interface TabsBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: Orientation;
  activationMode?: 'automatic' | 'manual';
  /** Where the tabs stand in a row that is wider than they are. `fill` shares the whole width among them. */
  align?: 'start' | 'center' | 'end' | 'fill';
  /** When the content of a panel is rendered. The panels themselves are always there. */
  mount?: ContentMount;
  /** What stands at the end of the row, such as a button. It is not part of the tab list. */
  actions?: ReactNode;
}
/** With the default `overflow="menu"`, `overflowLabel` names the overflow disclosure. `label`, aria-label or aria-labelledby name the tablist. */
export type TabsProps = TabsBaseProps & RootName & { overflow?: 'menu' | 'scroll'; overflowLabel?: string };
/** What a tab shows, in the row and in the menu. */
const labelOf = ({ icon, label }: TabItem) => icon ? <><Icon name={icon} size="sm" /><span className="hw-tab-label">{label}</span></> : label;
export function Tabs({ items, value, defaultValue, onValueChange, label, orientation = 'horizontal', activationMode = 'automatic', overflow = 'menu', overflowLabel, align = 'start', mount = 'all', actions, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, className, ref, ...props }: TabsProps) {
  const id = useId();
  const [selected, select] = useControllable(value, defaultValue ?? items.find(item => !item.disabled)?.value ?? '', onValueChange);
  const [focused, setFocused] = useState<string | undefined>();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const bar = useRef<HTMLDivElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [hidden, setHidden] = useState<readonly number[]>([]);
  /** The last answer of the observer, which an effect can need before it is rendered. */
  const measured = useRef<readonly number[]>([]);
  const observer = useRef<ReturnType<typeof observeTabOverflow> | undefined>(undefined);
  const latest = useRef({items, overflow, orientation}); latest.current = {items, overflow, orientation};
  const pendingFocus = useRef<{kind: 'summary' | 'tab' | 'menu'; value?: string} | undefined>(undefined);
  const active = items.find(item => item.value === selected && !item.disabled)?.value ?? items.find(item => !item.disabled)?.value;
  const inRow = items.filter((_, index) => !hidden.includes(index));
  // Tab enters the list at the selected tab. While the focus is in the list, its place is the tab that has it, also an unavailable one.
  const focusValue = (inRow.find(item => item.value === focused) ?? inRow.find(item => item.value === active) ?? inRow.find(item => !item.disabled))?.value;
  const [visited, setVisited] = useState<readonly string[]>(active === undefined ? [] : [active]);
  if (active !== undefined && !visited.includes(active)) setVisited([...visited, active]);
  const isMounted = (item: TabItem) => mount === 'all' || item.value === active || mount === 'visited' && visited.includes(item.value);
  const close = () => { if (disclosure.current) disclosure.current.open = false; };
  useEffect(() => {
    const node = bar.current; if (!node) return;
    observer.current = observeTabOverflow(node,
      () => latest.current.items.map(item => buttons.current.get(item.value)!).filter(Boolean),
      () => latest.current.overflow === 'menu' && latest.current.orientation === 'horizontal',
      next => {
        const focusedElement = node.ownerDocument.activeElement;
        const menuValue = (focusedElement as HTMLElement | null)?.dataset.hwOverflowValue;
        const itemIndex = latest.current.items.findIndex(item => item.value === menuValue);
        if (menuValue !== undefined && itemIndex >= 0 && next.includes(itemIndex)) pendingFocus.current = {kind:'menu',value:menuValue};
        else {
          if (menuValue !== undefined && itemIndex >= 0) pendingFocus.current = {kind:'tab',value:menuValue};
          else if (next.some(index => buttons.current.get(latest.current.items[index]?.value ?? '') === focusedElement)) pendingFocus.current = {kind:'summary'};
          else if (disclosure.current?.contains(focusedElement)) pendingFocus.current = {kind:next.length ? 'summary' : 'tab'};
          close();
        }
        measured.current = next; setHidden(next);
      });
    const outside = (event: Event) => { if (!node.contains(event.target as Node)) close(); };
    node.ownerDocument.addEventListener('click', outside);
    return () => { observer.current?.destroy(); node.ownerDocument.removeEventListener('click', outside); };
  }, []);
  useEffect(() => { observer.current?.refresh(); const focusedElement = bar.current?.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && bar.current?.contains(focusedElement)) disclosure.current?.querySelector('summary')?.focus(); }, [items, overflow, orientation]);
  useEffect(() => { close(); }, [active]);
  /** Brings a tab into view where the row scrolls. While tabs stand in the menu, all others are in view. */
  const reveal = (item: string | undefined, smooth: boolean) => { const tab = item === undefined ? undefined : buttons.current.get(item); if (tab && orientation === 'horizontal' && !measured.current.length) revealInline(tab.parentElement!, tab, { smooth }); };
  const revealed = useRef<string | undefined>(undefined);
  useEffect(() => { reveal(active, revealed.current !== undefined && revealed.current !== active); revealed.current = active; }, [active, hidden, orientation]);
  useEffect(() => {
    const destination = pendingFocus.current; pendingFocus.current = undefined;
    if (destination?.kind === 'summary') disclosure.current?.querySelector('summary')?.focus();
    else if (destination?.kind === 'tab' && (destination.value ?? focusValue)) buttons.current.get(destination.value ?? focusValue!)?.focus();
    else if (destination?.kind === 'menu') [...(disclosure.current?.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === destination.value)?.focus();
  }, [hidden, focusValue]);
  // While no tab in the row can be chosen, the button of the menu is what the reader reaches.
  const [, assign] = useRootRef(ref, (_root, options) => (focusValue === undefined ? disclosure.current?.querySelector('summary') : buttons.current.get(focusValue))?.focus(options));
  return <div {...props} ref={assign} className={cx('hw-tabs', className)} data-orientation={orientation === 'vertical' ? 'vertical' : undefined} data-align={align === 'start' ? undefined : align}>
    <div className="hw-tab-bar" ref={bar} data-hw-overflow={overflow} data-orientation={orientation} data-truncated={hidden.length ? 'true' : undefined}>
    <div className="hw-tab-list" data-hw-overflow={overflow} role="tablist" aria-label={rootLabel('Tabs', { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }, label)} aria-labelledby={ariaLabelledby} aria-orientation={orientation} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(undefined); }}>
      {items.map((item, index) => <button key={item.value} type="button" role="tab" className="hw-tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === item.value} aria-hidden={hidden.includes(index) || undefined} data-hw-overflow-hidden={hidden.includes(index) || undefined} tabIndex={!hidden.includes(index) && focusValue === item.value ? 0 : -1} aria-disabled={item.disabled || undefined}
        ref={node => { if (node) buttons.current.set(item.value, node); else buttons.current.delete(item.value); }}
        onFocus={() => setFocused(item.value)} onClick={() => { if (!item.disabled) select(item.value); }}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
          const keys = orientation === 'vertical' ? ['ArrowDown', 'ArrowUp', 'Home', 'End'] : ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          event.preventDefault();
          const next = items[getNextEnabledIndex(index, event.key, items.map((_, i) => ({disabled: hidden.includes(i)})), getDirection(event.currentTarget), orientation)];
          if (!next) return;
          setFocused(next.value);
          buttons.current.get(next.value)?.focus(); reveal(next.value, true);
          if (activationMode === 'automatic' && !next.disabled) select(next.value);
        }}>{labelOf(item)}</button>)}
    </div>
    <details ref={disclosure} className="hw-tabs-overflow" hidden={!hidden.length} onKeyDown={event => { if (event.key === 'Escape' && event.currentTarget.open) { event.preventDefault(); close(); event.currentTarget.querySelector('summary')?.focus(); } }}>
      <summary className="hw-tab-overflow-trigger" aria-label={overflow === 'menu' ? text('Tabs', 'overflowLabel', overflowLabel, "overflow is 'menu'") : overflowLabel || undefined} data-active={hidden.some(index => items[index]?.value === active) || undefined}>…</summary>
      <div className="hw-tab-overflow-menu">{hidden.map(index => { const item = items[index]; return item && <button key={item.value} type="button" className="hw-tab-overflow-item" data-hw-overflow-value={item.value} aria-disabled={item.disabled || undefined} aria-pressed={item.value === active} onClick={() => { if (item.disabled) return; select(item.value); close(); disclosure.current?.querySelector('summary')?.focus(); }}>{labelOf(item)}</button>; })}</div>
    </details>
    </div>
    {actions && <div className="hw-tab-actions">{actions}</div>}
    {items.map((item, index) => <section key={item.value} className="hw-tab-panel" id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== item.value}>{isMounted(item) ? item.content : null}</section>)}
  </div>;
}
