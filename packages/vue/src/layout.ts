import type { HTMLAttributes, PropType, SlotsType } from "vue";
import { defineComponent, h, mergeProps } from "vue";
import { layoutStyles } from "@hawiyah/core";
import type { LayoutProps } from "@hawiyah/core";
import type { WithNativeAttributes } from "./native-attributes.js";
import type { PlainSlot } from "./shared.js";

export const layoutProps = {
  as: { type: String, default: "div" },
  gap: [Number, String, Object] as PropType<LayoutProps["gap"]>,
  padding: [Number, String, Object] as PropType<LayoutProps["padding"]>,
  align: String as PropType<LayoutProps["align"]>,
  justify: String as PropType<LayoutProps["justify"]>,
  wrap: { type: Boolean, default: undefined },
  columns: [Number, Object] as PropType<LayoutProps["columns"]>,
  minItemWidth: String,
  side: { type: String as PropType<LayoutProps["side"]>, default: "start" },
  sidebarWidth: String,
  collapseAt: {
    type: String as PropType<LayoutProps["collapseAt"]>,
    default: "md",
  },
  maxWidth: String,
  ratio: Number,
} as const;
function layout(name: string, className: string, tag = "div") {
  const component = defineComponent({
    name,
    inheritAttrs: false,
    props: { ...layoutProps, as: { type: String, default: tag } },
    slots: Object as SlotsType<{ default?: PlainSlot }>,
    setup(props, { attrs, slots }) {
      return () =>
        h(
          props.as,
          mergeProps(attrs, {
            class: className,
            style: layoutStyles(props),
            "data-side": props.side,
            "data-collapse-at": props.collapseAt,
          }),
          slots.default?.(),
        );
    },
  });
  return component as WithNativeAttributes<typeof component, HTMLAttributes>;
}
export const Container = layout("HwContainer", "hw-container");
export const Stack = layout("HwStack", "hw-stack");
export const Inline = layout("HwInline", "hw-inline");
export const Grid = layout("HwGrid", "hw-grid");
export const Columns = layout("HwColumns", "hw-columns");
export const Sidebar = layout("HwSidebar", "hw-sidebar");
export const Center = layout("HwCenter", "hw-center");
export const Spacer = layout("HwSpacer", "hw-spacer");
export const AspectRatio = layout("HwAspectRatio", "hw-aspect-ratio");
export const Section = layout("HwSection", "hw-section", "section");
