import { prepareRemovalFocus, type FileUploadItem } from '@hawiyah/core';
import { createCleanup, createFileUploadAnnouncer, isDisabled, type FileUploadStatus } from '@hawiyah/core/internal';
import { emit, eventElement, named, remember, required, text, writeText } from './dom.js';

export interface FileUploadListOptions {
  /** Accessible name of the list, unless the markup names it. */
  label?: string;
  /** A remove button was activated: the application removes the row (also as hw:change detail {remove}). */
  onRemove?: (id: string) => void;
  /** A retry button was activated: the application starts the upload again (also as hw:change detail {retry}). */
  onRetry?: (id: string) => void;
}
export interface FileUploadListController { destroy(): void }

/** Enhances an authored list. The application writes the rows, with every text in them, and changes them; the controller
 * reports the buttons, keeps keyboard focus when one disappears, and announces a changed `data-status` once. */
export function createFileUploadList(root: HTMLElement, options: FileUploadListOptions = {}): FileUploadListController {
  const list = required<HTMLElement>(root, '.hw-upload-list'), doc = root.ownerDocument, scope = createCleanup();
  remember(scope, list, ['aria-label', 'tabindex']); if (!named(list)) writeText(list, 'aria-label', 'FileUploadList', 'label', text(root, 'label', options.label));
  if (!list.hasAttribute('tabindex')) list.tabIndex = -1;
  const region = doc.createElement('div'); region.className = 'hw-sr-only'; region.setAttribute('role', 'status'); root.append(region); scope.add(() => region.remove());
  const announce = createFileUploadAnnouncer(); let announced: readonly FileUploadStatus[] = [], pending: (() => void) | undefined;
  const render = () => {
    pending?.();
    const next = announce(Array.from(list.querySelectorAll<HTMLElement>(':scope > li[data-hw-file]'), row => {
      const text = row.querySelector('.hw-upload-status')?.textContent?.trim();
      return { id: row.dataset.hwFile!, status: row.dataset.status as FileUploadItem['status'], name: row.querySelector('.hw-upload-name')?.textContent?.trim() ?? '', text, message: row.hasAttribute('data-message') ? text : undefined };
    }));
    if (next === announced) return;
    announced = next;
    region.replaceChildren(...next.map(file => {
      const line = doc.createElement('p'), name = doc.createElement('bdi'); name.textContent = file.name; line.append(name, ` ${file.text}`); return line;
    }));
  };
  scope.listen(list, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('[data-hw-remove], [data-hw-retry]'), id = button?.closest<HTMLElement>('li[data-hw-file]')?.dataset.hwFile;
    if (!button || id === undefined || isDisabled(button)) return;
    const retry = button.hasAttribute('data-hw-retry');
    pending = prepareRemovalFocus(list, button, { item: ':scope > li', control: retry ? '[data-hw-retry]' : '[data-hw-remove]', fallback: list });
    if (retry) { emit<'FileUploadList'>(root, { retry: id }); options.onRetry?.(id); } else { emit<'FileUploadList'>(root, { remove: id }); options.onRemove?.(id); }
  });
  render();
  const Observer = doc.defaultView?.MutationObserver;
  if (Observer) {
    // Not the value of a progress bar: the list says when a status changes, not how far an upload is.
    const observer = new Observer(render); observer.observe(list, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-status'] });
    scope.add(() => observer.disconnect());
  }
  return { destroy: () => scope.destroy() };
}
