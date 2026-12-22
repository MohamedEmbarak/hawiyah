/** Transfer status is supplied by the host that performs the upload. */
export interface FileUploadItem {
  id: string;
  name: string;
  /** Size as the application writes it, unit included. */
  size?: string;
  /** Address of the stored file; the name is then a link. */
  href?: string;
  status: 'selected' | 'uploading' | 'complete' | 'error';
  /** Shown in place of the status text, for example the reason of a failure. */
  message?: string;
  progress?: number;
  /** False hides the remove button of this file. */
  removable?: boolean;
}

export function fileUploadProgress(value: number | undefined): number | undefined {
  return value === undefined || !Number.isFinite(value) ? undefined : Math.min(100, Math.max(0, value));
}

/** One file as it is announced: `text` is its message, or the text of its status. */
export interface FileUploadStatus {
  id: string;
  name: string;
  status: FileUploadItem['status'];
  text?: string;
}

/** The files the live region of an upload list names. Call the result with every rendered state of the list: the first
 * call only records it, a later one returns the files whose status changed, and the ones that arrived already failed.
 * The same array comes back while there is nothing new to say, so progress is never announced. */
export function createFileUploadAnnouncer(): (files: readonly FileUploadStatus[]) => readonly FileUploadStatus[] {
  let known: ReadonlyMap<string, FileUploadStatus> | undefined, current: readonly FileUploadStatus[] = [];
  return files => {
    const before = known, now = new Map(files.map(file => [file.id, file]));
    known = now;
    if (!before) return current;
    const changed = files.filter(file => {
      const previous = before.get(file.id);
      if (!file.text) return false;
      if (!previous || previous.name !== file.name) return file.status === 'error';
      return previous.status !== file.status || (file.status !== 'uploading' && previous.text !== file.text);
    });
    if (changed.length) current = changed;
    // The region does not go on naming a file that has left the list.
    else if (current.some(file => !now.has(file.id))) current = current.filter(file => now.has(file.id));
    return current;
  };
}
