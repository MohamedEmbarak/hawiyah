import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, useId } from "vue";
import type { PropType } from "vue";
import { getDirection } from "@hawiyah/core";
import type { IconName } from "@hawiyah/core";
import { checkTreeNodes, createTreeStatusReader, createTypeahead, getTreeCommand, getTreeFallback, getTreePress, getTreeRange, getTreeRows, getTreeSelection, getTreeTabStop, hasTreeStatus, isTreeRowAvailable, prepareAnnouncer, toggleTreeSelection, toggleWholeTree } from "@hawiyah/core/internal";
import type { TreeRow } from "@hawiyah/core/internal";
import { Icon } from "./icon.js";
import { controlHandle, cssValue, listener, listens, needText, rootLabel, textOf, useFormReset, useValue } from "./shared.js";

export interface TreeNode {
  id: string;
  /** Names the row, and its first letters find it, also where the slot `item` displays it in another way. */
  label: string;
  disabled?: boolean;
  /** `false` for a node that only groups others: a press opens or closes it, and it is never the value. */
  selectable?: boolean;
  /** An icon before the label. */
  icon?: IconName;
  children?: readonly TreeNode[];
  /** There are children that are not loaded yet: the node opens, and `update:expanded` tells when to load them. */
  hasChildren?: boolean;
  /** The children load, or could not be loaded. A row below the open node says so. */
  status?: "loading" | "error";
  /** Every child, where a search has left only some of them in `children`. `filterTree` writes it. */
  allChildren?: readonly TreeNode[];
}
type Value = string | readonly string[];
const asList = (value: Value): readonly string[] => typeof value === "string" ? value ? [value] : [] : value;
const whenLoading = "a node has hasChildren or status";

export const TreeView = defineComponent({
  name: "HwTreeView",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly TreeNode[]>, required: true },
    label: String,
    /** The text in place of the nodes while there are none. */
    emptyMessage: { type: String, required: true },
    /** Several nodes can be checked, and the value is a list: every checked node in the order of the tree, and after them the ids that are not in `items`. */
    multiple: Boolean,
    /** With `multiple`, a branch is checked with the available nodes below it. */
    cascade: { type: Boolean, default: true },
    modelValue: [String, Array] as PropType<Value>,
    /** No declared default: the empty value is '' and with `multiple` []. */
    defaultValue: [String, Array] as PropType<Value>,
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: {
      type: Array as PropType<readonly string[]>,
      default: () => [],
    },
    disabled: Boolean,
    /** Name of the form field that carries the value. With `multiple` there is one field for each checked node. */
    name: String,
    /** Id of the form of that field, when the tree stands outside of it. */
    form: String,
    getExpandLabel: [String, Function] as PropType<string | ((node: TreeNode) => string)>,
    getCollapseLabel: [String, Function] as PropType<string | ((node: TreeNode) => string)>,
    /** The rows below a branch that loads and below one that could not be loaded. Required with `hasChildren` or `status`. */
    loadingMessage: String,
    errorMessage: String,
    /** What a press on the row of the error does. Required while a retry listener is bound. */
    retryLabel: String,
    // A listener is also a rendering input: the row of the error offers another try only while @retry is bound.
    onRetry: listener<[id: string]>(),
  },
  emits: {
    "update:modelValue": (_value: string | string[]) => true,
    "update:expanded": (_value: string[]) => true,
  },
  setup(props, { attrs, emit, expose, slots }) {
    const root = ref<HTMLElement>();
    expose(controlHandle(root, tree => tree.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')));
    const initial = (): Value => props.defaultValue ?? (props.multiple ? [] : "");
    const model = useValue(
      () => props.modelValue,
      initial(),
      (v) => emit("update:modelValue", typeof v === "string" ? v : [...v]),
    );
    const expanded = useValue(
      () => props.expanded,
      props.defaultExpanded,
      (v) => emit("update:expanded", [...v]),
    );
    const selection = computed(() => props.multiple ? getTreeSelection(props.items, asList(model.value.value), props.cascade) : undefined);
    const rows = computed(() => getTreeRows(props.items, expanded.value.value));
    const focused = ref<string>();
    const tabStop = computed(() => props.disabled ? undefined : getTreeTabStop(rows.value, focused.value, id => selection.value ? selection.value.states.get(id) === true : id === model.value.value));
    const elements = new Map<string, HTMLElement>();
    const typeahead = createTypeahead();
    onBeforeUnmount(() => typeahead.reset());
    useFormReset(root, () => { focused.value = undefined; model.set(initial()); });
    const focus = (key: string) => { focused.value = key; elements.get(key)?.focus(); };

    // The row in focus can go while its children load or after a search. The focus then goes to the branch that is still there.
    let shown = rows.value, lost: string | undefined;
    onBeforeUpdate(() => {
      const active = (root.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement ?? null;
      lost = root.value?.contains(active) ? [...elements].find(([, element]) => element.contains(active))?.[0] : undefined;
    });
    const say = createTreeStatusReader();
    let message: Partial<Record<"loading" | "error", string>> = {};
    const settle = () => {
      const before = shown; shown = rows.value;
      if (hasTreeStatus(props.items)) prepareAnnouncer();
      say(shown, status => message[status]);
      if (lost === undefined || elements.has(lost)) return;
      const branch = getTreeFallback(before, shown, lost); lost = undefined;
      if (branch !== undefined && !props.disabled) focus(branch);
    };
    onMounted(settle);
    onUpdated(settle);

    /** The last row that a press changed: where a range starts. */
    let anchor: string | undefined;
    const check = (key: string, next: (checked: readonly string[]) => readonly string[]) => { anchor = key; model.set(next(asList(model.asked()))); };
    const toggleCheck = (key: string) => check(key, checked => toggleTreeSelection(props.items, checked, key, props.cascade));
    const toggle = (key: string, open = !expanded.asked().includes(key)) => {
      const held = expanded.asked();
      expanded.set(open ? [...new Set([...held, key])] : held.filter(other => other !== key));
    };
    const press = (row: TreeRow<TreeNode>) => {
      const action = getTreePress(row, props.multiple);
      if (action === "select") model.set(row.key);
      else if (action === "check") toggleCheck(row.key);
      else if (action === "toggle") toggle(row.key);
      else if (action === "retry") (emit as (event: string, id: string) => void)("retry", row.node.id);
    };
    const keydown = (event: KeyboardEvent, row: TreeRow<TreeNode>, index: number) => {
      const words = ({ status, node }: TreeRow) => status ? message[status] ?? "" : (node as TreeNode).label;
      const command = props.disabled ? undefined : getTreeCommand(event, { rows: rows.value, index, direction: getDirection(event.currentTarget as Element), multiple: props.multiple, typeahead, getText: words });
      if (!command) return;
      event.preventDefault();
      if (command.type === "focus") focus(command.key);
      else if (command.type === "extend") { focus(command.key); toggleCheck(command.key); }
      else if (command.type === "toggle") toggle(row.key, !row.open);
      else if (command.type === "press") press(row);
      else if (command.type === "range") { const range = getTreeRange(rows.value, anchor, row.key); check(row.key, checked => checkTreeNodes(props.items, checked, range, props.cascade)); }
      else if (command.type === "all") model.set(toggleWholeTree(props.items, asList(model.asked()), props.cascade));
    };

    // Each tree item is named by its label span alone, so the toggle's name is not part of it.
    const base = `hw-${useId()}`;
    const renderRow = (row: TreeRow<TreeNode>, index: number, retry: string | undefined) => {
      const { key, node, level, branch, open, status } = row;
      const item = {
        key, role: "treeitem", "aria-level": level, tabindex: tabStop.value === key ? 0 : -1, ...cssValue("--hw-tree-depth", level - 1),
        ref: (element: unknown) => { if (element) elements.set(key, element as HTMLElement); else elements.delete(key); },
        onFocus: () => { focused.value = key; },
        onClick: () => { if (props.disabled || !isTreeRowAvailable(row)) return; focus(key); press(row); },
        onKeydown: (event: KeyboardEvent) => keydown(event, row, index),
      };
      if (status) return h("li", { ...item, class: "hw-tree-item hw-tree-status", "aria-disabled": props.disabled || status === "loading" || undefined }, [
        status === "loading" ? h("span", { class: "hw-spinner", "aria-hidden": "true" }) : null,
        h("span", { class: "hw-tree-label" }, [message[status], ...(status === "error" && retry ? [" ", h("span", { class: "hw-tree-retry" }, retry)] : [])]),
      ]);
      const off = props.disabled || node.disabled, state = selection.value?.states.get(key), labelId = `${base}-${encodeURIComponent(key)}`;
      const selected = selection.value ? state === true : node.selectable !== false && model.value.value === key;
      return h("li", {
        ...item, class: "hw-tree-item", "aria-labelledby": labelId, "aria-posinset": row.position, "aria-setsize": row.count, "aria-expanded": branch ? open : undefined, "aria-busy": (open && node.status === "loading") || undefined,
        "aria-selected": props.multiple || node.selectable === false ? undefined : selected, "aria-checked": state, "aria-disabled": off || undefined,
      }, [
        branch ? h("button", {
          type: "button", class: "hw-tree-toggle", tabindex: -1, disabled: off,
          "aria-label": open ? textOf("TreeView", "getCollapseLabel", props.getCollapseLabel, [node]) : textOf("TreeView", "getExpandLabel", props.getExpandLabel, [node]),
          onClick: (event: MouseEvent) => { event.stopPropagation(); focus(key); toggle(key); },
        }, h(Icon, { name: "arrow-down-01", size: "sm" })) : null,
        state === undefined ? null : h("span", { class: "hw-tree-checkbox", "aria-hidden": "true" }),
        node.icon ? h(Icon, { name: node.icon, size: "sm" }) : null,
        h("span", { class: "hw-tree-label", id: labelId }, slots.item?.({ item: node, index: row.position - 1, level, expanded: open, selected }) ?? node.label),
      ]);
    };
    // A list holds nothing but its rows, so the fields of the form stand in a row that nobody sees.
    const renderFields = () => {
      const { name, form, disabled } = props, field = (value: string) => h("input", { type: "hidden", name, form, value, disabled });
      if (!name && !form) return null;
      // Without a checked node the disabled one still says which form resets the tree.
      return h("li", { key: "\0fields", hidden: true }, selection.value ? [h("input", { type: "hidden", form, disabled: true }), ...selection.value.value.map(field)] : [field(model.value.value as string)]);
    };
    return () => {
      const empty = needText("TreeView", "emptyMessage", props.emptyMessage), loads = hasTreeStatus(props.items), filled = rows.value.length > 0;
      message = loads ? { loading: needText("TreeView", "loadingMessage", props.loadingMessage, whenLoading), error: needText("TreeView", "errorMessage", props.errorMessage, whenLoading) } : {};
      const retry = loads && listens(props.onRetry) ? needText("TreeView", "retryLabel", props.retryLabel, "a retry listener is bound") : undefined;
      return h(
        "ul",
        mergeProps(attrs, {
          ref: root,
          class: "hw-tree-view",
          "aria-label": rootLabel("TreeView", props.label, attrs),
          ...(filled && { role: "tree", "aria-multiselectable": props.multiple || undefined, "aria-disabled": props.disabled || undefined }),
        }),
        [...(filled ? rows.value.map((row, index) => renderRow(row, index, retry)) : [empty ? h("li", { key: "\0empty", class: "hw-tree-empty" }, empty) : null]), renderFields()],
      );
    };
  },
});
