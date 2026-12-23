import { afterNextRender, DestroyRef, inject, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type { ToastQueue, ToastQueueMessage, ToastQueueOptions, ToastQueueRun } from '@hawiyah/core';
import type { HwToastMessage } from './toast-region';

export type HwToastQueue = ToastQueue;
export type HwToastQueueMessage = ToastQueueMessage;
export type HwToastQueueOptions = ToastQueueOptions;
export type HwToastQueueRun<Value> = ToastQueueRun<Value>;

/** The messages that a queue shows, for the `messages` of `hw-toast-region`. Call it in an injection context, for example in
 * a field of the component. On the server and in the first render there are none. */
export function toastMessages(queue: HwToastQueue): Signal<readonly HwToastMessage[]> {
  const messages = signal<readonly HwToastMessage[]>([]); const destroy = inject(DestroyRef);
  afterNextRender(() => { const read = () => messages.set(queue.messages); destroy.onDestroy(queue.subscribe(read)); read(); });
  return messages.asReadonly();
}
