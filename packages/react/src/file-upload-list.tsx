'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, MouseEvent } from 'react';
import type { FileUploadItem } from '@hawiyah/core';
import type { FileUploadStatus } from '@hawiyah/core/internal';
import { fileUploadProgress, prepareRemovalFocus } from '@hawiyah/core';
import { createFileUploadAnnouncer } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { cx, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export type { FileUploadItem } from '@hawiyah/core';
interface FileUploadListBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  files: readonly FileUploadItem[];
  /** Status texts. Each is needed only while a file has that status and no `message`. */
  selectedLabel?: string; uploadingLabel?: string; completeLabel?: string; errorLabel?: string;
  /** Accessible name of the progress bar of one file. Required while a file is uploading. */
  getProgressLabel?: (name: string) => string;
  disabled?: boolean;
}
/** `label` names the list. A button exists only while its handler is given: `removeLabel` and `retryLabel` are the texts,
 * `getRemoveLabel(name)` and `getRetryLabel(name)` the accessible names, which also name the file. */
export type FileUploadListProps = FileUploadListBaseProps & RootName
  & ({ onRemove?: undefined; removeLabel?: string; getRemoveLabel?: (name: string) => string } | { onRemove?: (id: string) => void; removeLabel: string; getRemoveLabel: (name: string) => string })
  & ({ onRetry?: undefined; retryLabel?: string; getRetryLabel?: (name: string) => string } | { onRetry?: (id: string) => void; retryLabel: string; getRetryLabel: (name: string) => string });

/** The files are application state: a button reports the id, and the application changes `files`.
 * A button that disappears hands focus to the same button of the next file, else of the previous one, else to the list. */
export function FileUploadList({ files, label, selectedLabel, uploadingLabel, completeLabel, errorLabel, getProgressLabel, disabled, onRemove, removeLabel, getRemoveLabel, onRetry, retryLabel, getRetryLabel, className, 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...props }: FileUploadListProps) {
  const list = useRef<HTMLUListElement>(null); const pending = useRef<(() => void) | undefined>(undefined);
  const [announce] = useState(createFileUploadAnnouncer); const [announced, setAnnounced] = useState<readonly FileUploadStatus[]>([]);
  const name = rootLabel('FileUploadList', { 'aria-label': ariaLabel, 'aria-labelledby': labelledBy }, label);
  const statusLabels = { selected: selectedLabel, uploading: uploadingLabel, complete: completeLabel, error: errorLabel };
  const need = <T,>(key: string, value: T, when: string) => text('FileUploadList', key, value, when);
  const rows = files.map(file => ({ ...file, text: file.message || need(`${file.status}Label`, statusLabels[file.status], `a file has the status "${file.status}" and no message`) }));
  // Every render: the application may take the file away only after its server has answered.
  useLayoutEffect(() => { pending.current?.(); });
  useEffect(() => { setAnnounced(announce(rows)); });
  const act = (notify: (id: string) => void, id: string, control: string) => (event: MouseEvent<HTMLButtonElement>) => {
    if (list.current) pending.current = prepareRemovalFocus(list.current, event.currentTarget, { item: ':scope > li', control, fallback: list.current });
    notify(id);
  };
  return <div {...props} className={cx('hw-file-upload-list', className)}>
    <ul ref={list} className="hw-upload-list" role="list" tabIndex={onRemove || onRetry ? -1 : undefined} aria-label={name} aria-labelledby={labelledBy} aria-describedby={describedBy}>
      {rows.map(file => <li key={file.id} className="hw-upload-item" data-status={file.status} data-message={file.message ? true : undefined}>
        <span className="hw-upload-name">{file.href ? <a className="hw-link" href={file.href}><bdi>{file.name}</bdi></a> : <bdi>{file.name}</bdi>}</span>
        {file.size && <span className="hw-file-size">{file.size}</span>}
        <span className="hw-upload-status">{file.text}</span>
        {file.status === 'uploading' && <progress max={100} value={fileUploadProgress(file.progress)} aria-label={need('getProgressLabel', getProgressLabel, 'a file is uploading')?.(file.name) || undefined} />}
        {onRetry && file.status === 'error' && <Button variant="ghost" size="sm" className="hw-upload-retry" data-hw-retry="" disabled={disabled} aria-label={need('getRetryLabel', getRetryLabel, 'onRetry is given')?.(file.name) || undefined} onClick={act(onRetry, file.id, '[data-hw-retry]')}>{need('retryLabel', retryLabel, 'onRetry is given')}</Button>}
        {onRemove && file.removable !== false && <Button variant="ghost" size="sm" className="hw-upload-remove" data-hw-remove="" disabled={disabled} aria-label={need('getRemoveLabel', getRemoveLabel, 'onRemove is given')?.(file.name) || undefined} onClick={act(onRemove, file.id, '[data-hw-remove]')}>{need('removeLabel', removeLabel, 'onRemove is given')}</Button>}
      </li>)}
    </ul>
    <div className="hw-sr-only" role="status">{announced.map(file => <p key={file.id}><bdi>{file.name}</bdi> {file.text}</p>)}</div>
  </div>;
}
