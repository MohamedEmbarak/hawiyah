'use client';
import { useSyncExternalStore } from 'react';
import type { ToastMessage, ToastQueue } from '@hawiyah/core';

export type { ToastQueue, ToastQueueMessage, ToastQueueOptions, ToastQueueRun } from '@hawiyah/core';

const NONE: readonly never[] = [];
/** The messages that a queue shows, for the `messages` of ToastRegion. On the server and in the first render there are none. */
export function useToastQueue<Content = string>(queue: ToastQueue<Content>): readonly ToastMessage<Content>[] {
  return useSyncExternalStore(queue.subscribe, () => queue.messages, () => NONE);
}
