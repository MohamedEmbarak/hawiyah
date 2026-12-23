'use client';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { evaluateFileSelection } from '@hawiyah/core';
import { isDisabled, isFileDrag, reportViolation } from '@hawiyah/core/internal';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance, FieldName } from './field.js';
import type { InputFieldProps } from './text-field.js';
import { assignRef, cx, ownText, text } from './shared.js';
import { useFormReset } from './expanded-shared.js';

interface FileDropzoneBaseProps extends Omit<InputFieldProps, 'type' | 'value' | 'defaultValue' | 'label' | 'accept' | 'children' | keyof FieldAppearance> { onFilesChange?: (files: File[]) => void; /** Called with the files of a rejected batch; the selection is then empty. */ onReject?: (files: File[]) => void; /** Visible instruction inside the drop area. The field is named by `label`. */ dropLabel?: ReactNode; /** When given, a visible status after the input shows this text for the selected files; `{count}` in a string is their number. */ getSelectedMessage?: string | ((files: readonly File[]) => string); /** Rendered after the status, for example a FileUploadList. The dropzone renders no file list itself. */ children?: ReactNode }
/** `getRejectedMessage` is required with `accept` or `maxSize` (bytes); it receives the rejected files, and `{count}` in a string is their number. */
export type FileDropzoneProps = FileDropzoneBaseProps & FieldName & { accept?: string; maxSize?: number; getRejectedMessage?: string | ((rejected: readonly File[]) => string) };
export function FileDropzone(all: FileDropzoneProps) {
  const [decoration, { onFilesChange, onReject, dropLabel, getRejectedMessage, getSelectedMessage, maxSize, children, ref, onChange, onClick, className, ...props }] = splitDecoration(all);
  const instruction = text('FileDropzone', 'dropLabel', dropLabel);
  const input = useRef<HTMLInputElement | null>(null); const [dragging, setDragging] = useState(false); const [files, setFiles] = useState<File[]>([]); const [rejected, setRejected] = useState<readonly File[]>([]);
  const restricted = Boolean(props.accept) || Boolean(maxSize); const selectedMessage = ownText('FileDropzone', 'getSelectedMessage', getSelectedMessage);
  const rejectedMessage = restricted ? text('FileDropzone', 'getRejectedMessage', getRejectedMessage, 'accept or maxSize is set') : undefined;
  const rejection = rejected.length ? (restricted ? rejectedMessage : text('FileDropzone', 'getRejectedMessage', getRejectedMessage, 'a selection was rejected'))?.(rejected) || undefined : undefined;
  const frame = useFieldControl(decoration, props, { element: input, component: 'FileDropzone', part: instruction != null && 'instruction' });
  const field = rejected.length ? reportViolation(frame, rejection) : frame; const { disabled, readOnly } = field;
  useFormReset(input, () => { if (files.length) onFilesChange?.([]); setFiles([]); setRejected([]); setDragging(false); });
  const unavailable = () => disabled || readOnly || !input.current || isDisabled(input.current);
  const reject = (batch: File[]) => {
    if (input.current) input.current.value = '';
    // The rejection is reported before the emptied selection, in every adapter.
    setFiles([]); setRejected(batch); onReject?.(batch);
    if (files.length) onFilesChange?.([]);
  };
  const evaluate = (batch: File[]) => evaluateFileSelection(batch, { accept: props.accept, multiple: props.multiple, maxSize });
  return <FieldLayout field={field} className={cx('hw-file-dropzone', className)} data-state={dragging ? 'dragging' : rejected.length && !disabled || field.parts.error !== undefined ? 'error' : undefined} data-hw-readonly={readOnly ? 'true' : undefined}
    onDragOver={event => { if (!isFileDrag(event.dataTransfer)) return; event.preventDefault(); const blocked = unavailable(); event.dataTransfer.dropEffect = blocked ? 'none' : 'copy'; setDragging(!blocked); }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
    onDrop={event => { event.preventDefault(); setDragging(false); if (unavailable() || !input.current) return; const incoming = Array.from(event.dataTransfer.files); const result = evaluate(incoming); if (result.rejected.length) { reject(result.rejected); return; } if (!incoming.length) return; try { input.current.files = event.dataTransfer.files; } catch { return; } if (input.current.files?.length !== incoming.length) return; input.current.dispatchEvent(new Event('change', { bubbles: true })); }}>
    {instruction != null && <p id={`${field.id}-instruction`} className="hw-file-dropzone-instruction">{instruction}</p>}
    <InputControl {...props} {...controlAttributes(field)} readOnly={undefined} aria-disabled={readOnly || props['aria-disabled']} ref={node => { input.current = node; assignRef(ref, node); }} type="file"
      onClick={event => { onClick?.(event); if (readOnly) event.preventDefault(); }}
      onChange={event => { if (unavailable()) return; onChange?.(event); const next = Array.from(event.currentTarget.files ?? []); const result = evaluate(next); if (result.rejected.length) { reject(result.rejected); return; } setRejected([]); if (!next.length && !files.length) return; setFiles(next); onFilesChange?.(next); }} />
    {selectedMessage && <p role="status">{files.length ? selectedMessage(files) || undefined : undefined}</p>}
    {children}
  </FieldLayout>;
}
