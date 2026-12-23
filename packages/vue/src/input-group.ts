import { defineComponent, h, mergeProps } from "vue";
import type { SlotsType, VNode } from "vue";
import { hasContent } from "./shared.js";
import type { PlainSlot } from "./shared.js";

/** An addon element exists only with content: a slot whose v-if is false renders nothing. */
const inputAddon = (content: VNode[] | undefined) => hasContent(content) ? h("span", { class: "hw-input-addon" }, content) : null;
export const InputGroup = defineComponent({
  name: "HwInputGroup",
  inheritAttrs: false,
  slots: Object as SlotsType<{ start?: PlainSlot; default?: PlainSlot; end?: PlainSlot }>,
  setup(_, { attrs, slots }) {
    return () =>
      h("div", mergeProps(attrs, { class: "hw-input-group" }), [
        inputAddon(slots.start?.()),
        slots.default?.(),
        inputAddon(slots.end?.()),
      ]);
  },
});
