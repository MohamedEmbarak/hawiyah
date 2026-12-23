import { defineComponent, h, mergeProps } from "vue";
import type { PropType, Slot, SlotsType } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import type { DescriptionItem } from "./description-list.js";
import { headingTag, needText } from "./shared.js";
import type { PlainSlot } from "./shared.js";
import { serviceFacts } from "./service-card.js";

export const ServiceDetails = defineComponent({
  name: "HwServiceDetails",
  inheritAttrs: false,
  props: {
    title: { type: String, required: true },
    description: String,
    metadata: {
      type: Array as PropType<readonly DescriptionItem[]>,
      default: () => [],
    },
    requirements: {
      type: Array as PropType<readonly string[]>,
      default: () => [],
    },
    /** Heading of the requirements; required when requirements has entries. */
    requirementsLabel: String,
    /** Level of the title, 1 to 6; the requirements heading is one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  slots: Object as SlotsType<{ requirement?: Slot<{ item: string; index: number }>; default?: PlainSlot; action?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    return () =>
      h("article", mergeProps(attrs, { class: "hw-service-details" }), [
        h("header", {}, [
          h(headingTag(props.headingLevel, 2), {}, props.title),
          props.description && h("p", {}, props.description),
        ]),
        serviceFacts(props.metadata),
        props.requirements.length > 0 && h("section", {}, [
          needText("ServiceDetails", "requirementsLabel", props.requirementsLabel, "requirements are given") && h(headingTag(props.headingLevel, 2, 1), {}, props.requirementsLabel),
          h("ul", {}, props.requirements.map((item, index) => h("li", { key: index }, slots.requirement?.({ item, index }) ?? item))),
        ]),
        slots.default?.(),
        slots.action && h("footer", {}, slots.action()),
      ]);
  },
});
