import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import type { PropType, Slot, SlotsType } from "vue";
import { createTypeahead, getNextEnabledIndex, isTypeaheadKey, restoreFocus } from "@hawiyah/core/internal";
import type { ButtonVariant } from "./button.js";
import { controlHandle, needText, rootLabel, useValue, withoutName } from "./shared.js";
import { usePanelInView, useFocusReturn, useClosedWhileDisabled } from "./panel.js";

export interface MenuItem {
  value: string;
  label: string;
  disabled?: boolean;
  href?: string;
}
/** For the application's own trigger, as a whole: `v-bind="attrs"`. */
interface MenuTriggerAttrs { disabled?: boolean; "aria-haspopup": "menu"; "aria-expanded": boolean; "aria-controls": string; onClick: () => void; onKeydown: (event: KeyboardEvent) => void }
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
  slots: Object as SlotsType<{ trigger?: Slot<{ attrs: MenuTriggerAttrs; open: boolean }> }>,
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
      ...controlHandle(root, trigger),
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
            { type: "button", class: "hw-button", "data-variant": props.triggerVariant, "data-size": "md", ...triggerAttrs() },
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
