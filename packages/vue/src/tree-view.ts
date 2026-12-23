import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, ref, useId } from "vue";
import type { PropType } from "vue";
import { getDirection } from "@hawiyah/core";
import { createTypeahead, getNextEnabledIndex, isTypeaheadKey } from "@hawiyah/core/internal";
import { controlHandle, rootLabel, textOf, useValue } from "./shared.js";

export interface TreeNode {
  id: string;
  label: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}
export const TreeView = defineComponent({
  name: "HwTreeView",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly TreeNode[]>, required: true },
    label: String,
    modelValue: String,
    defaultValue: { type: String, default: "" },
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: {
      type: Array as PropType<readonly string[]>,
      default: () => [],
    },
    disabled: Boolean,
    getExpandLabel: [String, Function] as PropType<string | ((node: TreeNode) => string)>,
    getCollapseLabel: [String, Function] as PropType<string | ((node: TreeNode) => string)>,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:expanded": (_value: string[]) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const root = ref<HTMLElement>();
    expose(controlHandle(root, tree => tree.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')));
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const expanded = useValue(
      () => props.expanded,
      props.defaultExpanded,
      (v) => emit("update:expanded", [...v]),
    );
    const focused = ref("");
    const elements = new Map<string, HTMLElement>();
    const typeahead = createTypeahead();
    onBeforeUnmount(() => typeahead.reset());
    // Each tree item is named by its label span alone, so the toggle's name is not part of it.
    const base = `hw-${useId()}`;
    const labelId = (node: TreeNode) => `${base}-${encodeURIComponent(node.id)}`;
    type Visible = {
      node: TreeNode;
      depth: number;
      parent?: string;
      position: number;
      count: number;
    };
    const visible = computed(() => {
      const rows: Visible[] = [];
      const visit = (
        nodes: readonly TreeNode[],
        depth: number,
        parent?: string,
      ) =>
        nodes.forEach((node, index) => {
          rows.push({
            node,
            depth,
            parent,
            position: index + 1,
            count: nodes.length,
          });
          if (node.children && expanded.value.value.includes(node.id))
            visit(node.children, depth + 1, node.id);
        });
      visit(props.items, 1);
      return rows;
    });
    const focus = (id: string) => {
      focused.value = id;
      void nextTick(() => elements.get(id)?.focus());
    };
    const toggle = (id: string) =>
      expanded.set(
        expanded.value.value.includes(id)
          ? expanded.value.value.filter((value) => value !== id)
          : [...expanded.value.value, id],
      );
    return () =>
      h(
        "ul",
        mergeProps(attrs, {
          ref: root,
          class: "hw-tree-view",
          role: "tree",
          "aria-label": rootLabel("TreeView", props.label, attrs),
          "aria-disabled": props.disabled || undefined,
        }),
        visible.value.map((row, index) => {
          const branch = Boolean(row.node.children?.length);
          const isOpen = expanded.value.value.includes(row.node.id);
          const active = visible.value.some(
            (item) => item.node.id === focused.value && !item.node.disabled,
          )
            ? focused.value
            : (visible.value.find(
                (item) =>
                  item.node.id === model.value.value && !item.node.disabled,
              )?.node.id ??
              visible.value.find((item) => !item.node.disabled)?.node.id);
          return h(
            "li",
            {
              ref: (element: unknown) => {
                if (element) elements.set(row.node.id, element as HTMLElement);
                else elements.delete(row.node.id);
              },
              key: row.node.id,
              role: "treeitem",
              class: "hw-tree-item",
              "aria-labelledby": labelId(row.node),
              "aria-level": row.depth,
              "aria-posinset": row.position,
              "aria-setsize": row.count,
              "aria-expanded": branch ? isOpen : undefined,
              "aria-selected": model.value.value === row.node.id,
              "aria-disabled": props.disabled || row.node.disabled || undefined,
              tabindex: !props.disabled && active === row.node.id ? 0 : -1,
              style: { "--hw-tree-depth": row.depth - 1 },
              onFocus: () => {
                focused.value = row.node.id;
              },
              onClick: () => {
                if (!props.disabled && !row.node.disabled) {
                  model.set(row.node.id);
                  focus(row.node.id);
                }
              },
              onKeydown: (event: KeyboardEvent) => {
                if (props.disabled || row.node.disabled || event.isComposing) return;
                const forward =
                  getDirection(event.currentTarget as Element) === "rtl"
                    ? "ArrowLeft"
                    : "ArrowRight";
                const back =
                  forward === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
                if (
                  ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
                ) {
                  event.preventDefault();
                  const next = getNextEnabledIndex(
                    index,
                    event.key,
                    visible.value.map((item) => item.node),
                    "ltr",
                    "vertical",
                    false,
                  );
                  if (next >= 0) focus(visible.value[next]!.node.id);
                } else if (event.key === forward && branch) {
                  event.preventDefault();
                  if (!isOpen) toggle(row.node.id);
                  else {
                    const child = row.node.children?.find(
                      (node) => !node.disabled,
                    );
                    if (child) focus(child.id);
                  }
                } else if (event.key === back) {
                  event.preventDefault();
                  if (branch && isOpen) toggle(row.node.id);
                  else if (row.parent) focus(row.parent);
                } else if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  model.set(row.node.id);
                } else if (isTypeaheadKey(event)) {
                  // Type-ahead over the visible (expanded) nodes only.
                  const labels = visible.value.map((item) => elements.get(item.node.id)?.lastElementChild?.textContent ?? "");
                  const next = typeahead.next(event.key, labels, index, (position) => Boolean(visible.value[position]!.node.disabled));
                  if (next >= 0) {
                    event.preventDefault();
                    focus(visible.value[next]!.node.id);
                  }
                }
              },
            },
            [
              branch &&
                h(
                  "button",
                  {
                    type: "button",
                    class: "hw-tree-toggle",
                    tabindex: -1,
                    disabled: props.disabled || row.node.disabled,
                    "aria-label": isOpen
                      ? textOf("TreeView", "getCollapseLabel", props.getCollapseLabel, [row.node])
                      : textOf("TreeView", "getExpandLabel", props.getExpandLabel, [row.node]),
                    onClick: (event: MouseEvent) => {
                      event.stopPropagation();
                      toggle(row.node.id);
                      focus(row.node.id);
                    },
                  },
                  h('span', { class: 'hw-icon', 'data-icon': isOpen ? 'minus-sign' : 'add-01', 'data-size': 'sm', 'aria-hidden': 'true' }),
                ),
              h("span", { id: labelId(row.node) }, row.node.label),
            ],
          );
        }),
      );
  },
});
