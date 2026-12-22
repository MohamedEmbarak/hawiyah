'use client';
import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { evaluateFileSelection } from '@hawiyah/core';
import { isDisabled, isFileDrag } from '@hawiyah/core/internal';
import type { TextFieldProps } from './text-field.js';
import { assignRef, cx, FieldLayout, InputControl, ownText, text } from './shared.js';
import type { FieldAppearance, FieldName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

interface FileDropzoneBaseProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'label' | 'accept' | 'children' | keyof FieldAppearance> { onFilesChange?: (files: File[]) => void; /** Called with the files of a rejected batch; the selection is then empty. */ onReject?: (files: File[]) => void; /** Visible instruction inside the drop area. The field is named by `label`. */ dropLabel?: ReactNode; /** When given, a visible status after the input shows this text for the selected files; `{count}` in a string is their number. */ getSelectedMessage?: string | ((files: readonly File[]) => string); /** Rendered after the status, for example a FileUploadList. The dropzone renders no file list itself. */ children?: ReactNode }
/** `getRejectedMessage` is required with `accept` or `maxSize` (bytes); it receives the rejected files, and `{count}` in a string is their number. */
export type FileDropzoneProps = FileDropzoneBaseProps & FieldName & { accept?: string; maxSize?: number; getRejectedMessage?: string | ((rejected: readonly File[]) => string) };
export function FileDropzone({ onFilesChange, onReject, dropLabel, getRejectedMessage, getSelectedMessage, maxSize, readOnly, children, label, hint, error, ref, onChange, onClick, className, ...props }: FileDropzoneProps) {
  const instruction = text('FileDropzone', 'dropLabel', dropLabel); if (!props['aria-label'] && !props['aria-labelledby']) text('FileDropzone', 'label', label);
  const input = useRef<HTMLInputElement | null>(null); const id = useId(); const controlId = props.id ?? id; const [dragging, setDragging] = useState(false); const [files, setFiles] = useState<File[]>([]); const [rejected, setRejected] = useState<readonly File[]>([]);
  const restricted = Boolean(props.accept) || Boolean(maxSize); const selectedMessage = ownText('FileDropzone', 'getSelectedMessage', getSelectedMessage);
  const rejectedMessage = restricted ? text('FileDropzone', 'getRejectedMessage', getRejectedMessage, 'accept or maxSize is set') : undefined;
  const rejection = rejected.length ? (restricted ? rejectedMessage : text('FileDropzone', 'getRejectedMessage', getRejectedMessage, 'a selection was rejected'))?.(rejected) || undefined : undefined;
  useFormReset(input, () => { if (files.length) onFilesChange?.([]); setFiles([]); setRejected([]); setDragging(false); });
  const unavailable = () => props.disabled || readOnly || !input.current || isDisabled(input.current);
  const reject = (batch: File[]) => {
    if (input.current) input.current.value = '';
    // The rejection is reported before the emptied selection, in every adapter.
    setFiles([]); setRejected(batch); onReject?.(batch);
    if (files.length) onFilesChange?.([]);
  };
  const evaluate = (batch: File[]) => evaluateFileSelection(batch, { accept: props.accept, multiple: props.multiple, maxSize });
  // The application's `error` wins; a rejection is announced once through role=alert.
  return <FieldLayout className={cx('hw-file-dropzone', className)} data-state={dragging ? 'dragging' : rejected.length || error ? 'error' : undefined} data-hw-readonly={readOnly ? 'true' : undefined} label={label} hint={hint} error={error || rejection} errorRole={!error && rejection ? 'alert' : undefined} required={props.required} controlId={controlId}
    onDragOver={event => { if (!isFileDrag(event.dataTransfer)) return; event.preventDefault(); const blocked = unavailable(); event.dataTransfer.dropEffect = blocked ? 'none' : 'copy'; setDragging(!blocked); }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
    onDrop={event => { event.preventDefault(); setDragging(false); if (unavailable() || !input.current) return; const incoming = Array.from(event.dataTransfer.files); const result = evaluate(incoming); if (result.rejected.length) { reject(result.rejected); return; } if (!incoming.length) return; try { input.current.files = event.dataTransfer.files; } catch { return; } if (input.current.files?.length !== incoming.length) return; input.current.dispatchEvent(new Event('change', { bubbles: true })); }}>
    {instruction != null && <p id={`${controlId}-instruction`} className="hw-file-dropzone-instruction">{instruction}</p>}
    <InputControl {...props} aria-describedby={[props['aria-describedby'], instruction != null ? `${controlId}-instruction` : undefined].filter(Boolean).join(' ') || undefined} aria-disabled={readOnly || props['aria-disabled']} aria-invalid={rejected.length ? true : props['aria-invalid']} ref={node => { input.current = node; assignRef(ref, node); }} type="file"
      onClick={event => { onClick?.(event); if (readOnly) event.preventDefault(); }}
      onChange={event => { if (unavailable()) return; onChange?.(event); const next = Array.from(event.currentTarget.files ?? []); const result = evaluate(next); if (result.rejected.length) { reject(result.rejected); return; } setRejected([]); if (!next.length && !files.length) return; setFiles(next); onFilesChange?.(next); }} />
    {selectedMessage && <p role="status">{files.length ? selectedMessage(files) || undefined : undefined}</p>}
    {children}
  </FieldLayout>;
}
