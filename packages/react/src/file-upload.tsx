'use client';
import { useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { assignRef, Field, InputControl } from './shared.js';
import type { FieldAppearance } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import type { TextFieldProps } from './text-field.js';

export interface FileUploadProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | keyof FieldAppearance> {
  onFilesChange?: (files: File[]) => void;
  children?: ReactNode;
}
export function FileUpload({ label, hint, error, onFilesChange, onChange, children, className, ...props }: FileUploadProps) {
  const id = useId(); const input = useRef<HTMLInputElement | null>(null); const held = useRef(0); const { ref } = props;
  // The browser empties the input on a native reset; report [] once when files were held.
  useFormReset(input, () => { if (held.current) { held.current = 0; onFilesChange?.([]); } });
  return <Field label={label} hint={hint} error={error} required={props.required} controlId={props.id ?? id} className="hw-upload">
    <InputControl {...props} ref={node => { input.current = node; assignRef(ref, node); }} className={className} type="file" onChange={event => { onChange?.(event); const files = Array.from(event.currentTarget.files ?? []); held.current = files.length; onFilesChange?.(files); }} />
    {children}
  </Field>;
}
