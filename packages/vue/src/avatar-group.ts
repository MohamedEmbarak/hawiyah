import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import { Avatar } from "./avatar.js";
import { needText, optionalText, rootLabel } from "./shared.js";

export interface AvatarItem {
  name: string;
  src?: string;
  initials?: string;
  size?: "sm" | "md" | "lg" | "xl" | "40" | "64" | "80" | "120";
  variant?: "circle" | "square";
}
export const AvatarGroup = defineComponent({
  name: "HwAvatarGroup",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly AvatarItem[]>, required: true },
    max: { type: Number, default: 5 },
    label: String,
    getOverflowLabel: {
      type: Function as PropType<(count: number) => string>,
      required: true,
    },
  },
  setup(props, { attrs }) {
    return () => {
      const rounded = Math.floor(props.max);
      const max = Number.isNaN(rounded) ? 5 : Math.max(0, rounded);
      const overflowLabel = (count: number) => { const get = needText("AvatarGroup", "getOverflowLabel", props.getOverflowLabel); return get ? optionalText(get(count)) : undefined; };
      return h(
        "div",
        mergeProps(attrs, {
          class: "hw-avatar-group",
          role: "group",
          "aria-label": rootLabel("AvatarGroup", props.label, attrs),
        }),
        [
          ...props.items
            .slice(0, max)
            .map((item, index) => h(Avatar, { ...item, key: index })),
          props.items.length > max &&
            h(
              "span",
              {
                class: "hw-avatar",
                role: "img",
                "aria-label": overflowLabel(props.items.length - max),
              },
              `+${props.items.length - max}`,
            ),
        ],
      );
    };
  },
});
