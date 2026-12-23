import { computed, defineComponent, h, ref } from "vue";
import type { PropType } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { Dialog } from "./dialog.js";
import { needText } from "./shared.js";

export const Drawer = defineComponent({
  name: "HwDrawer",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    title: { type: String, required: true },
    description: String,
    closeLabel: { type: String, required: true },
    side: {
      type: String as PropType<"start" | "end" | "bottom">,
      default: "end",
    },
    closeOnBackdrop: { type: Boolean, default: true },
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  emits: { "update:open": (_value: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const dialog = ref<{
      show: (trigger?: HTMLElement) => void;
      close: () => void;
      element: HTMLDialogElement;
    }>();
    expose({
      show: (trigger?: HTMLElement) => dialog.value?.show(trigger),
      close: () => dialog.value?.close(),
      element: computed(() => dialog.value?.element),
    });
    return () =>
      h(
        Dialog,
        {
          ...attrs,
          ...props,
          closeLabel: needText("Drawer", "closeLabel", props.closeLabel) as string,
          ref: dialog,
          class: ["hw-drawer", attrs.class],
          "data-side": props.side,
          "onUpdate:open": (value: boolean) => emit("update:open", value),
        },
        slots,
      );
  },
});
