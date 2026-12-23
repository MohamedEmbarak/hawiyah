import { warnInDevelopment } from './text.js';
import type { ToastMessage } from './toast-message.js';

/** A message for a queue, which gives it an id when it has none. */
export type ToastQueueMessage<Content = string> = Omit<ToastMessage<Content>, 'id'> & { id?: string };
/** One message for each state of an operation. That of the end can be made from the result or from the reason of the failure. */
export interface ToastQueueRun<Value, Content = string> {
  pending: ToastQueueMessage<Content>;
  success: ToastQueueMessage<Content> | ((value: Value) => ToastQueueMessage<Content>);
  error: ToastQueueMessage<Content> | ((reason: unknown) => ToastQueueMessage<Content>);
}
export interface ToastQueueOptions {
  /** How many messages are shown at the same time, 3 without it. The others wait. An urgent message is shown at once and
   * does not count. */
  limit?: number;
}
/** The messages of one ToastRegion, for an application that adds them from many places. */
export interface ToastQueue<Content = string> {
  /** The messages that are shown, the newest first. Every change makes a new array. */
  readonly messages: readonly ToastMessage<Content>[];
  /** How many messages wait until another one goes. */
  readonly waiting: number;
  /** Adds a message and returns its id. A message whose id is there already takes the place of that one, so the same error is
   * not shown five times. */
  add(message: ToastQueueMessage<Content>): string;
  /** Changes some fields of a message. A screen reader hears the message as a whole. */
  update(id: string, changes: Partial<Omit<ToastMessage<Content>, 'id'>>): void;
  /** Takes a message away. The one that has waited longest is shown in its stead. */
  dismiss(id: string): void;
  /** Takes all of them away, also those that wait. */
  clear(): void;
  /** Calls `listener` after every change. The returned function ends it. */
  subscribe(listener: () => void): () => void;
  /** Shows `pending` with a ring until `promise` has settled, then `success` or `error` in its place, also when the reader has
   * dismissed `pending` in the meantime. Returns the same promise. */
  run<Value>(promise: Promise<Value>, messages: ToastQueueRun<Value, Content>): Promise<Value>;
}

/**
 * Makes the queue of a ToastRegion: one for the whole application, in a module of its own. On a server that queue would
 * serve every visitor, so a message that is added there is left out, with a warning in development.
 */
export function createToastQueue<Content = string>({ limit = 3 }: ToastQueueOptions = {}): ToastQueue<Content> {
  /** In the order of arrival. */
  let entries: { message: ToastMessage<Content>; shown: boolean }[] = [];
  let messages: readonly ToastMessage<Content>[] = []; let count = 0;
  const most = Math.max(1, limit); const listeners = new Set<() => void>();
  const find = (id: string) => entries.find(({ message }) => message.id === id);
  const change = () => {
    let free = most - entries.filter(({ message, shown }) => shown && !message.urgent).length;
    for (const entry of entries) {
      if (entry.shown || !entry.message.urgent && free <= 0) continue;
      entry.shown = true; if (!entry.message.urgent) free -= 1;
    }
    messages = entries.filter(({ shown }) => shown).map(({ message }) => message).reverse();
    for (const listener of [...listeners]) listener();
  };
  const keep = (kept: typeof entries) => { if (kept.length < entries.length) { entries = kept; change(); } };
  const add = ({ id = `toast-${++count}`, ...content }: ToastQueueMessage<Content>): string => {
    if (!globalThis.document) {
      warnInDevelopment('createToastQueue\u0000server', 'Hawiyah: createToastQueue got a message on the server, where one queue serves every visitor. The message is left out; add it in the browser.');
      return id;
    }
    const message = { ...content, id } as ToastMessage<Content>; const known = find(id);
    if (known) known.message = message; else entries.push({ message, shown: false });
    change(); return id;
  };
  return {
    get messages() { return messages; },
    get waiting() { return entries.length - messages.length; },
    add,
    update(id, changes) { const known = find(id); if (known) { known.message = { ...known.message, ...changes, id }; change(); } },
    dismiss(id) { keep(entries.filter(({ message }) => message.id !== id)); },
    clear() { keep([]); },
    subscribe(listener) { const own = () => listener(); listeners.add(own); return () => { listeners.delete(own); }; },
    run(promise, { pending, success, error }) {
      const id = add({ ...pending, loading: true }); const settle = (message: ToastQueueMessage<Content>) => { add({ ...message, id }); };
      promise.then(value => settle(typeof success === 'function' ? success(value) : success), (reason: unknown) => settle(typeof error === 'function' ? error(reason) : error));
      return promise;
    },
  };
}
