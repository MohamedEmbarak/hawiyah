'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { Option } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, isDisabled, setOwnValidity, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent } from '@hawiyah/core/internal';
import { cx, Field, isDecorated, text, useControlRef, useFieldControl, useFieldValueRef, validity } from './shared.js';
import type { FieldAppearance, FieldDecoration } from './shared.js';
import { useFormReset } from './expanded-shared.js';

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
