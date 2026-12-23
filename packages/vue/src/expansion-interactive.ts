import {
  computed,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  watch,
  watchEffect,
} from "vue";
import type { PropType, Ref, VNodeChild } from "vue";
import { getDirection } from "@hawiyah/core";
import { createTypeahead, focusClickedTrigger, getNextEnabledIndex, isTypeaheadKey, keepPanelInView, restoreFocus, observeReadonlyChoice, prepareToastDismissFocus } from "@hawiyah/core/internal";
import type { HeadingLevel, Option } from "@hawiyah/core";
import { Button, type ButtonVariant } from "./forms.js";
import { Dialog } from "./interactive.js";
import { joinIds, nativeToggle, needText, optionalText, requiredMarker, rootLabel, textOf, useFailedSubmission, useFormReset, useValue, validity, withoutName } from "./shared.js";

export const ToggleGroup = defineComponent({
  name: "HwToggleGroup",
  inheritAttrs: false,
  props: {
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Legend text; optional only when aria-label or aria-labelledby names the group. */
    label: String,
    hint: String,
    error: String,
    /** Single selection: every radio is required. Multiple: at least one option, with `requiredMessage`. */
    required: Boolean,
    /** Custom validity message while a required multiple group has no option. */
    requiredMessage: String,
    name: String,
    form: String,
    modelValue: [String, Array] as PropType<string | readonly string[]>,
    /** No declared default: the empty value is '' in single mode and [] in multiple mode. */
    defaultValue: [String, Array] as PropType<string | readonly string[]>,
    multiple: Boolean,
    disabled: Boolean,
    readonly: Boolean,
    /** Hides the legend visually; it stays the accessible name of the group. */
    labelHidden: Boolean,
    variant: {
      type: String as PropType<"segmented" | "outline">,
      default: "segmented",
    },
  },
  emits: { "update:modelValue": (_value: string | string[]) => true },
  setup(props, { attrs, emit }) {
    const id = `hw-${useId()}`;
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    const failed = ref(false);
    useFailedSubmission(group, failed);
    let guards: ReturnType<typeof observeReadonlyChoice>[]=[];
    const bindGuards=()=>{guards.forEach(guard=>guard.destroy());guards=Array.from(group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [],observeReadonlyChoice);};
    onMounted(bindGuards);onUpdated(bindGuards);onBeforeUnmount(()=>guards.forEach(guard=>guard.destroy()));
    const empty = (): string | readonly string[] => props.multiple ? [] : "";
    const model = useValue(
      () => props.modelValue,
      props.defaultValue ?? empty(),
      (v) => emit("update:modelValue", typeof v === "string" ? v : [...v]),
    );
    // The radios show the state: after a reset, and after a choice that a controlled value did not follow.
    const syncRadios = () => {
      group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => {
        radio.checked = radio.value === model.value.value;
      });
    };
    useFormReset(element, () => model.set(props.defaultValue ?? empty()), syncRadios);
    const submitted = computed(() => Array.isArray(model.value.value) ? model.value.value.filter(value => props.options.some(option => option.value === value && !option.disabled)) : []);
    // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
    const constraint = ref<HTMLInputElement>();
    watchEffect(() => {
      constraint.value?.setCustomValidity(validity("ToggleGroup", "requiredMessage", Boolean(!props.disabled && !submitted.value.length), props.requiredMessage, "multiple and required are set"));
    }, { flush: "post" });
    return () => {
      // A forwarded aria-label or aria-labelledby names the group; otherwise `label` is required text.
      const legend = optionalText(attrs["aria-label"]) || optionalText(attrs["aria-labelledby"])
        ? optionalText(props.label) : needText("ToggleGroup", "label", props.label);
      return h(
        "fieldset",
        mergeProps(attrs, {
          class: "hw-toggle-group",ref:group,"data-hw-readonly":props.readonly || undefined,
          "data-variant": props.variant,
          disabled: props.disabled,
          "aria-describedby": joinIds(attrs["aria-describedby"], props.hint && `${id}-hint`, props.error && `${id}-error`),
          "aria-invalid": props.error || failed.value ? true : attrs["aria-invalid"],
        }),
        [
          legend ? h("legend", { class: props.labelHidden ? "hw-label hw-sr-only" : "hw-label" }, [legend, props.required && requiredMarker()]) : null,
          props.multiple
            ? h("input", { ref: element, type: "hidden", form: props.form, disabled: true })
            : null,
          props.multiple && props.required
            ? h("input", {
                ref: constraint, type: "checkbox", class: "hw-sr-only", tabindex: -1, "aria-hidden": "true", form: props.form,
                onFocus: () => group.value?.querySelector<HTMLElement>("button:not(:disabled)")?.focus(),
              })
            : null,
          ...props.options.map((option, index) => {
            const selected = props.multiple
              ? Array.isArray(model.value.value) &&
                model.value.value.includes(option.value)
              : model.value.value === option.value;
            const disabled = props.disabled || option.disabled;
            return props.multiple
              ? h(
                  Button,
                  {
                    key: option.value,
                    variant: "secondary",
                    disabled,
                    "aria-pressed": selected,
                    "aria-disabled": props.readonly || undefined,
                    onClick: () => {
                      if (disabled || props.readonly) return;
                      const held = model.asked(), values = Array.isArray(held) ? held : [];
                      model.set(
                        values.includes(option.value)
                          ? values.filter((value) => value !== option.value)
                          : [...values, option.value],
                      );
                    },
                  },
                  () => option.label,
                )
              : h(
                  "label",
                  { key: option.value },
                  [
                    h("input", {
                      ref: index === 0 ? element : undefined,
                      type: "radio",
                      name: props.name ?? id,
                      form: props.form,
                      value: option.value,
                      required: props.required || undefined,
                      checked: selected,readOnly:props.readonly,"aria-disabled":props.readonly || undefined,
                      disabled,
                      onClick: (event: MouseEvent) => {
                        if (props.readonly) event.preventDefault();
                      },
                      onChange: () => {
                        if (!disabled && !props.readonly) {
                          model.set(option.value);
                          void nextTick(syncRadios);
                        }
                      },
                    }),
                    option.label,
                  ],
                );
          }),
          props.hint && h("p", { class: "hw-hint", id: `${id}-hint` }, props.hint),
          props.error && h("p", { class: "hw-error", id: `${id}-error` }, props.error),
          ...(props.multiple
            ? submitted.value.map((value) =>
                h("input", {
                  type: "hidden",
                  name: props.name,
                  form: props.form,
                  value,
                  disabled: props.disabled,
                }),
              )
            : []),
        ],
      );
    };
  },
});
/** Shifts the open panel back inside the viewport after it is rendered and on resize. */
function usePanelInView(panel: Ref<HTMLElement | undefined>, open: () => boolean, align: () => string) {
  let release: (() => void) | undefined;
  const place = () => { release?.(); release = open() && panel.value ? keepPanelInView(panel.value) : undefined; };
  onMounted(place);
  watch([open, align], place, { flush: "post" });
  onBeforeUnmount(() => release?.());
}
/** Focus that is inside the panel when it closes returns to the trigger, whoever closed it: a method, or a control of the content
 * through the state of the application. The function it returns closes without that: the reader goes elsewhere. */
function useFocusReturn(panel: Ref<HTMLElement | undefined>, open: () => boolean, trigger: () => HTMLElement | null | undefined) {
  let leaving = false;
  // Before the render, while the panel is still displayed.
  watch(open, (now) => { if (!now && !leaving && panel.value?.contains(panel.value.ownerDocument.activeElement)) restoreFocus(trigger()); });
  return (close: () => void) => { leaving = true; close(); void nextTick(() => { leaving = false; }); };
}
/** A disabled popup is closed and says so, whether `disabled` or the open state came last. */
function useClosedWhileDisabled(blocked: () => boolean, close: () => void) {
  onMounted(() => { if (blocked()) close(); });
  watch(blocked, (now) => { if (now) close(); });
}
export const Popover = defineComponent({
  name: "HwPopover",
  inheritAttrs: false,
  props: {
    /** Accessible name of the panel; not required when aria-label or aria-labelledby names it. Prints nothing. */
    label: String,
    /** Text of the packaged trigger; required unless the `trigger` slot is given. */
    triggerLabel: String,
    triggerVariant: { type: String as PropType<ButtonVariant>, default: "secondary" },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    /** The edge of the trigger that the panel lines up with. */
    align: { type: String as PropType<"start" | "end">, default: "start" },
  },
  emits: { "update:open": (_value: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}`;
    const root = ref<HTMLElement>();
    const panel = ref<HTMLElement>();
    // The trigger may be the application's own element, so it is found through the panel it controls.
    const trigger = () => root.value?.querySelector<HTMLElement>(`[aria-controls="${id}"]`);
    const model = useValue(
      () => props.open,
      props.defaultOpen,
      (v) => emit("update:open", v),
    );
    const shown = computed(() => model.value.value && !props.disabled);
    const close = (focus = false) => {
      if (focus) restoreFocus(trigger());
      model.set(false);
    };
    usePanelInView(panel, () => shown.value, () => props.align);
    const leave = useFocusReturn(panel, () => shown.value, trigger);
    const outside = (event: Event) => {
      if (model.value.value && !root.value?.contains(event.target as Node))
        leave(close);
    };
    useClosedWhileDisabled(() => props.disabled && model.value.value, close);
    onMounted(() =>
      root.value?.ownerDocument.addEventListener("pointerdown", outside),
    );
    onBeforeUnmount(() =>
      root.value?.ownerDocument.removeEventListener("pointerdown", outside),
    );
    expose({
      close: () => close(),
      show: () => {
        if (!props.disabled) model.set(true);
      },
    });
    // `disabled` is left out while false, so that the disabled state of the application's own element stands.
    const triggerAttrs = () => ({
      ...(props.disabled ? { disabled: true } : {}),
      "aria-expanded": shown.value,
      "aria-controls": id,
      onClick: () => { if (!props.disabled) { focusClickedTrigger(trigger()); model.set(!model.asked()); } },
    });
    return () =>
      h(
        "div",
        mergeProps(withoutName(attrs), {
          ref: root,
          class: "hw-popover",
          "data-align": props.align,
          onKeydown: (event: KeyboardEvent) => {
            if (event.key === "Escape" && model.value.value && !event.defaultPrevented) {
              event.preventDefault();
              event.stopPropagation();
              close(true);
            }
          },
          // Focus moving to an element outside closes the popover and stays where it went; a focusout
          // without a target (the window lost focus) leaves it open.
          onFocusout: (event: FocusEvent) => {
            const next = event.relatedTarget as Node | null;
            if (model.value.value && next && !root.value?.contains(next)) close();
          },
        }),
        [
          slots.trigger?.({ attrs: triggerAttrs(), open: shown.value }) ?? h(
            "button",
            { type: "button", class: "hw-button", "data-variant": props.triggerVariant, ...triggerAttrs() },
            needText("Popover", "triggerLabel", props.triggerLabel, "no trigger slot is given"),
          ),
          h(
            "div",
            {
              ref: panel,
              id,
              class: "hw-popover-panel",
              role: "region",
              "aria-label": rootLabel("Popover", props.label, attrs),
              "aria-labelledby": attrs["aria-labelledby"],
              hidden: !shown.value,
            },
            slots.default?.({ close: () => { if (model.asked()) close(true); } }),
          ),
        ],
      );
  },
});
export interface MenuItem {
  value: string;
  label: string;
  disabled?: boolean;
  href?: string;
}
export const Menu = defineComponent({
  name: "HwMenu",
  inheritAttrs: false,
  props: {
    /** Accessible name of the menu; not required when aria-label or aria-labelledby names it. Not printed on the trigger. */
    label: String,
    /** Text of the packaged trigger; required unless the `trigger` slot is given. */
    triggerLabel: String,
    triggerVariant: { type: String as PropType<ButtonVariant>, default: "secondary" },
    items: { type: Array as PropType<readonly MenuItem[]>, required: true },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    /** The edge of the trigger that the menu lines up with. */
    align: { type: String as PropType<"start" | "end">, default: "start" },
  },
  emits: { "update:open": (_value: boolean) => true, action: (_value: string) => true },
  setup(props, { attrs, emit, slots, expose }) {
    const id = `hw-${useId()}`;
    const root = ref<HTMLElement>();
    const panel = ref<HTMLElement>();
    // The trigger may be the application's own element, so it is found through the menu it controls.
    const trigger = () => root.value?.querySelector<HTMLElement>(`[aria-controls="${id}"]`);
    const open = useValue(() => props.open, props.defaultOpen, (v) => emit("update:open", v));
    const shown = computed(() => open.value.value && !props.disabled);
    const focused = ref(0);
    const items = new Map<number, HTMLElement>();
    const typeahead = createTypeahead();
    let openOnLast = false;
    let acting = false;
    const close = (focus = false) => {
      typeahead.reset();
      if (focus) restoreFocus(trigger());
      open.set(false);
    };
    usePanelInView(panel, () => shown.value, () => props.align);
    const leave = useFocusReturn(panel, () => shown.value, trigger);
    const enter = (last: boolean) => {
      focused.value = getNextEnabledIndex(-1, last ? "End" : "Home", props.items);
      items.get(focused.value)?.focus();
    };
    const show = (last = false) => {
      if (props.disabled) return;
      if (shown.value && open.asked()) { enter(last); return; }
      openOnLast = last;
      open.set(true);
    };
    expose({
      close: () => close(),
      show: () => show(),
    });
    // Whenever the menu opens (a press, a key or the application's state) the first enabled item, or the
    // last one after ArrowUp, becomes active and takes focus after the render; nothing runs on the server.
    watch(shown, (isOpen) => {
      if (!isOpen) { typeahead.reset(); return; }
      enter(openOnLast);
      openOnLast = false;
    }, { flush: "post" });
    useClosedWhileDisabled(() => props.disabled && open.value.value, close);
    const active = computed(() => props.items[focused.value] && !props.items[focused.value]!.disabled ? focused.value : getNextEnabledIndex(-1, "Home", props.items));
    const outside = (event: Event) => {
      if (open.value.value && !root.value?.contains(event.target as Node))
        leave(close);
    };
    onMounted(() =>
      root.value?.ownerDocument.addEventListener("pointerdown", outside),
    );
    onBeforeUnmount(() => {
      typeahead.reset();
      root.value?.ownerDocument.removeEventListener("pointerdown", outside);
    });
    // `disabled` is left out while false, so that the disabled state of the application's own element stands.
    const triggerAttrs = () => ({
      ...(props.disabled ? { disabled: true } : {}),
      "aria-haspopup": "menu" as const,
      "aria-expanded": shown.value,
      "aria-controls": id,
      onClick: () => (open.asked() ? close(true) : show()),
      onKeydown: (event: KeyboardEvent) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          show(event.key === "ArrowUp");
        }
      },
    });
    return () =>
      h(
        "div",
        mergeProps(withoutName(attrs), {
          ref: root,
          class: "hw-menu",
          "data-align": props.align,
          onFocusout: (event: FocusEvent) => {
            const next = event.relatedTarget as Node | null;
            if (open.value.value && !acting && next && !root.value?.contains(next))
              close();
          },
        }),
        [
          slots.trigger?.({ attrs: triggerAttrs(), open: shown.value }) ?? h(
            "button",
            { type: "button", class: "hw-button", "data-variant": props.triggerVariant, ...triggerAttrs() },
            needText("Menu", "triggerLabel", props.triggerLabel, "no trigger slot is given"),
          ),
          h(
            "div",
            {
              ref: panel,
              id,
              class: "hw-menu-content",
              role: "menu",
              "aria-label": rootLabel("Menu", props.label, attrs),
              "aria-labelledby": attrs["aria-labelledby"],
              hidden: !shown.value,
              onKeydown: (event: KeyboardEvent) => {
                if (event.isComposing) return;
                if (
                  ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
                ) {
                  event.preventDefault();
                  focused.value = getNextEnabledIndex(
                    focused.value,
                    event.key,
                    props.items,
                    "ltr",
                    "vertical",
                  );
                  items.get(focused.value)?.focus();
                } else if (event.key === "Escape" && !event.defaultPrevented) {
                  event.preventDefault();
                  event.stopPropagation();
                  close(true);
                } else if (event.key === "Tab") {
                  leave(close);
                } else if (event.key === " " && !event.altKey && !event.ctrlKey && !event.metaKey && props.items[focused.value]?.href) {
                  // A link ignores Space; a menu item does not.
                  event.preventDefault();
                  items.get(focused.value)?.click();
                } else if (isTypeaheadKey(event)) {
                  const labels = props.items.map((_, index) => items.get(index)?.textContent ?? "");
                  const next = typeahead.next(event.key, labels, focused.value, (index) => Boolean(props.items[index]?.disabled));
                  if (next >= 0) {
                    event.preventDefault();
                    focused.value = next;
                    items.get(next)?.focus();
                  }
                }
              },
            },
            props.items.map((item, index) =>
              h(
                item.href ? "a" : "button",
                {
                  key: item.value,
                  ref: (element: unknown) => {
                    if (element) items.set(index, element as HTMLElement);
                    else items.delete(index);
                  },
                  class: "hw-menu-item",
                  type: item.href ? undefined : "button",
                  href: item.disabled ? undefined : item.href,
                  role: "menuitem",
                  disabled: item.href ? undefined : item.disabled,
                  "aria-disabled": item.href && item.disabled ? "true" : undefined,
                  tabindex: active.value === index ? 0 : -1,
                  onFocus: () => {
                    focused.value = index;
                  },
                  onClick: (event: MouseEvent) => {
                    if (item.disabled) {
                      event.preventDefault();
                      return;
                    }
                    // The trigger takes focus before the action, so a dialog the action opens returns focus to it;
                    // an action that moves focus elsewhere wins, and the menu closes once.
                    acting = true;
                    restoreFocus(trigger());
                    try { emit("action", item.value); } finally { acting = false; }
                    close();
                  },
                },
                item.label,
              ),
            ),
          ),
        ],
      );
  },
});
export const Drawer = defineComponent({
  name: "HwDrawer",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    title: { type: String, required: true },
    description: String,
    closeLabel: { type: String, required: true },
    side: {
      type: String as PropType<"start" | "end" | "bottom">,
      default: "end",
    },
    closeOnBackdrop: { type: Boolean, default: true },
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  emits: { "update:open": (_value: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const dialog = ref<{
      show: (trigger?: HTMLElement) => void;
      close: () => void;
      element: HTMLDialogElement;
    }>();
    expose({
      show: (trigger?: HTMLElement) => dialog.value?.show(trigger),
      close: () => dialog.value?.close(),
      element: computed(() => dialog.value?.element),
    });
    return () =>
      h(
        Dialog,
        {
          ...attrs,
          ...props,
          closeLabel: needText("Drawer", "closeLabel", props.closeLabel) as string,
          ref: dialog,
          class: ["hw-drawer", attrs.class],
          "data-side": props.side,
          "onUpdate:open": (value: boolean) => emit("update:open", value),
        },
        slots,
      );
  },
});
export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  urgent?: boolean;
  dismissible?: boolean;
}
type ToastDismissHandler = (id: string) => void;
const dismissListener = [Function, Array] as PropType<ToastDismissHandler | ToastDismissHandler[]>;
function listens(handler: ToastDismissHandler | ToastDismissHandler[] | undefined) {
  return typeof handler === 'function' || !!handler?.length;
}
export const ToastRegion = defineComponent({
  name: 'HwToastRegion', inheritAttrs: false,
  props: {
    messages: {type: Array as PropType<readonly ToastMessage[]>, required: true},
    label: String,
    getDismissLabel: Function as PropType<(message: ToastMessage) => string>,
    variant: String as PropType<'default' | 'inline' | 'banner'>,
    position: String as PropType<'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'>,
    // A listener is also a rendering input: adding/removing it must update the action.
    onDismiss: dismissListener,
    onDismissOnce: dismissListener,
  },
  setup(props, {attrs, emit}) {
    const region = ref<HTMLElement>();
    const onceUsed = ref(false);
    const render = (urgent: boolean, banner: boolean) => props.messages
      .filter(message => Boolean(message.urgent) === urgent)
      .map(message => h('article', {key: message.id, class: 'hw-toast', 'data-hw-toast': message.id, 'data-tone': message.tone ?? 'info'}, [
        banner && h('span', {class: 'hw-toast-icon', 'aria-hidden': 'true'}),
        h('div', {class: 'hw-toast-content'}, [message.title && h('strong', message.title), h('p', message.message)]),
        message.dismissible !== false && (listens(props.onDismiss) || (!onceUsed.value && listens(props.onDismissOnce))) && h(Button, {
          type: 'button', variant: 'ghost', class: 'hw-toast-dismiss', 'data-hw-dismiss': '', 'aria-label': textOf('ToastRegion', 'getDismissLabel', props.getDismissLabel, [message], 'a message can be dismissed'),
          onClick: (event: MouseEvent) => {
            const notice = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-hw-toast]');
            const recover = region.value && notice ? prepareToastDismissFocus(region.value, notice) : undefined;
            try { emit('dismiss', message.id); } finally {
              if (listens(props.onDismissOnce)) onceUsed.value = true;
              if (recover) void nextTick(recover);
            }
          },
        }, () => h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' })),
      ]));
    return () => {
      const variant = props.variant ?? attrs['data-variant'];
      return h('section', mergeProps(attrs, {ref: region, class: 'hw-toast-region', tabindex: attrs.tabindex ?? -1, 'aria-label': rootLabel('ToastRegion', props.label, attrs), 'data-variant': variant, 'data-position': props.position ?? attrs['data-position']}), [
        h('div', {role: 'status', 'aria-live': 'polite', 'aria-relevant': 'additions text', 'data-hw-live': 'polite'}, render(false, variant === 'banner')),
        h('div', {role: 'alert', 'aria-live': 'assertive', 'aria-relevant': 'additions text', 'data-hw-live': 'assertive'}, render(true, variant === 'banner')),
      ]);
    };
  },
});

export const Collapsible = defineComponent({
  name: "HwCollapsible",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
  },
  emits: { "update:open": (_value: boolean) => true },
  setup(props, { attrs, slots, emit }) {
    const model = useValue(
      () => props.open,
      props.defaultOpen,
      (v) => emit("update:open", v),
    );
    const toggled = nativeToggle(model);
    return () =>
      h(
        "details",
        mergeProps(attrs, {
          class: "hw-collapsible",
          open: model.value.value,
          onToggle: (event: Event) => {
            if (props.disabled) (event.currentTarget as HTMLDetailsElement).open = model.value.value;
            else toggled(event);
          },
        }),
        [
          h(
            "summary",
            {
              "aria-disabled": props.disabled || undefined,
              onClick: (event: MouseEvent) => {
                event.preventDefault();
                if (!props.disabled) model.set(!model.asked());
              },
            },
            props.label,
          ),
          h("div", {}, slots.default?.()),
        ],
      );
  },
});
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
    getExpandLabel: { type: Function as PropType<(node: TreeNode) => string>, required: true },
    getCollapseLabel: { type: Function as PropType<(node: TreeNode) => string>, required: true },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:expanded": (_value: string[]) => true,
  },
  setup(props, { attrs, emit }) {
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
        expanded.asked().includes(id)
          ? expanded.asked().filter((value) => value !== id)
          : [...expanded.asked(), id],
      );
    return () =>
      h(
        "ul",
        mergeProps(attrs, {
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
export interface CarouselSlide {
  id: string;
  content?: VNodeChild;
}
export const Carousel = defineComponent({
  name: "HwCarousel",
  inheritAttrs: false,
  props: {
    slides: {
      type: Array as PropType<readonly CarouselSlide[]>,
      required: true,
    },
    label: String,
    index: Number,
    defaultIndex: { type: Number, default: 0 },
    previousLabel: { type: String, required: true },
    nextLabel: { type: String, required: true },
    showIndicators: { type: Boolean, default: true },
    indicatorsLabel: String,
    emptyLabel: { type: String, required: true },
    carouselDescription: String,
    slideDescription: String,
    getSlideLabel: { type: Function as PropType<(position: number, total: number) => string>, required: true },
    loop: Boolean,
  },
  emits: { "update:index": (_value: number) => true },
  setup(props, { attrs, slots, emit }) {
    const model = useValue(
      () => props.index,
      props.defaultIndex,
      (v) => emit("update:index", v),
    );
    const slideLabel = (position: number, total: number) => textOf("Carousel", "getSlideLabel", props.getSlideLabel, [position, total]);
    return () => {
      const total = props.slides.length;
      const shown = (held: number) => Math.max(0, Math.min(total - 1, Number.isFinite(held) ? Math.floor(held) : 0));
      const current = shown(model.value.value);
      const select = (requested: number) => {
        if (!total) return;
        const next = props.loop ? ((requested % total) + total) % total : Math.max(0, Math.min(total - 1, requested));
        if (next !== shown(model.asked())) model.set(next);
      };
      const step = (by: number) => select(shown(model.asked()) + by);
      return h(
        "section",
        mergeProps(attrs, {
          class: "hw-carousel",
          "data-hw-carousel-ready": "",
          style: { "--hw-carousel-index": current },
          role: "region",
          "aria-roledescription": optionalText(props.carouselDescription),
          "aria-label": rootLabel("Carousel", props.label, attrs),
        }),
        [
          h("div", { class: "hw-carousel-viewport hw-carousel-slides" }, [h("div", { class: "hw-carousel-track" }, props.slides.map((slide, index) =>
            h(
              "div",
              {
                key: slide.id,
                class: "hw-carousel-slide",
                role: "group",
                "aria-roledescription": optionalText(props.slideDescription),
                "aria-label": slideLabel(index + 1, total),
                hidden: index !== current,
                inert: index !== current ? true : undefined,
                "aria-hidden": index !== current ? "true" : undefined,
              },
              [slots.slide?.({ item: slide, index }) ?? slide.content],
            ),
          )), !total && h("p", {class: "hw-carousel-empty"}, needText("Carousel", "emptyLabel", props.emptyLabel))]),
          h("div", { class: "hw-carousel-controls" }, [
            props.showIndicators && total > 0 && h("div", {class: "hw-carousel-pagination", role: "group", "aria-label": needText("Carousel", "indicatorsLabel", props.indicatorsLabel, "showIndicators is on")}, props.slides.map((slide, index) => h("button", {class: "hw-carousel-dot", key: slide.id, type: "button", "aria-label": slideLabel(index + 1, total), "aria-current": index === current ? "true" : undefined, onClick: () => select(index)}))),
            h("div", {class: "hw-carousel-arrows"}, [
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-previous": "", "aria-label": needText("Carousel", "previousLabel", props.previousLabel), disabled: total < 2, "aria-disabled": total > 1 && !props.loop && current === 0 ? "true" : undefined, onClick: () => step(-1)}),
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-next": "", "aria-label": needText("Carousel", "nextLabel", props.nextLabel), disabled: total < 2, "aria-disabled": total > 1 && !props.loop && current === total - 1 ? "true" : undefined, onClick: () => step(1)}),
            ]),
            h(
              "span",
              { class: "hw-carousel-status hw-sr-only", role: "status", "aria-live": "polite" },
              total ? slideLabel(current + 1, total) : needText("Carousel", "emptyLabel", props.emptyLabel),
            ),
          ]),
        ],
      );
    };
  },
});
