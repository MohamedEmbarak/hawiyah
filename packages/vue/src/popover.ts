import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, useId } from "vue";
import type { PropType, Slot, SlotsType } from "vue";
import { focusClickedTrigger, restoreFocus } from "@hawiyah/core/internal";
import type { ButtonVariant } from "./button.js";
import { controlHandle, needText, rootLabel, useValue, withoutName } from "./shared.js";
import { usePanelInView, useFocusReturn, useClosedWhileDisabled } from "./panel.js";

/** For the application's own trigger, as a whole: `v-bind="attrs"`. */
interface PopoverTriggerAttrs { disabled?: boolean; "aria-expanded": boolean; "aria-controls": string; onClick: () => void }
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
  slots: Object as SlotsType<{ trigger?: Slot<{ attrs: PopoverTriggerAttrs; open: boolean }>; default?: Slot<{ close: () => void }> }>,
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
      ...controlHandle(root, trigger),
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
            { type: "button", class: "hw-button", "data-variant": props.triggerVariant, "data-size": "md", ...triggerAttrs() },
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
