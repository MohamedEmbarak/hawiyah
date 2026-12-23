import { computed, defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import { Button } from "./button.js";
import { controlHandle, rootLabel } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const IconButton = defineComponent({
  name: "HwIconButton",
  inheritAttrs: false,
  props: {
    /** Accessible name; not required when aria-label or aria-labelledby names the button. The text contract reports a button left without a name. */
    label: String,
    variant: {
      type: String as PropType<'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'ghost' | 'soft' | 'link'>,
      default: "ghost",
    },
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    shape: String as PropType<"square" | "circle">,
    disabled: Boolean,
    loading: Boolean,
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, expose }) {
    const button = ref<{ element: HTMLButtonElement | undefined }>();
    expose(controlHandle(computed(() => button.value?.element)));
    return () =>
      h(
        Button,
        mergeProps(attrs, {
          ref: button, variant: props.variant, size: props.size, disabled: props.disabled, loading: props.loading,
          "data-shape": props.shape ?? attrs["data-shape"],
          class: "hw-icon-button",
          "aria-label": rootLabel("IconButton", props.label, attrs),
        }),
        () => h("span", { "aria-hidden": "true" }, slots.default?.()),
      );
  },
});
