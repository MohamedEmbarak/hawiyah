import { getCurrentInstance, onMounted, onScopeDispose, shallowRef } from "vue";
import type { ShallowRef } from "vue";
import type { ToastMessage, ToastQueue } from "@hawiyah/core";

export type { ToastQueue, ToastQueueMessage, ToastQueueOptions, ToastQueueRun } from "@hawiyah/core";

/** The messages that a queue shows, for the `messages` of ToastRegion. Call it in `setup` or in an effect scope. On the server
 * and in the first render there are none. */
export function useToastQueue(queue: ToastQueue): Readonly<ShallowRef<readonly ToastMessage[]>> {
  const messages = shallowRef<readonly ToastMessage[]>([]);
  let ended = false; let end: (() => void) | undefined;
  const start = () => { if (ended) return; const read = () => { messages.value = queue.messages; }; end = queue.subscribe(read); read(); };
  if (getCurrentInstance()) onMounted(start); else start();
  onScopeDispose(() => { ended = true; end?.(); });
  return messages;
}
