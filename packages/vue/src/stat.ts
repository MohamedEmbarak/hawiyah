import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import type { IconName } from "@hawiyah/core";
import { FeaturedIcon } from "./featured-icon.js";
import { Icon } from "./icon.js";
import { hasContent, needText, ownText } from "./shared.js";

/** `#value` and `#trend` replace what is displayed; numbers are printed as given. `#label-end` is help beside the label, which
 * is not read as part of it, `#unit` a unit that is more than a text, `#chart` a chart that the application draws, and
 * `#actions` one link or one quiet button at the end. */
export const Stat = defineComponent({
  name: "HwStat",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    /** An icon before the label. It is decoration. */
    icon: String as PropType<IconName>,
    value: [String, Number],
    /** The unit of the value, such as "days", with a real space between the two. */
    unit: String,
    /** Whether the unit stands before or after the value. */
    unitPlacement: { type: String as PropType<"start" | "end">, default: "end" },
    description: String,
    trend: String,
    /** The arrow before the trend. What is good and what is bad says `trendTone`: fewer complaints are `down` and `success`. */
    trendDirection: String as PropType<"up" | "down" | "none">,
    /** The direction in words, such as "Up:". It is read before the trend, because the arrow is hidden from a screen reader. */
    trendLabel: String,
    /** What the chart shows, as a result: "Requests rose from 200 in January to 1,240 in June". A screen reader finds one
     * picture with this name. */
    chartLabel: String,
    /** `end` is a small chart beside the value, and below it where there is little room; `bottom` has the whole width. */
    chartPlacement: String as PropType<"end" | "bottom">,
    tone: String as PropType<"neutral" | "success" | "danger">,
    variant: String as PropType<"plain">,
    trendTone: String as PropType<"success" | "danger">,
  },
  setup(props, { attrs, slots }) {
    /** The content of a slot, or nothing when it renders nothing. */
    const filled = (name: string) => { const content = slots[name]?.(); return hasContent(content) ? content : undefined; };
    return () => {
      const { trendDirection } = props;
      const labelEnd = filled("label-end"), chart = filled("chart"), actions = filled("actions");
      const unit = filled("unit") ?? props.unit, measure = unit ? h("span", { class: "hw-stat-unit" }, unit) : undefined;
      const value = slots.value?.() ?? (props.value === undefined ? undefined : String(props.value));
      const number = () => h("bdi", {}, value);
      const trend = slots.trend ? filled("trend") : props.trend;
      const arrow = trendDirection === "up" ? "arrow-up-02" : trendDirection === "down" ? "arrow-down-02" : undefined;
      const direction = trend && (arrow ? needText("Stat", "trendLabel", props.trendLabel, `trendDirection is "${trendDirection}"`) : ownText("Stat", "trendLabel", props.trendLabel));
      const picture = chart && needText("Stat", "chartLabel", props.chartLabel, "a chart is given");
      return h("div", mergeProps(attrs, { class: "hw-stat", "data-tone": props.tone ?? attrs["data-tone"], "data-variant": props.variant ?? attrs["data-variant"] }), [
        props.icon ? h(FeaturedIcon, { icon: props.icon, size: "sm", tone: "primary" }) : undefined,
        h("span", { class: "hw-stat-label" }, props.label),
        labelEnd && h("span", { class: "hw-stat-label-end" }, labelEnd),
        h("strong", { class: "hw-stat-value" }, !measure ? value : props.unitPlacement === "start" ? [measure, " ", number()] : [number(), " ", measure]),
        props.description && h("p", { class: "hw-stat-description" }, props.description),
        trend && h("span", { class: "hw-stat-trend", "data-tone": props.trendTone, "data-direction": trendDirection }, [arrow && h(Icon, { name: arrow }), direction && h("span", { class: "hw-sr-only" }, `${direction} `), trend]),
        chart && h("div", { class: "hw-stat-chart", role: picture ? "img" : undefined, "aria-label": picture || undefined, "data-placement": props.chartPlacement }, chart),
        slots.default?.(),
        actions && h("div", { class: "hw-stat-actions" }, actions),
      ]);
    };
  },
});
