'use client';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance } from './field.js';
import { assignRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import type { InputFieldProps } from './text-field.js';

export interface FileUploadProps extends Omit<InputFieldProps, 'type' | 'value' | 'defaultValue' | keyof FieldAppearance> {
  onFilesChange?: (files: File[]) => void;
  children?: ReactNode;
}
export function FileUpload(all: FileUploadProps) {
  const [decoration, { onFilesChange, onChange, children, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const held = useRef(0); const { ref } = props;
  const field = useFieldControl(decoration, props, { element: input });
  // The browser empties the input on a native reset; report [] once when files were held.
  useFormReset(input, () => { if (held.current) { held.current = 0; onFilesChange?.([]); } });
  return <FieldLayout field={field} className="hw-upload">
    <InputControl {...props} {...controlAttributes(field)} ref={node => { input.current = node; assignRef(ref, node); }} type="file" onChange={event => { onChange?.(event); const files = Array.from(event.currentTarget.files ?? []); held.current = files.length; onFilesChange?.(files); }} />
    {children}
  </FieldLayout>;
}
