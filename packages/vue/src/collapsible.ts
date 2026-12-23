import { defineComponent, h, mergeProps, ref } from "vue";
import type { SlotsType } from "vue";
import { controlHandle, useValue } from "./shared.js";
import type { PlainSlot } from "./shared.js";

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
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit, expose }) {
    const root = ref<HTMLDetailsElement>();
    expose(controlHandle(root, details => details.querySelector<HTMLElement>(":scope > summary")));
    const model = useValue(
      () => props.open,
      props.defaultOpen,
      (v) => emit("update:open", v),
    );
    return () =>
      h(
        "details",
        mergeProps(attrs, {
          ref: root,
          class: "hw-collapsible",
          open: model.value.value,
          onToggle: (event: Event) => {
            const element = event.target as HTMLDetailsElement;
            if (element.open !== model.value.value) model.set(element.open);
          },
        }),
        [
          h(
            "summary",
            {
              "aria-disabled": props.disabled || undefined,
              onClick: (event: MouseEvent) => {
                if (props.disabled) event.preventDefault();
              },
            },
            props.label,
          ),
          h("div", {}, slots.default?.()),
        ],
      );
  },
});
