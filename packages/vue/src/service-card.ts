import { defineComponent, h, mergeProps } from "vue";
import type { PropType, SlotsType, VNodeArrayChildren } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { Badge } from "./badge.js";
import { Card } from "./card.js";
import { Link } from "./link.js";
import type { DescriptionItem } from "./description-list.js";
import { headingTag, needText } from "./shared.js";
import type { PlainSlot } from "./shared.js";

/** Service facts as a stacked description list; written inline so the markup does not follow DescriptionList's default variant. */
export function serviceFacts(metadata: readonly DescriptionItem[] | undefined) {
  return metadata?.length
    ? h("dl", { class: "hw-description-list" }, metadata.map((item, index) => h("div", { key: index }, [h("dt", {}, item.term), h("dd", {}, [item.description] as VNodeArrayChildren)])))
    : null;
}
export const ServiceCard = defineComponent({
  name: "HwServiceCard",
  inheritAttrs: false,
  props: {
    title: { type: String, required: true },
    description: String,
    href: String,
    actionLabel: String,
    category: String,
    metadata: Array as PropType<readonly DescriptionItem[]>,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
  },
  slots: Object as SlotsType<{ icon?: PlainSlot; default?: PlainSlot; action?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    return () =>
      h(Card, mergeProps(attrs, { class: "hw-service-card" }), {
        header: () => [
          slots.icon && h("div", { class: "hw-service-card-icon", "aria-hidden": "true" }, slots.icon()),
          h("div", {}, [
            props.category && h(Badge, {}, () => props.category),
            h(headingTag(props.headingLevel, 3), {}, props.title),
          ]),
        ],
        default: () => [
          props.description && h("p", {}, props.description),
          serviceFacts(props.metadata),
          slots.default?.(),
        ],
        footer: slots.action || props.href ? () =>
          slots.action?.() ??
          h(Link, { href: props.href }, () => needText("ServiceCard", "actionLabel", props.actionLabel, "href is set and no action slot is given")) : undefined,
      });
  },
});
