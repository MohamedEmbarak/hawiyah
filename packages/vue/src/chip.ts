import { defineComponent, h, mergeProps, onUnmounted } from "vue";
import type { PropType, SlotsType } from "vue";
import { prepareRemovalFocus } from "@hawiyah/core";
import { listener, listens, needText } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const Chip = defineComponent({
  name: "HwChip",
  inheritAttrs: false,
  props: {
    label: String,
    disabled: Boolean,
    removeLabel: String,
    tone: {
      type: String as PropType<
        "neutral" | "success" | "warning" | "danger" | "info"
      >,
      default: "neutral",
    },
    variant: String as PropType<"soft" | "outline">,
    size: String as PropType<"sm" | "lg">,
    onRemove: listener<[]>(),
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit }) {
    // Focus hand-over prepared at activation and run once the application has removed the chip.
    let pending: (() => void) | undefined;
    onUnmounted(() => pending?.());
    return () =>
      h(
        "span",
        mergeProps(attrs, { class: "hw-chip", "data-tone": props.tone, "data-variant": props.variant ?? attrs["data-variant"], "data-size": props.size ?? attrs["data-size"] }),
        [
          props.label ?? slots.default?.(),
          listens(props.onRemove) &&
            h(
              "button",
              {
                type: "button",
                disabled: props.disabled,
                "aria-label": needText("Chip", "removeLabel", props.removeLabel, "a remove listener is bound"),
                onClick: (event: MouseEvent) => {
                  const button = event.currentTarget as HTMLElement;
                  const parent = button.parentElement?.parentElement;
                  pending = parent ? prepareRemovalFocus(parent, button, { item: ":scope > .hw-chip", control: ":scope > button" }) : undefined;
                  emit("remove");
                },
              },
              h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' }),
            ),
        ],
      );
  },
});
