import { defineComponent, h, mergeProps, nextTick } from "vue";
import { useValue } from "./shared.js";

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
    return () =>
      h(
        "details",
        mergeProps(attrs, {
          class: "hw-collapsible",
          open: model.value.value,
          onToggle: (event: Event) => {
            const element = event.target as HTMLDetailsElement;
            if (element.open === model.value.value) return;
            model.set(element.open);
            // An application that keeps its value changes no prop, so no render closes the element again.
            void nextTick(() => { if (element.open !== model.value.value) element.open = model.value.value; });
          },
        }),
        [
          h(
            "summary",
            {
              class: "hw-collapsible-trigger",
              "aria-disabled": props.disabled || undefined,
              onClick: (event: MouseEvent) => {
                if (props.disabled) event.preventDefault();
              },
            },
            props.label,
          ),
          h("div", { class: "hw-collapsible-content" }, slots.default?.()),
        ],
      );
  },
});
