import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastQueue, resetTextWarnings } from '../src/index.js';
import { getToastDuration } from '../src/internal.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const text = (message: string) => ({ message });
const ids = (queue: { messages: readonly { id: string }[] }) => queue.messages.map(({ id }) => id);

it('[TOAST-QUEUE-01] shows three messages, the newest first; the others wait and move up in the order of arrival', () => {
  const queue = createToastQueue(); expect(['a', 'b', 'c', 'd', 'e'].map(id => queue.add({ id, message: id }))).toEqual(['a', 'b', 'c', 'd', 'e']);
  expect([ids(queue), queue.waiting]).toEqual([['c', 'b', 'a'], 2]);
  queue.dismiss('b'); expect([ids(queue), queue.waiting]).toEqual([['d', 'c', 'a'], 1]);
  // One that waits can go as well.
  queue.dismiss('e'); queue.dismiss('a'); expect([ids(queue), queue.waiting]).toEqual([['d', 'c'], 0]);
  queue.clear(); expect([ids(queue), queue.waiting]).toEqual([[], 0]);
  const one = createToastQueue({ limit: 1 }); one.add(text('First')); one.add(text('Second')); expect(one.messages.map(({ message }) => message)).toEqual(['First']); one.clear(); expect([one.messages, one.waiting]).toEqual([[], 0]);
  const none = createToastQueue({ limit: 0 }); none.add(text('First')); expect(none.messages).toHaveLength(1);
});

it('[TOAST-QUEUE-02] an urgent message is shown at once and does not count', () => {
  const queue = createToastQueue({ limit: 2 }); for (const id of ['a', 'b', 'c']) queue.add({ id, message: id });
  queue.add({ id: 'urgent', message: 'Failed', urgent: true }); expect([ids(queue), queue.waiting]).toEqual([['urgent', 'b', 'a'], 1]);
  queue.update('c', { urgent: true }); expect([ids(queue), queue.waiting]).toEqual([['urgent', 'c', 'b', 'a'], 0]);
  // One that stops counting makes room, and one that begins to count stays.
  queue.add({ id: 'd', message: 'd' }); expect(queue.waiting).toBe(1); queue.update('a', { urgent: true }); expect(queue.waiting).toBe(0); queue.update('a', { urgent: false }); expect(ids(queue)).toEqual(['d', 'urgent', 'c', 'b', 'a']);
});

it('[TOAST-QUEUE-03] a message with an id that is there already takes its place, and one without an id gets its own', () => {
  const queue = createToastQueue(); const [first, second] = [queue.add(text('One')), queue.add(text('Two'))]; expect(first).not.toBe(second);
  queue.add({ id: 'offline', title: 'No connection', message: 'Try again.', tone: 'danger' }); queue.add(text('Three'));
  for (let i = 0; i < 5; i += 1) queue.add({ id: 'offline', message: 'Still no connection.' });
  expect(queue.messages).toEqual([{ id: 'offline', message: 'Still no connection.' }, { id: second, message: 'Two' }, { id: first, message: 'One' }]); expect(queue.waiting).toBe(1);
});

it('[TOAST-QUEUE-04] update changes the fields it names and no other message', () => {
  const queue = createToastQueue(); queue.add({ id: 'a', title: 'Upload', message: 'One of two files', tone: 'info' }); queue.add({ id: 'b', message: 'b' }); const [b, a] = queue.messages;
  queue.update('a', { message: 'Two of two files', tone: 'success' }); expect(queue.messages).toEqual([b, { id: 'a', title: 'Upload', message: 'Two of two files', tone: 'success' }]); expect(queue.messages[0]).toBe(b); expect(a!.message).toBe('One of two files');
  const before = queue.messages; queue.update('gone', { message: 'x' }); expect(queue.messages).toBe(before);
});

it('[TOAST-QUEUE-05] tells its listeners of every change, and only of a change', () => {
  const queue = createToastQueue(); const listener = vi.fn(); const end = queue.subscribe(listener); const endSecond = queue.subscribe(listener); const seen: unknown[] = []; queue.subscribe(() => seen.push(queue.messages));
  queue.add({ id: 'a', message: 'a' }); expect(listener).toHaveBeenCalledTimes(2); endSecond(); endSecond(); queue.update('a', { message: 'b' }); expect(listener).toHaveBeenCalledTimes(3);
  queue.dismiss('gone'); expect(listener).toHaveBeenCalledTimes(3); queue.dismiss('a'); queue.clear(); expect(listener).toHaveBeenCalledTimes(4);
  // Every change makes a new list, so that a framework sees it.
  expect(new Set(seen).size).toBe(3); end(); queue.add({ id: 'b', message: 'b' }); expect(listener).toHaveBeenCalledTimes(4);
});

it('[TOAST-QUEUE-06] run shows a ring until the promise has settled, then the message of its end in the same place', async () => {
  const queue = createToastQueue({ limit: 2 }); let finish!: (count: number) => void; const upload = new Promise<number>(resolve => { finish = resolve; });
  expect(queue.run(upload, { pending: { title: 'Upload', message: 'Your files are on their way.' }, success: count => ({ message: `${count} files were uploaded.`, tone: 'success' }), error: text('Failed') })).toBe(upload);
  const id = queue.messages[0]!.id; queue.add({ id: 'later', message: 'later' }); expect(queue.messages[1]).toEqual({ id, title: 'Upload', message: 'Your files are on their way.', loading: true });
  finish(3); await upload; expect(queue.messages.map(message => message.id)).toEqual(['later', id]); expect(queue.messages[1]).toEqual({ id, message: '3 files were uploaded.', tone: 'success' });

  const reason = new Error('offline'); const payment = Promise.reject(reason); const failed = vi.fn((_reason: unknown) => ({ message: 'The payment failed.', tone: 'danger' as const, urgent: true }));
  await expect(queue.run(payment, { pending: { id: 'payment', message: 'Paying' }, success: text('Paid'), error: failed })).rejects.toBe(reason); expect(failed.mock.calls).toEqual([[reason]]); expect(queue.messages[0]).toEqual({ id: 'payment', message: 'The payment failed.', tone: 'danger', urgent: true });

  // The reader has dismissed the ring; the end is news all the same.
  const save = Promise.resolve(); queue.clear(); queue.run(save, { pending: { id: 'save', message: 'Saving' }, success: text('Saved'), error: text('Not saved') }); queue.dismiss('save'); expect(queue.messages).toEqual([]); await save; expect(queue.messages).toEqual([{ id: 'save', message: 'Saved' }]);
});

it('[TOAST-QUEUE-07] a message that is loading stays, whatever time the region gives', () => {
  expect(getToastDuration({ loading: true }, 6000)).toBeNull(); expect(getToastDuration({ loading: true, duration: 6000 })).toBeNull(); expect(getToastDuration({ loading: false }, 6000)).toBe(6000);
});

it('[TOAST-QUEUE-08] on a server nothing is added, because one queue would serve every visitor, and development hears of it once', async () => {
  const queue = createToastQueue(); const listener = vi.fn(); queue.subscribe(listener); vi.stubGlobal('document', undefined);
  queue.add({ id: 'a', message: 'For one visitor' }); queue.add(text('For another')); const done = Promise.resolve(1); expect(queue.run(done, { pending: text('Pending'), success: text('Done'), error: text('Failed') })).toBe(done); await done;
  expect([queue.messages, queue.waiting, listener.mock.calls]).toEqual([[], 0, []]); expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toContain('createToastQueue');
});
