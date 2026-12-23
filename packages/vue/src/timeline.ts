import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { headingTag, needText, rootLabel } from "./shared.js";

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
    /** Visually hidden state text after the title of a complete item. */
    completeLabel: String,
    /** Visually hidden state text after the title of an upcoming item. */
    upcomingLabel: String,
  },
  setup(props, { attrs, slots }) {
    /** Text equivalent of the state; the current item is announced by aria-current. */
    const stateText = (status: TimelineItem["status"]) => {
      const words = status === "complete" ? needText("Timeline", "completeLabel", props.completeLabel) : status === "upcoming" ? needText("Timeline", "upcomingLabel", props.upcomingLabel) : undefined;
      return words && h("span", { class: "hw-sr-only", "data-hw-timeline-status": "" }, ` ${words}`);
    };
    return () =>
      h(
        "ol",
        mergeProps({ role: "list" }, attrs, { class: "hw-timeline", "aria-label": rootLabel("Timeline", props.label, attrs) }),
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
              h(headingTag(props.headingLevel, 3), {}, [item.title, stateText(item.status)]),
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
