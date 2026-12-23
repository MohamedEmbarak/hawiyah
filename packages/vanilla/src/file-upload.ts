import { observeFieldValue, observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, required } from './dom.js';
import type { FocusableController } from './value-controller.js';

export interface FileUploadOptions {
  /** Called with the held files after each change (also as hw:change detail {files}). */
  onFilesChange?: (files: File[]) => void;
}
export interface FileUploadController extends FocusableController { readonly files: File[]; destroy(): void }
/** Reports the selection of an authored file input. A form reset that empties it reports [] once. */
export function createFileUpload(root: HTMLElement, options: FileUploadOptions = {}): FileUploadController {
  const input = required<HTMLInputElement>(root, 'input[type="file"]'), scope = createCleanup();
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  const mark = markFailedSubmission(input); scope.add(() => mark.destroy());
  const read = () => [...(input.files || [])]; let held = read();
  const report = () => { const files = read(); if (sameValue(held, files)) return; held = files; emit<'FileUpload'>(root, { files }); options.onFilesChange?.(files); };
  scope.listen(input, 'change', report);
  const reset = observeFormReset(input, () => { if (!scope.destroyed) report(); }); scope.add(() => reset.destroy());
  return { get files() { return read(); }, focus: focusOn(scope, () => input), destroy: () => scope.destroy() };
}
