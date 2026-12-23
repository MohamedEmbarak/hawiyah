import { defineComponent, h, mergeProps } from "vue";
import type { PropType, Slot, SlotsType, VNodeChild } from "vue";

export interface DescriptionItem {
  term: string;
  description: VNodeChild;
}
export const DescriptionList = defineComponent({
  name: "HwDescriptionList",
  inheritAttrs: false,
  props: {
    items: {
      type: Array as PropType<readonly DescriptionItem[]>,
      required: true,
    },
    variant: String as PropType<"stacked" | "horizontal" | "compact">,
  },
  slots: Object as SlotsType<{ item?: Slot<{ item: DescriptionItem; index: number }> }>,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "dl",
        mergeProps(attrs, {
          class: "hw-description-list",
          "data-variant": props.variant ?? attrs["data-variant"],
        }),
        props.items.map((item, index) =>
          h("div", { key: index }, [
            h("dt", {}, item.term),
            h("dd", {}, [
              slots.item?.({ item, index }) ?? item.description,
            ]),
          ]),
        ),
      );
  },
});
