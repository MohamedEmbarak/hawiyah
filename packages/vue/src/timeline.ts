import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import type { HeadingLevel, IconName } from "@hawiyah/core";
import { toneHasMeaning } from "@hawiyah/core/internal";
import { Badge } from "./badge.js";
import { Icon } from "./icon.js";
import { hasContent, headingTag, needText, ownText, rootLabel } from "./shared.js";
import type { Tone } from "./shared.js";

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  /** Machine-readable ISO value of the date; shown only through dateLabel. */
  dateTime?: string;
  dateLabel?: string;
  status?: "complete" | "current" | "upcoming";
  /** An icon in the marker. When one item has an icon, the marker of every item is a circle, with a dot where there is no icon. */
  icon?: IconName;
  /** The colour of the marker. Without it the status decides. A tone other than `neutral` and `primary` needs a `statusLabel`. */
  tone?: Tone | "primary";
  /** The state of this item in words, in place of `completeLabel` or `upcomingLabel`. With a `tone` it is a badge after the
   * title, and otherwise visually hidden. */
  statusLabel?: string;
  /** The person or the office. It stands before the date; `#byline` takes more than a text. */
  byline?: string;
}
export const Timeline = defineComponent({
  name: "HwTimeline",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly TimelineItem[]>, required: true },
    label: String,
    /** Level of the item titles, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
    /** `sm` for a side column or a card; `md` when not given. */
    size: String as PropType<"sm" | "md">,
    /** Visually hidden state text after the title of a complete item. */
    completeLabel: String,
    /** Visually hidden state text after the title of an upcoming item. */
    upcomingLabel: String,
  },
  setup(props, { attrs, slots }) {
    /** Text equivalent of the state; the current item is announced by aria-current. */
    const stateText = (status: TimelineItem["status"]) => status === "complete" ? needText("Timeline", "completeLabel", props.completeLabel) : status === "upcoming" ? needText("Timeline", "upcomingLabel", props.upcomingLabel) : undefined;
    const title = ({ title, status, statusLabel, tone }: TimelineItem) => {
      const own = toneHasMeaning(tone) ? needText("Timeline", "statusLabel", statusLabel, `an item has the tone "${tone}"`) : ownText("Timeline", "statusLabel", statusLabel);
      if (own && tone) return [title, " ", h(Badge, { tone }, () => own)];
      const words = own ?? stateText(status);
      return [title, words && h("span", { class: "hw-sr-only", "data-hw-timeline-status": "" }, ` ${words}`)];
    };
    return () => {
      const icons = props.items.some(({ icon }) => icon);
      return h(
        "ol",
        mergeProps({ role: "list" }, attrs, { class: "hw-timeline", "data-size": props.size ?? attrs["data-size"], "data-markers": icons ? "icon" : attrs["data-markers"], "aria-label": rootLabel("Timeline", props.label, attrs) }),
        props.items.map((item, index) => {
          const own = slots.byline?.({ item, index }), byline = hasContent(own) ? own : item.byline;
          return h(
            "li",
            {
              key: item.id,
              class: "hw-timeline-item",
              "data-state": item.status,
              "aria-current": item.status === "current" ? "step" : undefined,
            },
            [
              (icons || item.tone) && h("span", { class: "hw-timeline-marker", "data-tone": item.tone, "aria-hidden": "true" }, item.icon ? [h(Icon, { name: item.icon })] : undefined),
              h(headingTag(props.headingLevel, 3), {}, title(item)),
              byline && h("span", { class: "hw-timeline-byline" }, byline),
              byline && item.dateLabel && " ",
              item.dateLabel &&
                h("time", { datetime: item.dateTime }, item.dateLabel),
              item.description && h("p", {}, item.description),
              slots.item?.({ item, index }),
            ],
          );
        }),
      );
    };
  },
});
