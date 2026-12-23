import { evaluateFileSelection, observeFieldValue, observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, isDisabled, isFileDrag, observeFailedSubmission } from '@hawiyah/core/internal';
import { emit, ensureId, focusOn, nativeChange, readOnly, remember, required, requireText, templated, text } from './dom.js';
import { bindSettings } from './provider.js';
import type { FileUploadController } from './file-upload.js';

export interface FileDropzoneOptions {
  maxSize?: number;
  /** Called with the held files after each change (also as hw:change detail {files}). */
  onFilesChange?: (files: File[]) => void;
  /** Called once with the rejected files of a batch (also as hw:change detail {reject}); the dropzone then holds no file. */
  onReject?: (files: File[]) => void;
  /** Status text after a selection (data-hw-selected-message="{count} …"). Required when [data-hw-file-status] exists. */
  getSelectedMessage?: string | ((files: readonly File[]) => string);
  /** Error text when files are rejected (data-hw-rejected-message="{count} …"), shown in [data-hw-error] or a created p.hw-error. Required when accept or maxSize is set. */
  getRejectedMessage?: string | ((rejected: readonly File[]) => string);
  /** Status when the browser cannot assign dropped files to the input (data-hw-unsupported-drop-message). Without it the status is left unchanged. */
  unsupportedDropMessage?: string;
}
export function createFileDropzone(root: HTMLElement, options: FileDropzoneOptions = {}): FileUploadController {
  const input = required<HTMLInputElement>(root, '[data-hw-file-input]');
  const scope = createCleanup(); const status = root.querySelector<HTMLElement>('[data-hw-file-status]'); const initialText = status?.textContent;
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  remember(scope, root, ['data-state']); remember(scope, input, ['aria-disabled', 'aria-invalid', 'aria-describedby']);
  if (status) scope.add(() => { status.textContent = initialText ?? ''; });
  const authoredState = root.getAttribute('data-state'); const authoredInvalid = input.getAttribute('aria-invalid'); const authoredDescribedBy = input.getAttribute('aria-describedby');
  // An authored [data-hw-error] that already holds text is the application's error: it wins over a rejection and keeps no role.
  const authoredError = root.querySelector<HTMLElement>('[data-hw-error]'); const authoredErrorText = authoredError?.textContent ?? '';
  if (authoredError) { remember(scope, authoredError, ['role']); scope.add(() => { authoredError.textContent = authoredErrorText; }); }
  let createdError: HTMLElement | undefined; scope.add(() => createdError?.remove());
  const maxSize = () => options.maxSize ?? Number(root.dataset.hwMaxSize || Infinity);
  const evaluate = (files: readonly File[]) => evaluateFileSelection(files, { accept: input.accept, multiple: input.multiple, maxSize: maxSize() });
  const selectedMessage = templated(root, 'getSelectedMessage', options.getSelectedMessage, (files: readonly File[]) => ({ count: files.length }));
  const rejectedMessage = templated(root, 'getRejectedMessage', options.getRejectedMessage, (files: readonly File[]) => ({ count: files.length }));
  const restricted = () => !!input.accept || Number.isFinite(maxSize());
  if (status) requireText('FileDropzone', 'getSelectedMessage', text(root, 'getSelectedMessage', options.getSelectedMessage), 'a selection status is rendered');
  if (status) requireText('FileDropzone', 'unsupportedDropMessage', text(root, 'unsupportedDropMessage', options.unsupportedDropMessage), 'a selection status is rendered');
  if (restricted()) requireText('FileDropzone', 'getRejectedMessage', text(root, 'getRejectedMessage', options.getRejectedMessage), 'accept or maxSize is set');
  let rejected: readonly File[] = []; bindSettings(scope, root, 'FileDropzone', () => { if (rejection) showError(rejected); });
  let rejection = false; let failed = false; let held = [...(input.files || [])];
  // A rejected batch, or a failed submission until the input is valid again or the form resets.
  const applyInvalid = () => { if (rejection || failed) input.setAttribute('aria-invalid', 'true'); else if (authoredInvalid === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', authoredInvalid); };
  const submission = observeFailedSubmission(input, next => { failed = next; applyInvalid(); }); scope.add(() => submission.destroy());
  const restoreState = () => { if (rejection) root.setAttribute('data-state', 'error'); else if (authoredState === null) root.removeAttribute('data-state'); else root.setAttribute('data-state', authoredState); };
  const describe = (id?: string) => { const ids = [...new Set([...(authoredDescribedBy ?? '').split(/\s+/u).filter(Boolean), ...(id ? [id] : [])])]; if (ids.length) input.setAttribute('aria-describedby', ids.join(' ')); else input.removeAttribute('aria-describedby'); };
  const clearError = () => {
    rejection = false; restoreState(); describe(); applyInvalid();
    createdError?.remove(); createdError = undefined;
    if (authoredError && !authoredErrorText.trim()) { authoredError.textContent = authoredErrorText; authoredError.removeAttribute('role'); }
  };
  const showError = (files: readonly File[]) => {
    clearError(); rejection = true; rejected = files; restoreState(); applyInvalid();
    if (authoredError && authoredErrorText.trim()) { describe(ensureId(scope, authoredError, 'file-error')); return; }
    const message = rejectedMessage(files);
    if (!requireText('FileDropzone', 'getRejectedMessage', message, restricted() ? 'accept or maxSize is set' : 'a selection was rejected')) return;
    let target = authoredError;
    if (!target) {
      target = root.ownerDocument.createElement('p'); target.className = 'hw-error'; createdError = target;
      const hint = [...root.children].reverse().find(child => child.classList.contains('hw-hint'));
      if (hint) hint.after(target); else root.append(target);
    }
    target.textContent = message!; target.setAttribute('role', 'alert'); describe(ensureId(scope, target, 'file-error'));
  };
  const announce = (rejectedFiles: File[]) => {
    const files = [...(input.files || [])]; const rejected = rejectedFiles.length > 0; const changed = !sameValue(held, files); held = files;
    if (status) {
      const message = !rejected && files.length ? selectedMessage(files) : '';
      status.textContent = !rejected && files.length > 0 && requireText('FileDropzone', 'getSelectedMessage', message, 'a selection status is rendered') ? message! : '';
    }
    // The rejection is reported before the emptied selection, in every adapter.
    if (rejected) { emit<'FileDropzone'>(root, { reject: rejectedFiles }); options.onReject?.(rejectedFiles); }
    if (changed) { emit<'FileDropzone'>(root, { files }); options.onFilesChange?.(files); }
  };
  const reject = (files: File[]) => { input.value = ''; presence.refresh(); showError(files); announce(files); };
  const blocked = () => isDisabled(input) || readOnly(root);
  scope.listen(input, 'change', () => { const result = evaluate([...(input.files || [])]); if (result.rejected.length) { reject(result.rejected); return; } clearError(); announce([]); });
  scope.listen(input, 'click', event => { if (readOnly(root)) event.preventDefault(); });
  scope.listen(input, 'keydown', event => { const key = (event as KeyboardEvent).key; if (readOnly(root) && (key === ' ' || key === 'Enter')) event.preventDefault(); });
  const clearDragging = () => { if (root.getAttribute('data-state') === 'dragging') restoreState(); };
  scope.listen(root, 'dragover', event => {
    const transfer = (event as DragEvent).dataTransfer; if (!isFileDrag(transfer)) return;
    event.preventDefault(); const unavailable = blocked(); if (transfer) transfer.dropEffect = unavailable ? 'none' : 'copy';
    if (unavailable) clearDragging(); else root.setAttribute('data-state', 'dragging');
  });
  scope.listen(root, 'dragleave', event => { if (!root.contains((event as DragEvent).relatedTarget as Node | null)) clearDragging(); });
  scope.listen(root, 'drop', event => {
    event.preventDefault(); clearDragging(); if (blocked()) return;
    const list = (event as DragEvent).dataTransfer?.files; const files = [...(list || [])]; if (!files.length) return;
    const result = evaluate(files); if (result.rejected.length) { reject(result.rejected); return; }
    try { input.files = list!; } catch { /* The browser refused the assignment. */ }
    if ((input.files?.length ?? 0) !== files.length) { const message = text(root, 'unsupportedDropMessage', options.unsupportedDropMessage); if (status && requireText('FileDropzone', 'unsupportedDropMessage', message, 'a selection status is rendered')) status.textContent = message!; return; }
    nativeChange(input);
  });
  const reset = observeFormReset(input, () => {
    if (scope.destroyed) return;
    clearError(); if (status) status.textContent = '';
    const files = [...(input.files || [])]; if (!sameValue(held, files)) { held = files; emit<'FileDropzone'>(root, { files }); options.onFilesChange?.(files); }
  });
  scope.add(() => reset.destroy());
  const authoredDisabled = input.getAttribute('aria-disabled');
  const syncReadonly = () => { if (readOnly(root)) input.setAttribute('aria-disabled', 'true'); else if (authoredDisabled === null) input.removeAttribute('aria-disabled'); else input.setAttribute('aria-disabled', authoredDisabled); };
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(syncReadonly); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  syncReadonly();
  return { get files() { return [...(input.files || [])]; }, focus: focusOn(scope, () => input), destroy: () => scope.destroy() };
}
