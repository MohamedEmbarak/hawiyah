'use client';
import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefObject } from 'react';
import { getDirection } from '@hawiyah/core';
import type { HeadingLevel, Option, Orientation } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, getNextEnabledIndex, isDisabled, observeTabOverflow, restoreFocusAfterClose, setOwnValidity, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent } from '@hawiyah/core/internal';
import { assignRef, cx, Field, headingTag, isDecorated, rootLabel, text, useControllable, useControlRef, useFieldControl, useFieldValueRef, validity } from './shared.js';
import type { FieldAppearance, FieldDecoration, RootName } from './shared.js';
import { Button } from './forms.js';
import { useFormReset } from './expanded-shared.js';

export interface TabItem { value: string; label: ReactNode; content: ReactNode; disabled?: boolean }
interface TabsBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: Orientation;
  activationMode?: 'automatic' | 'manual';
}
/** With the default `overflow="menu"`, `overflowLabel` names the overflow disclosure. `label`, aria-label or aria-labelledby name the tablist. */
export type TabsProps = TabsBaseProps & RootName & ({ overflow: 'scroll'; overflowLabel?: string } | { overflow?: 'menu' | 'scroll'; overflowLabel: string });
export function Tabs({ items, value, defaultValue, onValueChange, label, orientation = 'horizontal', activationMode = 'automatic', overflow = 'menu', overflowLabel, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, className, ...props }: TabsProps) {
  const id = useId();
  const [selected, select] = useControllable(value, defaultValue ?? items.find(item => !item.disabled)?.value ?? '', onValueChange);
  const [focused, setFocused] = useState<string | undefined>();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const bar = useRef<HTMLDivElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [hidden, setHidden] = useState<number[]>([]);
  const observer = useRef<ReturnType<typeof observeTabOverflow> | undefined>(undefined);
  const latest = useRef({items, overflow, orientation}); latest.current = {items, overflow, orientation};
  const pendingFocus = useRef<{kind: 'summary' | 'tab' | 'menu'; value?: string} | undefined>(undefined);
  const active = items.find(item => item.value === selected && !item.disabled)?.value ?? items.find(item => !item.disabled)?.value;
  const visible = items.filter((item, index) => !hidden.includes(index) && !item.disabled);
  const focusValue = visible.find(item => item.value === focused)?.value ?? visible.find(item => item.value === active)?.value ?? visible[0]?.value;
  const close = () => { if (disclosure.current) disclosure.current.open = false; };
  useEffect(() => {
    const node = bar.current; if (!node) return;
    observer.current = observeTabOverflow({container: node,
      tabs: () => latest.current.items.map(item => buttons.current.get(item.value)!).filter(Boolean),
      enabled: () => latest.current.overflow === 'menu' && latest.current.orientation === 'horizontal',
      onChange: next => {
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
        setHidden(next);
      }});
    const outside = (event: Event) => { if (!node.contains(event.target as Node)) close(); };
    node.ownerDocument.addEventListener('click', outside);
    return () => { observer.current?.destroy(); node.ownerDocument.removeEventListener('click', outside); };
  }, []);
  useEffect(() => { observer.current?.refresh(); const focusedElement = bar.current?.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && bar.current?.contains(focusedElement)) disclosure.current?.querySelector('summary')?.focus(); }, [items, overflow, orientation]);
  useEffect(() => { close(); }, [active]);
  useEffect(() => {
    const destination = pendingFocus.current; pendingFocus.current = undefined;
    if (destination?.kind === 'summary') disclosure.current?.querySelector('summary')?.focus();
    else if (destination?.kind === 'tab' && (destination.value ?? focusValue)) buttons.current.get(destination.value ?? focusValue!)?.focus();
    else if (destination?.kind === 'menu') [...(disclosure.current?.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === destination.value)?.focus();
  }, [hidden, focusValue]);
  return <div {...props} className={cx('hw-tabs', className)}>
    <div className="hw-tab-bar" ref={bar} data-hw-overflow={overflow} data-orientation={orientation}>
    <div className="hw-tab-list" data-hw-overflow={overflow} role="tablist" aria-label={rootLabel('Tabs', { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }, label)} aria-labelledby={ariaLabelledby} aria-orientation={orientation} aria-hidden={hidden.length === items.length || undefined}>
      {items.map((item, index) => <button key={item.value} type="button" role="tab" className="hw-tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === item.value} aria-hidden={hidden.includes(index) || undefined} data-hw-overflow-hidden={hidden.includes(index) || undefined} tabIndex={!hidden.includes(index) && focusValue === item.value ? 0 : -1} disabled={item.disabled}
        ref={node => { if (node) buttons.current.set(item.value, node); else buttons.current.delete(item.value); }}
        onFocus={() => setFocused(item.value)} onClick={() => { if (!item.disabled) select(item.value); }}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
          const keys = orientation === 'vertical' ? ['ArrowDown', 'ArrowUp', 'Home', 'End'] : ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          event.preventDefault();
          const next = items[getNextEnabledIndex(index, event.key, items.map((candidate, i) => ({disabled: candidate.disabled || hidden.includes(i)})), getDirection(event.currentTarget), orientation)];
          if (!next) return;
          setFocused(next.value);
          buttons.current.get(next.value)?.focus();
          if (activationMode === 'automatic') select(next.value);
        }}>{item.label}</button>)}
    </div>
    <details ref={disclosure} className="hw-tabs-overflow" hidden={!hidden.length} onKeyDown={event => { if (event.key === 'Escape' && event.currentTarget.open) { event.preventDefault(); close(); event.currentTarget.querySelector('summary')?.focus(); } }}>
      <summary className="hw-tab-overflow-trigger" aria-label={overflow === 'menu' ? text('Tabs', 'overflowLabel', overflowLabel, "overflow is 'menu'") : undefined} data-active={hidden.some(index => items[index]?.value === active) || undefined}>…</summary>
      <div className="hw-tab-overflow-menu">{hidden.map(index => { const item = items[index]; return item && <button key={item.value} type="button" className="hw-tab-overflow-item" data-hw-overflow-value={item.value} disabled={item.disabled} aria-pressed={item.value === active} onClick={() => { if (item.disabled) return; select(item.value); close(); disclosure.current?.querySelector('summary')?.focus(); }}>{item.label}</button>; })}</div>
    </details>
    </div>
    {items.map((item, index) => <section key={item.value} className="hw-tab-panel" id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== item.value}>{item.content}</section>)}
  </div>;
}

export interface DialogProps extends Omit<ComponentPropsWithRef<'dialog'>, 'open' | 'children' | 'title'> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  trigger?: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
  children?: ReactNode | ((context: { close: () => void }) => ReactNode);
  footer?: ReactNode | ((context: { close: () => void }) => ReactNode);
  closeOnBackdrop?: boolean;
  /** Name of the header close button, which is always rendered. */
  closeLabel: string;
  /** Level of the title, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  /** The element inside the dialog that takes focus on every opening. It wins over `autoFocus` on a control of the
   * content; without either, the browser focuses the first control, which is the close button. */
  initialFocus?: RefObject<HTMLElement | null>;
}
/** React answers `autoFocus` with a call to `focus()` when the control mounts, which has no effect inside a closed
 * dialog, and writes no autofocus attribute that the browser could follow later. `watch` notes that call: it runs in the
 * ref of the dialog's first child, before the content after it mounts, and the layout effect ends it in the same commit. */
function useAutoFocus() {
  const target = useRef<HTMLElement | null>(null); const known = useRef(new WeakSet<Element>()); const watched = useRef<HTMLElement[]>([]);
  useLayoutEffect(() => { for (const control of watched.current.splice(0)) delete (control as Partial<HTMLElement>).focus; });
  const watch = (dialog: HTMLElement | null | undefined) => {
    if (!dialog || dialog.hasAttribute('open')) return;
    for (const control of dialog.querySelectorAll<HTMLElement>('button, input, select, textarea')) {
      if (known.current.has(control)) continue;
      known.current.add(control); watched.current.push(control);
      control.focus = () => { target.current = control; };
    }
  };
  return { target, watch };
}
/** The attribute makes the browser choose `target` in its own focusing steps, so focus does not visit the close button first. */
function showModal(dialog: HTMLDialogElement, target: HTMLElement | null | undefined) {
  const inside = target && dialog.contains(target) ? target : undefined; const mark = inside && !inside.hasAttribute('autofocus');
  if (mark) inside.setAttribute('autofocus', '');
  try { dialog.showModal(); } finally { if (mark) inside.removeAttribute('autofocus'); }
  if (inside && dialog.ownerDocument.activeElement !== inside) inside.focus();
}
export function Dialog({ open: controlled, defaultOpen = false, onOpenChange, title, description, trigger, children, footer, closeOnBackdrop = true, closeLabel, headingLevel, initialFocus, ref, className, onCancel, onClose, onClick, onPointerDown, onPointerCancel, ...props }: DialogProps) {
  const Heading = headingTag(headingLevel, 2);
  const id = useId();
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const [nativeCloseVersion, setNativeCloseVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  // The activated trigger. Safari does not focus a button that is clicked, so the browser has nothing to return to.
  const opener = useRef<HTMLElement | null>(null);
  const backdropStarted = useRef(false);
  const autoFocus = useAutoFocus();
  const returnFocus = (node: HTMLDialogElement) => {
    restoreFocusAfterClose(node, opener.current ?? previousFocus.current, previousFocus.current);
    opener.current = null;
  };
  const close = () => { backdropStarted.current = false; setOpen(false); };
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      backdropStarted.current = false;
      previousFocus.current = node.ownerDocument.activeElement as HTMLElement | null;
      showModal(node, initialFocus?.current ?? autoFocus.target.current);
    } else if (!open && node.open) {
      backdropStarted.current = false;
      node.close();
      returnFocus(node);
    }
  }, [open, nativeCloseVersion]);
  useEffect(() => {
    const node = dialog.current;
    return () => {
      if (node?.open) {
        node.close();
        returnFocus(node);
      }
    };
  }, []);
  const context = { close };
  return <>
    {trigger && cloneElement(trigger, { onClick: event => { trigger.props.onClick?.(event); if (!event.defaultPrevented) { opener.current = event.currentTarget; setOpen(true); } }, 'aria-haspopup': 'dialog' })}
    <dialog {...props} ref={node => { dialog.current = node; assignRef(ref, node); }} className={cx('hw-dialog', className)} aria-labelledby={props['aria-labelledby'] ?? `${id}-title`} aria-describedby={props['aria-describedby'] ?? (description ? `${id}-description` : undefined)}
      onCancel={event => { backdropStarted.current = false; onCancel?.(event); if (!event.defaultPrevented) { event.preventDefault(); close(); } }}
      onClose={event => {
        backdropStarted.current = false;
        onClose?.(event);
        if (open && !event.currentTarget.open) {
          returnFocus(event.currentTarget);
          close();
          if (controlled !== undefined) setNativeCloseVersion(version => version + 1);
        }
      }}
      onPointerDown={event => {
        onPointerDown?.(event);
        const bounds = event.currentTarget.getBoundingClientRect();
        backdropStarted.current = !event.defaultPrevented && event.button === 0 && event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      }}
      onPointerCancel={event => { backdropStarted.current = false; onPointerCancel?.(event); }}
      onClick={event => {
        const started = backdropStarted.current;
        backdropStarted.current = false;
        onClick?.(event);
        if (event.defaultPrevented || !closeOnBackdrop || !started || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      }}>
      <header className="hw-dialog-header" ref={header => autoFocus.watch(header?.parentElement)}><Heading id={`${id}-title`}>{title}</Heading><Button variant="ghost" aria-label={text('Dialog', 'closeLabel', closeLabel)} onClick={close}><span className="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true" /></Button></header>
      <div className="hw-dialog-body">{description && <p id={`${id}-description`}>{description}</p>}{typeof children === 'function' ? children(context) : children}</div>
      {footer && <footer className="hw-dialog-footer">{typeof footer === 'function' ? footer(context) : footer}</footer>}
    </dialog>
  </>;
}

interface ComboboxBaseProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'size' | 'children' | 'required'>, FieldDecoration, FieldAppearance {
  options: readonly Option[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, option?: Option) => void;
  /** Called with the text for every input event the component accepted; not for selections, resets or application writes. */
  onQueryChange?: (query: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown in the list when nothing matches. */
  emptyMessage: string;
  /** Live-region announcement of the number of matches. */
  getResultsMessage: (count: number) => string;
}
/** `requiredMessage` is the custom validity message of a required combobox without a selected option. */
export type ComboboxProps = ComboboxBaseProps & ({ required?: false; requiredMessage?: string } | { required?: boolean; requiredMessage: string });
function ComboboxControl({ options, value, defaultValue = '', onValueChange, onQueryChange, open: controlledOpen, defaultOpen = false, onOpenChange, emptyMessage, getResultsMessage, requiredMessage, className, ref, onKeyDown, onFocus, onBlur, onClick, name, form, disabled, size = 'md', variant = 'outline', ...props }: Omit<ComboboxProps, keyof FieldDecoration>) {
  const copy = { empty: text('Combobox', 'emptyMessage', emptyMessage), results: text('Combobox', 'getResultsMessage', getResultsMessage) };
  const [input, assign] = useControlRef(ref);
  const field = useFieldControl(props, input);
  const requiredText = field.required ? text('Combobox', 'requiredMessage', requiredMessage, 'required is set') : undefined;
  const [state, setState] = useState(() => ({ ...createComboboxState(options, value ?? defaultValue), open: controlledOpen ?? defaultOpen }));
  const list = useRef<HTMLUListElement | null>(null);
  const presenceRef = useFieldValueRef(assign);
  const [ancestorDisabled, setAncestorDisabled] = useState(false);
  const blocked = () => disabled || props.readOnly || !!(input.current && isDisabled(input.current));
  const requestedValue = value ?? state.value;
  const selected = options.some(option => option.value === requestedValue && !option.disabled) ? requestedValue : '';
  const open = !disabled && !ancestorDisabled && !props.readOnly && (controlledOpen ?? state.open);
  const query = value !== undefined && state.value && state.value !== selected ? options.find(option => option.value === selected)?.label ?? '' : state.query;
  const effectiveState = { ...state, value: selected, query, open };
  const results = getComboboxOptions(effectiveState, options);
  const active = results[state.activeIndex];
  const listId = `${field.id}-listbox`;
  const statusId = `${field.id}-status`;
  const lastEmittedValue = useRef<string | undefined>(undefined);
  const latestOptions = useRef(options);
  const previousOptions = useRef(options);
  latestOptions.current = options;
  useEffect(() => {
    const element = input.current;
    if (!element) return;
    const refresh = () => setAncestorDisabled(isDisabled(element));
    const Observer = element.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer ? new Observer(refresh) : undefined;
    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.localName === 'fieldset') observer?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
    }
    refresh();
    return () => observer?.disconnect();
  }, []);
  useEffect(() => {
    if (disabled || ancestorDisabled || props.readOnly) setState(current => ({ ...current, open: false, activeIndex: -1 }));
  }, [disabled, ancestorDisabled, props.readOnly]);
  useEffect(() => {
    if (value === undefined) return;
    if (value === lastEmittedValue.current) {
      lastEmittedValue.current = undefined;
      setState(current => ({ ...current, value }));
    } else {
      setState(current => ({ ...createComboboxState(latestOptions.current, value), open: current.open }));
    }
  }, [value]);
  useEffect(() => {
    const previousLabel = previousOptions.current.find(option => option.value === selected)?.label;
    const nextLabel = options.find(option => option.value === selected)?.label;
    previousOptions.current = options;
    if (!selected || nextLabel === undefined || previousLabel === nextLabel) return;
    setState(current => current.value === selected && current.query === previousLabel
      ? { ...current, query: nextLabel, activeIndex: -1 } : current);
  }, [options, selected]);
  // A layout effect: useFieldControl reads the validity in an effect of the same render.
  useLayoutEffect(() => {
    setOwnValidity(input.current, validity('Combobox', 'requiredMessage', Boolean(field.required && !selected), requiredMessage));
  }, [field.required, selected, requiredMessage]);
  useFormReset(input, () => {
    const target = defaultValue;
    if (target !== selected) onValueChange?.(target, latestOptions.current.find(option => option.value === target));
    // Controlled: rebuilt from the prop, so the text and the hidden input show the application's value.
    setState({ ...createComboboxState(latestOptions.current, value ?? target) });
    if (open) onOpenChange?.(false);
  });
  useEffect(() => {
    if (open && state.activeIndex >= 0) input.current?.ownerDocument.getElementById(`${field.id}-option-${state.activeIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, state.activeIndex, field.id]);
  // The focus the component itself gives the input after a selection does not reopen the list.
  const refocusing = useRef(false);
  // A second change before the next render builds on the first one.
  const latest = useRef(effectiveState); latest.current = effectiveState;
  function dispatch(event: ComboboxEvent) {
    if (blocked() && event.type !== 'close' && event.type !== 'reset') return;
    const held = latest.current, next = transitionCombobox(held, event, options);
    latest.current = next; setState(next);
    if (next.value !== held.value) {
      lastEmittedValue.current = next.value;
      onValueChange?.(next.value, options.find(option => option.value === next.value));
    }
    if (next.open !== held.open) onOpenChange?.(next.open);
  }
  return <div className="hw-combobox" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dispatch({ type: 'close' }); }}>
    <input {...props} {...field} ref={presenceRef} form={form} disabled={disabled} className={cx('hw-input', className)} data-size={size} data-variant={variant} type="text" role="combobox" autoComplete="off" aria-autocomplete="list" aria-readonly={props.readOnly || undefined} aria-expanded={open} aria-controls={listId} aria-activedescendant={open && active && !active.disabled ? `${field.id}-option-${state.activeIndex}` : undefined}
      value={query} onChange={event => { if (blocked()) { event.currentTarget.value = query; return; } dispatch({ type: 'input', query: event.currentTarget.value }); onQueryChange?.(event.currentTarget.value); }}
      onFocus={event => { onFocus?.(event); if (!event.defaultPrevented && !refocusing.current) dispatch({ type: 'open' }); }} onBlur={onBlur}
      onClick={event => { onClick?.(event); if (!event.defaultPrevented && !open) dispatch({ type: 'open' }); }}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || blocked()) return;
        const key = event.key, { open, activeIndex } = latest.current;
        if (key === 'ArrowDown' || key === 'ArrowUp' || (open && (key === 'PageDown' || key === 'PageUp'))) {
          event.preventDefault();
          dispatch({ type: 'navigate', key, pageSize: getListboxPageSize(list.current) });
        } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
          // The input is editable: the caret moves, and visual focus returns from the list to the input.
          if (open && activeIndex >= 0) dispatch({ type: 'deactivate' });
        } else if (key === 'Enter') {
          // The active option, else the best match of a typed query; otherwise Enter stays with the form.
          const option = getComboboxCommitOption(latest.current, options);
          if (option) { event.preventDefault(); dispatch({ type: 'select', value: option.value }); }
        } else if (event.key === 'Escape' && open) {
          event.preventDefault(); event.stopPropagation(); dispatch({ type: 'close' });
        } else if (event.key === 'Tab') dispatch({ type: 'close' });
      }} />
    <input type="hidden" name={name} form={form} value={selected} disabled={disabled} />
    <ul ref={list} className="hw-listbox" id={listId} role="listbox" aria-label={props['aria-label']} aria-labelledby={field['aria-labelledby']} hidden={!open}>
      {results.map((option, index) => <li key={option.value} id={`${field.id}-option-${index}`} className="hw-option" role="option" aria-selected={selected === option.value} aria-disabled={option.disabled || undefined} data-active={state.activeIndex === index ? 'true' : undefined} data-state={state.activeIndex === index ? 'active' : undefined}
        onPointerDown={event => event.preventDefault()} onClick={() => { if (!option.disabled) { dispatch({ type: 'select', value: option.value }); refocusing.current = true; input.current?.focus(); refocusing.current = false; } }}>{option.label}</li>)}
      {!results.length && copy.empty && <li role="presentation" className="hw-hint">{copy.empty}</li>}
    </ul>
    <span id={statusId} className="hw-sr-only" role="status" aria-live="polite" aria-atomic="true">{open ? copy.results?.(results.length) : ''}</span>
  </div>;
}
export function Combobox(all: ComboboxProps) {
  const { label, hint, error, ...props } = all;
  const id = useId();
  if (!isDecorated(all)) return <ComboboxControl {...props} />;
  return <Field label={label} hint={hint} error={error} required={props.required} controlId={props.id ?? id}><ComboboxControl {...props} /></Field>;
}

export interface TooltipProps extends Omit<ComponentPropsWithRef<'span'>, 'children' | 'content'> {
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  content: string;
  placement?: 'top' | 'bottom' | 'start' | 'end';
  align?: 'start' | 'center' | 'end';
}
export function Tooltip({ children, content, placement = 'top', align = 'start', className, ref, onMouseEnter, onMouseLeave, onFocus, onBlur, onKeyDown, ...props }: TooltipProps) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = () => { clearTimeout(hideTimer.current); setOpen(true); };
  const hideAfterPointerTravel = () => {
    clearTimeout(hideTimer.current);
    if (!hovered.current && !focused.current) hideTimer.current = setTimeout(() => setOpen(false), 120);
  };
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    if (!open || !doc) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault(); event.stopPropagation();
      clearTimeout(hideTimer.current); setOpen(false);
    };
    doc.addEventListener('keydown', escape);
    return () => doc.removeEventListener('keydown', escape);
  }, [open]);
  return <span {...props} data-hw="tooltip" className={className} ref={node => { root.current = node; assignRef(ref, node); }}
    onMouseEnter={event => { onMouseEnter?.(event); hovered.current = true; if (!event.defaultPrevented) show(); }}
    onMouseLeave={event => { onMouseLeave?.(event); hovered.current = false; hideAfterPointerTravel(); }}
    onFocus={event => { onFocus?.(event); focused.current = true; if (!event.defaultPrevented) show(); }}
    onBlur={event => { onBlur?.(event); if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { focused.current = false; hideAfterPointerTravel(); } }}
    onKeyDown={event => { onKeyDown?.(event); if (event.key === 'Escape' && open && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); clearTimeout(hideTimer.current); setOpen(false); } }}>
    {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') })}
    <span className="hw-tooltip" role="tooltip" id={id} data-placement={placement} data-align={align} hidden={!open}>{content}</span>
  </span>;
}
