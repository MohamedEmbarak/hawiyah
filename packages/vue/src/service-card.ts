import { defineComponent, h } from "vue";
import type { PropType, VNodeArrayChildren } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { Badge } from "./badge.js";
import { cardAnchor, useCard } from "./card.js";
import type { DescriptionItem } from "./description-list.js";
import { headingTag, needText } from "./shared.js";

/** Service facts as a stacked description list; written inline so the markup does not follow DescriptionList's default variant. */
export function serviceFacts(metadata: readonly DescriptionItem[] | undefined) {
  return metadata?.length
    ? h("dl", { class: "hw-description-list" }, metadata.map((item, index) => h("div", { key: index }, [h("dt", {}, item.term), h("dd", {}, [item.description] as VNodeArrayChildren)])))
    : null;
}
/** One service. With `href` and no `#action` the card has its own link, named by `actionLabel` and the title, and the whole
 * card is its target. */
export const ServiceCard = defineComponent({
  name: "HwServiceCard",
  inheritAttrs: false,
  props: {
    title: { type: String, required: true },
    description: String,
    href: String,
    target: String,
    rel: String,
    actionLabel: String,
    category: String,
    metadata: Array as PropType<readonly DescriptionItem[]>,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
    variant: String as PropType<"default" | "flat" | "elevated" | "outlined" | "ghost" | "compact" | "featured">,
    disabled: Boolean,
  },
  setup(props, { attrs, slots, expose }) {
    const { owner, root } = useCard(props, attrs, expose);
    return () => {
      const linked = !slots.action && Boolean(props.href), id = `${owner.base()}-action`;
      return root([
        h("header", { class: "hw-card-header" }, [
          slots.icon && h("div", { class: "hw-icon-background hw-card-icon hw-service-card-icon", "data-variant": "featured", "data-size": "lg", "data-tone": "primary", "data-style": "light", "aria-hidden": "true" }, slots.icon()),
          h("div", {}, [
            props.category && h(Badge, {}, () => props.category),
            h(headingTag(props.headingLevel, 3), { class: "hw-card-title", id: owner.titleId() }, props.title),
          ]),
        ]),
        h("div", { class: "hw-card-body" }, [
          props.description && h("p", {}, props.description),
          serviceFacts(props.metadata),
          slots.default?.(),
        ]),
        (slots.action || linked) && h("footer", { class: "hw-card-footer" }, slots.action ? slots.action() : [cardAnchor(owner, { class: "hw-link hw-card-link", id, href: props.href, target: props.target, rel: props.rel, "aria-labelledby": `${id} ${owner.titleId()}` }, needText("ServiceCard", "actionLabel", props.actionLabel, "href is set and no action slot is given"))]),
      ], linked, "hw-service-card");
    };
  },
});
