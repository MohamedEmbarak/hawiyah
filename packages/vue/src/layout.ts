import type { ComponentObjectPropsOptions, FieldsetHTMLAttributes, FormHTMLAttributes, HTMLAttributes, OlHTMLAttributes, PropType } from "vue";
import { defineComponent, h, mergeProps } from "vue";
import { layoutItemStyles, layoutStyles } from "@hawiyah/core";
import type { LayoutElement, LayoutItemProps, LayoutOwnProps, LayoutProps, LayoutSharedProps } from "@hawiyah/core";
import { checkLayoutProps, getLayoutAttributes, getLayoutRole, hasText } from "@hawiyah/core/internal";
import type { WithNativeAttributes } from "./native-attributes.js";

const sharedProps = {
  hideBelow: String as PropType<LayoutSharedProps["hideBelow"]>,
  hideFrom: String as PropType<LayoutSharedProps["hideFrom"]>,
  queryContainer: Boolean,
} as const;
export const layoutProps = {
  gap: [Number, String, Object] as PropType<LayoutProps["gap"]>,
  rowGap: [Number, String, Object] as PropType<LayoutProps["rowGap"]>,
  columnGap: [Number, String, Object] as PropType<LayoutProps["columnGap"]>,
  padding: [Number, String, Object] as PropType<LayoutProps["padding"]>,
  paddingBlock: [Number, String, Object] as PropType<LayoutProps["paddingBlock"]>,
  paddingInline: [Number, String, Object] as PropType<LayoutProps["paddingInline"]>,
  direction: [String, Object] as PropType<LayoutProps["direction"]>,
  align: [String, Object] as PropType<LayoutProps["align"]>,
  justify: [String, Object] as PropType<LayoutProps["justify"]>,
  wrap: { type: [Boolean, Object] as PropType<LayoutProps["wrap"]>, default: undefined },
  columns: [Number, Object] as PropType<LayoutProps["columns"]>,
  minItemWidth: String,
  side: String as PropType<LayoutProps["side"]>,
  sidebarWidth: String,
  collapseAt: String as PropType<LayoutProps["collapseAt"]>,
  maxWidth: String,
  ratio: Number,
  ...sharedProps,
} as const;

/** What the elements in `as` take themselves. */
type ElementAttributes = HTMLAttributes & FormHTMLAttributes & FieldsetHTMLAttributes & OlHTMLAttributes;
type Given = LayoutProps & LayoutOwnProps & { as: LayoutElement; label?: string };
/** `own` are the props of this layout alone. `check` reports in development what cannot work together. */
function layout<Own extends ComponentObjectPropsOptions>(name: string, className: string, own: Own, tag: LayoutElement = "div", check?: (props: Given) => void) {
  // `side` and `collapseAt` count for two layouts.
  const sides = className === "hw-sidebar" || className === "hw-columns";
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { ...layoutProps, as: { type: String as PropType<LayoutElement>, default: tag }, ...own },
    setup(props, { attrs, slots }) {
      const given = props as unknown as Given;
      return () => {
        check?.(given);
        const { as, label, ...layout } = given;
        return h(
          as,
          mergeProps({ class: className, style: layoutStyles(layout) }, attrs, {
            role: attrs.role ?? getLayoutRole(as) ?? (label && as === "div" ? "region" : undefined),
            ...(label && !hasText(attrs["aria-label"]) ? { "aria-label": label } : {}),
            ...getLayoutAttributes(sides ? layout : { ...layout, side: undefined, collapseAt: undefined }),
          }),
          slots.default?.(),
        );
      };
    },
  });
}
type Layout<Component extends new (...args: never[]) => { $props: object }> = WithNativeAttributes<Component, ElementAttributes>;

const ContainerBase = layout("HwContainer", "hw-container", { size: String as PropType<LayoutOwnProps["size"]> });
/** The width of the page with the space at its sides. */
export const Container = ContainerBase as unknown as Layout<typeof ContainerBase>;
const StackBase = layout("HwStack", "hw-stack", { dividers: Boolean }, "div", props => checkLayoutProps("Stack", props));
/** Children below each other, or side by side with `direction`. */
export const Stack = StackBase as unknown as Layout<typeof StackBase>;
const InlineBase = layout("HwInline", "hw-inline", { dividers: Boolean }, "div", props => checkLayoutProps("Inline", props));
/** Children in a row that wraps, centred on each other. */
export const Inline = InlineBase as unknown as Layout<typeof InlineBase>;
const GridBase = layout("HwGrid", "hw-grid", {});
/** Columns of equal width: a number for each step, or `minItemWidth` for as many as fit. */
export const Grid = GridBase as unknown as Layout<typeof GridBase>;
const ColumnsBase = layout("HwColumns", "hw-columns", { template: String as PropType<LayoutOwnProps["template"]>, sticky: Boolean }, "div", props => checkLayoutProps("Columns", props));
/** Columns of equal width, or a main column with a narrower one beside it. */
export const Columns = ColumnsBase as unknown as Layout<typeof ColumnsBase>;
const SidebarBase = layout("HwSidebar", "hw-sidebar", {});
/** A narrow column, the first child, beside the content, the second one. */
export const Sidebar = SidebarBase as unknown as Layout<typeof SidebarBase>;
const CenterBase = layout("HwCenter", "hw-center", {});
export const Center = CenterBase as unknown as Layout<typeof CenterBase>;
const AspectRatioBase = layout("HwAspectRatio", "hw-aspect-ratio", { fit: String as PropType<LayoutOwnProps["fit"]> });
/** A box of a fixed ratio for one picture, video or map. */
export const AspectRatio = AspectRatioBase as unknown as Layout<typeof AspectRatioBase>;
const SectionBase = layout("HwSection", "hw-section", { tone: String as PropType<LayoutOwnProps["tone"]>, label: String }, "section");
/** A part of the page with space around its content. `label` is its name for a screen reader and makes it a landmark; with a
 * heading `aria-labelledby` is better. */
export const Section = SectionBase as unknown as Layout<typeof SectionBase>;

const SpacerBase = defineComponent({
  name: "HwSpacer",
  inheritAttrs: false,
  props: layoutProps,
  setup: (props, { attrs }) => () => h("div", mergeProps({ class: "hw-spacer", style: layoutStyles(props) }, attrs, { "aria-hidden": "true", ...getLayoutAttributes({ hideBelow: props.hideBelow, hideFrom: props.hideFrom }) })),
});
/** Free space between two children of a row or a column. It has no content and is not read. */
export const Spacer = SpacerBase as unknown as WithNativeAttributes<typeof SpacerBase, HTMLAttributes>;

const GridItemBase = defineComponent({
  name: "HwGridItem",
  inheritAttrs: false,
  props: {
    span: [Number, String, Object] as PropType<LayoutItemProps["span"]>,
    start: [Number, Object] as PropType<LayoutItemProps["start"]>,
    as: { type: String as PropType<LayoutElement>, default: "div" },
    ...sharedProps,
  },
  setup: (props, { attrs, slots }) => () => h(props.as, mergeProps({ class: "hw-grid-item", style: layoutItemStyles(props) }, attrs, { role: attrs.role ?? getLayoutRole(props.as), ...getLayoutAttributes({ hideBelow: props.hideBelow, hideFrom: props.hideFrom, queryContainer: props.queryContainer }) }), slots.default?.()),
});
/** A cell of a Grid that takes several columns or begins in one of them. */
export const GridItem = GridItemBase as unknown as Layout<typeof GridItemBase>;
