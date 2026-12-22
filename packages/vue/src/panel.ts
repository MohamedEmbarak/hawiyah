import { onBeforeUnmount, onMounted, watch } from "vue";
import type { Ref } from "vue";
import { keepPanelInView } from "@hawiyah/core/internal";

/** Shifts the open panel back inside the viewport after it is rendered and on resize. */
export function usePanelInView(panel: Ref<HTMLElement | undefined>, open: () => boolean, align: () => string) {
  let release: (() => void) | undefined;
  const place = () => { release?.(); release = open() && panel.value ? keepPanelInView(panel.value) : undefined; };
  onMounted(place);
  watch([open, align], place, { flush: "post" });
  onBeforeUnmount(() => release?.());
}
/** A disabled popup is closed and says so, whether `disabled` or the open state came last. */
export function useClosedWhileDisabled(blocked: () => boolean, close: () => void) {
  onMounted(() => { if (blocked()) close(); });
  watch(blocked, (now) => { if (now) close(); });
}
