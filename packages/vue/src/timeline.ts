import { defineComponent, h, mergeProps } from "vue";
import type { PropType, Slot, SlotsType } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { headingTag, rootLabel } from "./shared.js";

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  /** Machine-readable ISO value of the date; shown only through dateLabel. */
  dateTime?: string;
  dateLabel?: string;
  status?: "complete" | "current" | "upcoming";
}
export const Timeline = defineComponent({
  name: "HwTimeline",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly TimelineItem[]>, required: true },
    label: String,
    /** Level of the item titles, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
  },
  slots: Object as SlotsType<{ item?: Slot<{ item: TimelineItem; index: number }> }>,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "ol",
        mergeProps(attrs, { class: "hw-timeline", "aria-label": rootLabel("Timeline", props.label, attrs) }),
        props.items.map((item, index) =>
          h(
            "li",
            {
              key: item.id,
              class: "hw-timeline-item",
              "data-state": item.status,
              "aria-current": item.status === "current" ? "step" : undefined,
            },
            [
              h(headingTag(props.headingLevel, 3), {}, item.title),
              item.dateLabel &&
                h("time", { datetime: item.dateTime }, item.dateLabel),
              item.description && h("p", {}, item.description),
              slots.item?.({ item, index }),
            ],
          ),
        ),
      );
  },
});
