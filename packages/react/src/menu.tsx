'use client';
import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { checkItemContent, createTypeahead, focusClickedTrigger, getNextEnabledIndex, isTypeaheadKey, restoreFocus } from '@hawiyah/core/internal';
import { cx, rootLabel, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';
import { usePanelInView } from './panel.js';

export interface MenuItem { value: string; label: ReactNode; disabled?: boolean; href?: string }
interface MenuBaseProps<Item extends MenuItem> extends Omit<ComponentPropsWithRef<'div'>, 'onSelect'> { items: readonly Item[]; trigger: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; onAction?: (value: string) => void; disabled?: boolean; /** The edge of the trigger that the menu lines up with. */ align?: 'start' | 'end' }
/** `label` (or an aria-label / aria-labelledby prop) names the menu element, not the root. */
export type MenuProps<Item extends MenuItem = MenuItem> = MenuBaseProps<Item> & RootName;
const triggerIn = (root: HTMLElement | null) => root?.querySelector<HTMLElement>('[aria-haspopup="menu"]');
export function Menu<Item extends MenuItem = MenuItem>({ items, label, trigger, open: controlled, defaultOpen = false, onOpenChange, onAction, disabled = false, align = 'start', 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, className, ref, onBlur, ...props }: MenuProps<Item>) {
  const id = useId(); const [root, assign] = useRootRef(ref, (node, options) => triggerIn(node)?.focus(options)); const opener = useRef<HTMLButtonElement | null>(null); const entries = useRef(new Map<number, HTMLElement>()); const first = getNextEnabledIndex(-1, 'Home', items, 'ltr', 'vertical'); const [active, setActive] = useState(first); const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const name = rootLabel('Menu', { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }, label); const typeahead = useRef(createTypeahead()); const panel = usePanelInView(open && !disabled, align);
  const close = (restore = true) => { setOpen(false); if (restore) opener.current?.focus(); };
  // The trigger takes focus before the action, so a dialog the action opens returns focus to it; an action that moves
  // focus elsewhere wins, and that focus change does not close the menu a second time.
  const acting = useRef(false); const activate = (item: MenuItem) => { acting.current = true; restoreFocus(opener.current ?? triggerIn(root.current)); try { onAction?.(item.value); } finally { acting.current = false; } close(false); };
  useEffect(() => { if (disabled && open) setOpen(false); }, [disabled, open]);
  useEffect(() => { if (!open) typeahead.current.reset(); const current = typeahead.current; return () => current.reset(); }, [open]);
  useEffect(() => { if (open) entries.current.get(active)?.focus(); }, [open, active]);
  useEffect(() => { checkItemContent('Menu', entries.current.values()); }, [items]);
  useEffect(() => { if (!open) return; const doc = root.current?.ownerDocument; const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) close(false); }; doc?.addEventListener('pointerdown', outside); return () => doc?.removeEventListener('pointerdown', outside); }, [open, setOpen]);
  const entry = (index: number) => (node: HTMLElement | null) => { if (node) entries.current.set(index, node); else entries.current.delete(index); };
  return <div {...props} className={cx('hw-menu', className)} data-align={align} ref={assign} onBlur={event => { onBlur?.(event); const next = event.relatedTarget as Node | null; if (open && !acting.current && next && !event.currentTarget.contains(next)) close(false); }}>{cloneElement(trigger, { 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': `${id}-menu`, disabled: trigger.props.disabled || disabled || undefined, onClick: event => { trigger.props.onClick?.(event); if (!event.defaultPrevented && !disabled) { opener.current = event.currentTarget; focusClickedTrigger(event.currentTarget); setActive(first); setOpen(!open); } }, onKeyDown: event => { trigger.props.onKeyDown?.(event); if (!event.defaultPrevented && !disabled && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); opener.current = event.currentTarget; setActive(getNextEnabledIndex(-1, event.key === 'ArrowUp' ? 'End' : 'Home', items, 'ltr', 'vertical')); setOpen(true); } } })}<div ref={panel} role="menu" id={`${id}-menu`} className="hw-menu-content" aria-label={ariaLabelledby ? undefined : name} aria-labelledby={ariaLabelledby} hidden={!open || disabled} onKeyDown={event => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); setActive(getNextEnabledIndex(active, event.key, items, 'ltr', 'vertical')); }
    else if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === 'Tab') close(false);
    // A link ignores Space; a menu item does not.
    else if (event.key === ' ' && !event.altKey && !event.ctrlKey && !event.metaKey && items[active]?.href) { event.preventDefault(); entries.current.get(active)?.click(); }
    else if (!event.nativeEvent.isComposing && isTypeaheadKey(event)) { const next = typeahead.current.next(event.key, items.map((_, index) => entries.current.get(index)?.textContent ?? ''), active, index => Boolean(items[index]?.disabled)); if (next >= 0) { event.preventDefault(); setActive(next); } }
  }}>
    {items.map((item, index) => item.href ? <a key={item.value} className="hw-menu-item" href={item.disabled ? undefined : item.href} role="menuitem" aria-disabled={item.disabled || undefined} tabIndex={active === index ? 0 : -1} ref={entry(index)} onFocus={() => setActive(index)} onClick={event => { if (item.disabled) { event.preventDefault(); return; } activate(item); }}>{item.label}</a> : <button key={item.value} type="button" className="hw-menu-item" role="menuitem" disabled={item.disabled} tabIndex={active === index ? 0 : -1} ref={entry(index)} onFocus={() => setActive(index)} onClick={() => activate(item)}>{item.label}</button>)}
  </div></div>;
}
