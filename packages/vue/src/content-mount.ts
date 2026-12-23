import { shallowRef, watch } from 'vue';
import type { PropType, Ref } from 'vue';
import type { ContentMount } from '@hawiyah/core';
import { holdsContent, type ContentHistory } from '@hawiyah/core/internal';

/** When the content of an overlay is rendered: `all` from the start, `visited` with the first opening, after which it stays with
 * what the reader typed, and `active` only while the overlay is open. */
export const mountProp = { type: String as PropType<ContentMount>, default: 'all' } as const;
/** Whether the content of an overlay is rendered, in the same update that opens it, and what to call when a movement has ended:
 * content that is there only while the overlay is open stays until then. */
export function useContentMount(mount: () => ContentMount, open: Readonly<Ref<boolean>>): { present: () => boolean; ended: (open: boolean) => void } {
  const history = shallowRef<ContentHistory>(open.value ? 'shown' : 'new');
  watch(open, now => { if (now) history.value = 'shown'; }, { flush: 'sync' });
  // Content that is always there does not render again for the history.
  return { present: () => mount() === 'all' || holdsContent(mount(), open.value, history.value), ended: reached => { if (!reached) history.value = 'left'; } };
}
