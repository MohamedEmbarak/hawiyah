'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { prepareRemovalFocus } from '@hawiyah/core';
import { isDisabled, setOwnValidity } from '@hawiyah/core/internal';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance } from './field.js';
import { Icon } from './icon.js';
import type { InputFieldProps } from './text-field.js';
import { assignRef, text, useControllable } from './shared.js';
import { useFormReset } from './expanded-shared.js';

interface TagInputBaseProps extends Omit<InputFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'required' | keyof FieldAppearance> { value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void; /** Names the remove button of a tag, `{tag}` in a string. */ getRemoveLabel?: string | ((tag: string) => string) }
/** `requiredMessage` is the custom validity message of a required tag input without tags. */
export type TagInputProps = TagInputBaseProps & { required?: boolean; requiredMessage?: string };
export function TagInput(all: TagInputProps) {
  const [decoration, { value, defaultValue = [], onValueChange, getRemoveLabel, requiredMessage, name, ref, onKeyDown, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const field = useFieldControl(decoration, props, { element: input });
  const removeLabel = text('TagInput', 'getRemoveLabel', getRemoveLabel); const requiredText = field.required ? text('TagInput', 'requiredMessage', requiredMessage, 'required is set') : undefined; const composing = useRef(false); const box = useRef<HTMLDivElement | null>(null); const restoreFocus = useRef<(() => void) | undefined>(undefined); const [query, setQuery] = useState(''); const [tags, setTags] = useControllable<readonly string[]>(value, defaultValue, next => onValueChange?.([...next]));
  useFormReset(input, () => { setTags(defaultValue); setQuery(''); });
  // A layout effect: the frame reads the validity in its effect of the same render.
  useLayoutEffect(() => { setOwnValidity(input.current, field.required && !tags.length ? requiredText ?? ' ' : ''); }, [field.required, tags.length, requiredText]);
  // Focus leaves a removed chip for the next remove button, else the previous one, else the text input.
  useLayoutEffect(() => { restoreFocus.current?.(); });
  const blocked = field.disabled || field.readOnly;
  return <FieldLayout field={field}><div className="hw-tag-input" ref={box}><ul role="list">{tags.map(tag => <li className="hw-chip" key={tag}>{tag}<button type="button" disabled={blocked} aria-label={removeLabel?.(tag) || undefined} onClick={event => { if (blocked || !input.current || isDisabled(input.current)) return; if (box.current) restoreFocus.current = prepareRemovalFocus(box.current, event.currentTarget, { item: '.hw-chip', control: 'button', fallback: input.current }); setTags(held => held.filter(item => item !== tag)); }}><Icon name="cancel-01" size="md" /></button><input type="hidden" name={name} form={props.form} value={tag} disabled={field.disabled} /></li>)}</ul><InputControl {...props} {...controlAttributes(field)} required={undefined} aria-required={field.required ? true : props['aria-required']} ref={node => { input.current = node; assignRef(ref, node); }} type="text" value={query} onChange={event => setQuery(event.currentTarget.value)} onCompositionStart={event => { composing.current = true; props.onCompositionStart?.(event); }} onCompositionEnd={event => { composing.current = false; props.onCompositionEnd?.(event); }} onKeyDown={event => { onKeyDown?.(event); if (event.defaultPrevented || blocked || isDisabled(event.currentTarget) || composing.current || event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return; const typed = event.currentTarget.value; if ((event.key === 'Enter' || event.key === ',') && typed.trim()) { event.preventDefault(); const tag = typed.trim(); setTags(held => held.includes(tag) ? held : [...held, tag]); setQuery(''); } else if (event.key === 'Backspace' && !typed && tags.length) { event.preventDefault(); setTags(held => held.slice(0, -1)); } }} /></div></FieldLayout>;
}
