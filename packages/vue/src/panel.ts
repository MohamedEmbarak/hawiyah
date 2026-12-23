import { onBeforeUnmount, onMounted, watch } from "vue";
import type { Ref } from "vue";
import { afterMotion, keepPanelInView } from "@hawiyah/core/internal";

/** Shifts the open panel back inside the viewport after it is rendered and on resize. */
export function usePanelInView(panel: Ref<HTMLElement | undefined>, open: () => boolean, align: () => string) {
  let release: (() => void) | undefined;
  const place = () => { release?.(); release = open() && panel.value ? keepPanelInView(panel.value) : undefined; };
  onMounted(place);
  watch([open, align], place, { flush: "post" });
  onBeforeUnmount(() => release?.());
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
