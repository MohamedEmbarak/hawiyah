'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatIdentifier, getIdentifierViolation, normalizeIdentifier } from '@hawiyah/core';
import { getIdentifierInputMode, hasText, resolveIdentifierFormat, rewriteInputText } from '@hawiyah/core/internal';
import type { IdentifierFormat } from '@hawiyah/core';
import type { TextFieldProps } from './forms.js';
import { useFieldFocus, useFormReset } from './expanded-shared.js';
import { assignRef, ControlField, cx, InputControl, text, useControllable, useFieldControl } from './shared.js';
import type { FieldName } from './shared.js';

export type { IdentifierFormat, IdentifierFormatRule } from '@hawiyah/core';
/** The component writes the omitted attributes: the format decides them, and a maxlength would cut a pasted text. */
type FixedAttributes = 'size' | 'variant' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'dir' | 'inputMode' | 'spellCheck' | 'autoCapitalize' | 'maxLength' | 'minLength' | 'pattern' | 'min' | 'max' | 'step';
interface IdentifierFieldBaseProps extends Omit<TextFieldProps, FixedAttributes | 'label'> {
  /** The canonical identifier: Latin digits, upper-case letters, no separators. It can be incomplete or invalid. */
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  /** The name of a packaged format ('iban', 'national-id', 'residency' or 'commercial-registration'), or a rule with length, prefix, characters and groups.
   * It checks how the value is written, never that it was issued. */
  format: IdentifierFormat;
  /** Shown once focus left the field with a value that does not have the format, or after a failed submission. */
  invalidMessage: string;
}
/** The input is named by `label` (or aria-label / aria-labelledby). */
export type IdentifierFieldProps = IdentifierFieldBaseProps & FieldName;

/** An identity, registration or account number of a known format. */
export function IdentifierField({ value, defaultValue = '', onValueChange, format, invalidMessage, label, hint, error, name, ref, className, onInvalid, onCompositionStart, onCompositionEnd, ...props }: IdentifierFieldProps) {
  const input = useRef<HTMLInputElement | null>(null); const field = useFieldControl(props, input); const composing = useRef(false);
  const caption = hasText(label) ? label : hasText(props['aria-label']) || hasText(field['aria-labelledby']) ? undefined : text('IdentifierField', 'label', label);
  const message = text('IdentifierField', 'invalidMessage', invalidMessage);
  const normalize = (typed: string) => normalizeIdentifier(typed, format);
  const initial = normalize(defaultValue); const [held, hold] = useControllable(value, initial, onValueChange); const current = normalize(held);
  const violation = getIdentifierViolation(current, format);
  // What is shown follows from texts alone, so a format object written inline in the render changes nothing.
  const [draft, setDraft] = useState<string>(); const [editing, setEditing] = useState(false);
  const shown = draft !== undefined && normalize(draft) === current ? draft : editing ? current : formatIdentifier(current, format);
  const [committed, commit] = useState(false); const [failed, setFailed] = useState(false);
  const reported = violation !== '' && (committed || failed); const typed = useRef(current);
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
    enter: () => { if (props.readOnly) return; if (!composing.current) rewriteInputText(input.current!, normalize); setEditing(true); },
    leave: () => { setEditing(false); if (!props.readOnly) commit(violation !== ''); },
  });
  useFormReset(input, () => { if (initial !== current) hold(initial); setDraft(undefined); commit(false); setFailed(false); });
  // The reader did not commit a value that the application gives.
  useLayoutEffect(() => { if (typed.current !== current) { typed.current = current; commit(false); } }, [current]);
  useEffect(() => { input.current?.setCustomValidity(violation ? message ?? ' ' : ''); }, [violation, message]);
  useEffect(() => { if (failed && input.current?.validity.valid) setFailed(false); });
  return <ControlField label={caption} hint={hint} error={error || (reported ? message : undefined)} errorRole={error ? undefined : 'alert'} required={props.required} controlId={props.id}>
    <InputControl {...props} ref={node => { input.current = node; assignRef(ref, node); }} className={cx('hw-identifier-field', className)} type="text" dir="ltr" inputMode={mode} spellCheck={false} autoCapitalize={mode === 'text' ? 'characters' : 'off'}
      name={grouped ? undefined : name} value={shown} aria-invalid={props['aria-invalid'] ?? (reported || failed ? true : undefined)}
      onChange={event => type(event.currentTarget)} onInvalid={event => { onInvalid?.(event); setFailed(true); }}
      onCompositionStart={event => { onCompositionStart?.(event); composing.current = true; }} onCompositionEnd={event => { onCompositionEnd?.(event); composing.current = false; type(event.currentTarget); }} />
    {grouped && name && <input type="hidden" name={name} form={props.form} disabled={props.disabled} value={current} />}
  </ControlField>;
}
