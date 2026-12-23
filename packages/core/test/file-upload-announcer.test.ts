import { describe, expect, it } from 'vitest';
import { createFileUploadAnnouncer, type FileUploadStatus } from '../src/internal.js';

const file = (id: string, status: FileUploadStatus['status'], message?: string, name = `${id}.pdf`): FileUploadStatus => ({ id, name, status, text: message ?? status, message });
const ids = (files: readonly FileUploadStatus[]) => files.map(item => `${item.id}:${item.text}`);

describe('createFileUploadAnnouncer', () => {
  it('[ful-announce] records the first state and then names only the files whose status changed', () => {
    const announce = createFileUploadAnnouncer();
    expect(announce([file('a', 'uploading'), file('b', 'complete')])).toEqual([]);
    const done = announce([file('a', 'complete'), file('b', 'complete')]); expect(ids(done)).toEqual(['a:complete']);
    expect(announce([file('a', 'complete'), file('b', 'complete')])).toBe(done);
  });
  it('says nothing about progress messages, and names a changed message of a finished file', () => {
    const announce = createFileUploadAnnouncer(); announce([file('a', 'uploading', '1 of 8 MB')]);
    expect(announce([file('a', 'uploading', '2 of 8 MB')])).toEqual([]);
    expect(ids(announce([file('a', 'error', 'No connection')]))).toEqual(['a:No connection']); expect(ids(announce([file('a', 'error', 'Too large')]))).toEqual(['a:Too large']);
  });
  it('[ful-announce] says nothing when only the status texts change, and keeps no text that is no longer shown', () => {
    const announce = createFileUploadAnnouncer(), said = (text: string): FileUploadStatus[] => [{ id: 'a', name: 'a.pdf', status: 'complete', text }, { id: 'b', name: 'b.pdf', status: 'complete', text, message: '' }];
    announce([file('a', 'uploading'), said('Uploaded')[1]!]); expect(ids(announce(said('Uploaded')))).toEqual(['a:Uploaded']); expect(announce(said('Envoyé'))).toEqual([]);
    // A message that leaves is news: the file shows its status text again.
    announce([file('c', 'complete', 'Checking')]); expect(ids(announce([file('c', 'complete')]))).toEqual(['c:complete']);
  });
  it('names a new file only when it arrives failed, and drops a file that has left', () => {
    const announce = createFileUploadAnnouncer(); announce([]);
    expect(announce([file('a', 'selected')])).toEqual([]); expect(ids(announce([file('a', 'selected'), file('b', 'error', 'Too large')]))).toEqual(['b:Too large']); expect(announce([file('a', 'selected')])).toEqual([]);
  });
  it('takes another name under the same id for another file, and skips a status without text', () => {
    const announce = createFileUploadAnnouncer(); announce([file('0', 'uploading', 'Uploading', 'one.pdf')]);
    expect(announce([file('0', 'complete', 'Uploaded', 'two.pdf')])).toEqual([]); expect(announce([{ id: '0', name: 'two.pdf', status: 'error' }])).toEqual([]);
  });
});
