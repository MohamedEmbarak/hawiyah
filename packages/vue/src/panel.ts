import { nextTick, onBeforeUnmount, onMounted, watch } from "vue";
import type { Ref } from "vue";
import { afterMotion, keepPanelInView, restoreFocus } from "@hawiyah/core/internal";

/** Shifts the open panel back inside the viewport after it is rendered and on resize. */
export function usePanelInView(panel: Ref<HTMLElement | undefined>, open: () => boolean, align: () => string) {
  let release: (() => void) | undefined;
  const place = () => { release?.(); release = open() && panel.value ? keepPanelInView(panel.value) : undefined; };
  onMounted(place);
  watch([open, align], place, { flush: "post" });
  onBeforeUnmount(() => release?.());
}
/** Focus that is inside the panel when it closes returns to the trigger, whoever closed it: a method, or a control of the content
 * through the state of the application. The function it returns closes without that: the reader goes elsewhere. */
export function useFocusReturn(panel: Ref<HTMLElement | undefined>, open: () => boolean, trigger: () => HTMLElement | null | undefined) {
  let leaving = false;
  // Before the render, while the panel is still displayed.
  watch(open, (now) => { if (!now && !leaving && panel.value?.contains(panel.value.ownerDocument.activeElement)) restoreFocus(trigger()); });
  return (close: () => void) => { leaving = true; close(); void nextTick(() => { leaving = false; }); };
}
/** Calls `done` with the state that was reached when the movement of opening or closing the panel has ended. */
export function usePanelMotion(panel: Ref<HTMLElement | undefined>, open: () => boolean, done: (open: boolean) => void) {
  let end: (() => void) | undefined;
  const follow = (now: boolean) => { end?.(); end = panel.value && afterMotion(panel.value, () => done(now)); };
  onMounted(() => { if (open()) follow(true); });
  watch(open, follow, { flush: "post" });
  onBeforeUnmount(() => end?.());
}
/** A disabled popup is closed and says so, whether `disabled` or the open state came last. */
export function useClosedWhileDisabled(blocked: () => boolean, close: () => void) {
  onMounted(() => { if (blocked()) close(); });
  watch(blocked, (now) => { if (now) close(); });
}
