'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { formatIdentifier, getIdentifierViolation, normalizeIdentifier } from '@hawiyah/core';
import type { IdentifierFormat } from '@hawiyah/core';
import { getIdentifierInputMode, reportViolation, resolveIdentifierFormat, rewriteInputText, setOwnValidity } from '@hawiyah/core/internal';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldName } from './field.js';
import { InputBox } from './input-box.js';
import type { InputIcons } from './input-box.js';
import type { InputFieldProps } from './text-field.js';
import { useFieldFocus, useFormReset } from './expanded-shared.js';
import { assignRef, cx, text, useControllable } from './shared.js';

export type { IdentifierFormat, IdentifierFormatRule } from '@hawiyah/core';
/** The component writes the omitted attributes: the format decides them, and a maxlength would cut a pasted text. */
type FixedAttributes = 'type' | 'value' | 'defaultValue' | 'onChange' | 'dir' | 'inputMode' | 'spellCheck' | 'autoCapitalize' | 'maxLength' | 'minLength' | 'pattern' | 'min' | 'max' | 'step';
interface IdentifierFieldBaseProps extends Omit<InputFieldProps, FixedAttributes | 'label'>, InputIcons {
  /** The canonical identifier: Latin digits, upper-case letters, no separators. It can be incomplete or invalid. */
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  /** The name of a packaged format ('iban', 'national-id', 'residency' or 'commercial-registration'), or a rule with length, prefix, characters, groups and check.
   * It checks how the value is written, never that it was issued. */
  format: IdentifierFormat;
  /** Shown once focus left the field with a value that does not have the format, or after a failed submission. */
  invalidMessage: string;
}
/** The input is named by `label` (or aria-label / aria-labelledby). */
export type IdentifierFieldProps = IdentifierFieldBaseProps & FieldName;

/** An identity, registration or account number of a known format. */
export function IdentifierField(all: IdentifierFieldProps) {
  const [decoration, { value, defaultValue = '', onValueChange, format, invalidMessage, name, ref, className, onCompositionStart, onCompositionEnd, size, variant, icon: _icon, iconEnd: _iconEnd, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const composing = useRef(false);
  const frame = useFieldControl(decoration, { ...props, size, variant }, { element: input, component: 'IdentifierField' }); const { disabled, readOnly } = frame;
  const message = text('IdentifierField', 'invalidMessage', invalidMessage);
  const normalize = (typed: string) => normalizeIdentifier(typed, format);
  const initial = normalize(defaultValue); const [held, hold] = useControllable(value, initial, onValueChange); const current = normalize(held);
  const violation = getIdentifierViolation(current, format);
  // What is shown follows from texts alone, so a format object written inline in the render changes nothing.
  const [draft, setDraft] = useState<string>(); const [editing, setEditing] = useState(false);
  const shown = draft !== undefined && normalize(draft) === current ? draft : editing ? current : formatIdentifier(current, format);
  const [committed, commit] = useState(false);
  const field = violation !== '' && (committed || frame.failed) ? reportViolation(frame, message) : frame; const typed = useRef(current);
  const mode = getIdentifierInputMode(format), grouped = Boolean(resolveIdentifierFormat(format).groups?.length);
  const type = (element: HTMLInputElement) => {
    // A composed text is rewritten when its composition ends, so that the input method keeps its place.
    if (composing.current) setDraft(element.value); else { rewriteInputText(element, normalize); setDraft(undefined); }
    // A browser fills the field without focus: then the value is shown in groups at once.
    setEditing((element.getRootNode() as Document | ShadowRoot).activeElement === element);
    const next = normalize(element.value); typed.current = next;
    if (next !== current) hold(next);
    if (!getIdentifierViolation(next, format)) commit(false);
  };
  useFieldFocus(input, {
    enter: () => { if (readOnly) return; if (!composing.current) rewriteInputText(input.current!, normalize); setEditing(true); },
    leave: () => { setEditing(false); if (!readOnly) commit(violation !== ''); },
  });
  useFormReset(input, () => { if (initial !== current) hold(initial); setDraft(undefined); commit(false); });
  // The reader did not commit a value that the application gives.
  useLayoutEffect(() => { if (typed.current !== current) { typed.current = current; commit(false); } }, [current]);
  // A layout effect: the frame reads the validity in its effect of the same render.
  useLayoutEffect(() => { setOwnValidity(input.current, violation ? message ?? ' ' : ''); }, [violation, message]);
  return <FieldLayout field={field}>
    <InputBox given={all}><InputControl {...props} {...controlAttributes(field)} ref={node => { input.current = node; assignRef(ref, node); }} className={cx('hw-identifier-field', className)} type="text" dir="ltr" inputMode={mode} spellCheck={false} autoCapitalize={mode === 'text' ? 'characters' : 'off'}
      data-size={field.size} data-variant={field.variant}
      name={grouped ? undefined : name} value={shown}
      onChange={event => type(event.currentTarget)}
      onCompositionStart={event => { onCompositionStart?.(event); composing.current = true; }} onCompositionEnd={event => { onCompositionEnd?.(event); composing.current = false; type(event.currentTarget); }} /></InputBox>
    {grouped && name && <input type="hidden" name={name} form={props.form} disabled={disabled} value={current} />}
  </FieldLayout>;
}
