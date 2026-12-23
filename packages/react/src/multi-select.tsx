'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { filterOptions } from '@hawiyah/core';
import type { Option } from '@hawiyah/core';
import { observeReadonlyChoice, setOwnValidity } from '@hawiyah/core/internal';
import { GroupLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldDecoration, FieldName } from './field.js';
import { cx, ownText, text, useControllable, useRootRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';

interface MultiSelectBaseProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, Omit<FieldDecoration, 'label'> { options: readonly Option[]; value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void; name?: string; form?: string; readOnly?: boolean; /** Visible label of the filter input. */ searchLabel?: string; placeholder?: string; emptyMessage: string; /** Polite announcement of the number of options shown, after the reader filters. */ getResultsMessage?: string | ((count: number) => string); /** When given, a visible status shows this text for the number of selected options. */ getSelectedMessage?: string | ((count: number) => string) }
/** The group is named by `label` (or aria-label / aria-labelledby). `requiredMessage` is the custom validity message of a required multi-select without a selection. */
export type MultiSelectProps = MultiSelectBaseProps & FieldName & { required?: boolean; requiredMessage?: string };
export function MultiSelect(all: MultiSelectProps) {
  const [decoration, { options, value, defaultValue = [], onValueChange, name, form, searchLabel, placeholder, emptyMessage, getResultsMessage, getSelectedMessage, requiredMessage, className, ref, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const [group, assignGroup] = useRootRef(ref, (_group, options) => input.current?.focus(options)); const field = useFieldControl(decoration, props, { element: group, component: 'MultiSelect', group: true }); const { required, disabled, readOnly } = field; const searchId = `${field.id}-search`;
  const copy = { search: text('MultiSelect', 'searchLabel', searchLabel), empty: text('MultiSelect', 'emptyMessage', emptyMessage), results: text('MultiSelect', 'getResultsMessage', getResultsMessage), required: required ? text('MultiSelect', 'requiredMessage', requiredMessage, 'required is set') : undefined, selected: ownText('MultiSelect', 'getSelectedMessage', getSelectedMessage) };
  const [query, setQuery] = useState(''); const [announce, setAnnounce] = useState(false); const [resetCount, setResetCount] = useState(0); const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue, next => onValueChange?.([...next])); const available = (item: string) => options.some(option => option.value === item && !option.disabled); const allowed = selected.filter(available); const results = filterOptions(options, query);
  // The reset remounts the checkboxes, so that `checked` follows a controlled value the application kept.
  useFormReset(input, () => { setSelected(defaultValue); setQuery(''); setAnnounce(false); setResetCount(count => count + 1); });
  // A layout effect: the frame reads the validity in its effect of the same render.
  useLayoutEffect(() => { setOwnValidity(input.current, required && !disabled && !allowed.length ? copy.required ?? ' ' : ''); }, [required, disabled, allowed.length, copy.required]);
  // Read-only checkboxes stay focusable and named; the core guard blocks pointer and Space activation.
  const list = useRef<HTMLDivElement | null>(null);
  useEffect(() => { const guards = Array.from(list.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [], observeReadonlyChoice); return () => guards.forEach(guard => guard.destroy()); });
  return <GroupLayout {...props} field={field} ref={assignGroup} className={cx('hw-field hw-multi-select', className)} data-hw-readonly={readOnly || undefined}>{copy.search && <label className="hw-label" htmlFor={searchId}>{copy.search}</label>}<InputControl ref={input} id={searchId} form={form} type="search" placeholder={placeholder || undefined} aria-required={required || undefined} aria-describedby={field.describedBy} aria-invalid={field.invalid} value={query} onChange={event => { setQuery(event.currentTarget.value); setAnnounce(true); }} disabled={disabled} /><div className="hw-multi-select-options" key={resetCount} ref={list}>{results.map(option => <label className="hw-choice" key={option.value}><input className="hw-checkbox" type="checkbox" checked={allowed.includes(option.value)} disabled={disabled || option.disabled} aria-disabled={readOnly || undefined} value={option.value} onChange={event => { if (disabled || readOnly) return; const { checked } = event.currentTarget; setSelected(held => { const kept = held.filter(available); return checked ? [...kept, option.value] : kept.filter(item => item !== option.value); }); }} />{option.label}</label>)}{!results.length && copy.empty && <p className="hw-hint">{copy.empty}</p>}</div><span className="hw-sr-only" role="status" aria-live="polite" aria-atomic="true">{announce ? copy.results?.(results.length) || '' : ''}</span>{copy.selected && <p className="hw-multi-select-selected" role="status">{copy.selected(allowed.length)}</p>}{allowed.map(item => <input key={item} type="hidden" name={name} form={form} value={item} disabled={disabled} />)}</GroupLayout>;
}
