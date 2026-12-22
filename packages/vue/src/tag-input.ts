import { computed, defineComponent, h, mergeProps, onUpdated, ref, watchEffect } from "vue";
import type { PropType } from "vue";
import { prepareRemovalFocus } from "@hawiyah/core";
import { isDisabled, setOwnValidity } from "@hawiyah/core/internal";
import { decorate } from "./field.js";
import { textOf, useFailedSubmission, useField, useFormReset, useSettings, useValue, validity } from "./shared.js";
import { arrayProps } from "./value-props.js";

export const TagInput = defineComponent({
  name: "HwTagInput",
  inheritAttrs: false,
  props: {
    ...arrayProps,
    requiredMessage: String,
    getRemoveLabel: [String, Function] as PropType<string | ((tag: string) => string)>,
  },
  emits: { "update:modelValue": (_value: string[]) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const box = ref<HTMLElement>();
    useFailedSubmission(element, field.failed);
    const query = ref("");
    let composing = false;
    const blocked = () => props.disabled || props.readonly || !!element.value && isDisabled(element.value);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", [...v]),
    );
    useFormReset(element, () => {
      query.value = "";
      model.set(props.defaultValue);
    }, () => {
      if (element.value) element.value.value = "";
    });
    // A value of its own: a render for another reason leaves a custom validity of the application in place.
    const missing = computed(() => Boolean(field.controlAttrs.value.required && !model.value.value.length));
    const settings = useSettings();
    watchEffect(() => setOwnValidity(element.value, validity("TagInput", "requiredMessage", missing.value, props.requiredMessage, "required is set", settings)), { flush: "post" });
    expose({ element, focus: () => element.value?.focus() });
    const remove = (value: string) => {
      if (!blocked()) model.set(model.value.value.filter((item) => item !== value));
    };
    // After every render: the application may take the tag away only after a confirmation.
    let removing: (() => void) | undefined;
    onUpdated(() => removing?.());
    return () => {
      const { name, form, ...rest } = attrs;
      return decorate(
        props,
        field.id.value,
        h("div", { class: "hw-tag-input", ref: box }, [
          h(
            "ul",
            { role: "list" },
            model.value.value.map((value) =>
              h("li", { class: "hw-chip", key: value }, [
                value,
                h(
                  "button",
                  {
                    type: "button",
                    disabled: props.disabled || props.readonly,
                    "aria-label": textOf("TagInput", "getRemoveLabel", props.getRemoveLabel, [value]),
                    onClick: (event: MouseEvent) => {
                      if (blocked()) return;
                      // Focus moves to the remove button now at the same place, else the previous one, else the input.
                      if (box.value) removing = prepareRemovalFocus(box.value, event.currentTarget as HTMLElement, { item: ".hw-chip", control: "button", fallback: element.value });
                      remove(value);
                    },
                  },
                  h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' }),
                ),
                h("input", {
                  type: "hidden",
                  name,
                  form,
                  value,
                  disabled: props.disabled,
                }),
              ]),
            ),
          ),
          h(
            "input",
            mergeProps(rest, field.controlAttrs.value, {
              ref: element,
              form,
              type: "text",
              class: "hw-input",
              value: query.value,
              required: undefined,
              "aria-required": field.controlAttrs.value.required || undefined,
              disabled: props.disabled,
              readonly: props.readonly,
              onInput: (event: Event) => {
                query.value = (event.target as HTMLInputElement).value;
              },
              onCompositionstart: () => { composing = true; },
              onCompositionend: () => { composing = false; },
              onKeydown: (event: KeyboardEvent) => {
                if (event.defaultPrevented || blocked() || composing || event.isComposing || event.ctrlKey || event.altKey || event.metaKey)
                  return;
                if ((event.key === "Enter" || event.key === ",") && query.value.trim()) {
                  event.preventDefault();
                  const value = query.value.trim();
                  if (value && !model.value.value.includes(value))
                    model.set([...model.value.value, value]);
                  query.value = "";
                } else if (event.key === "Backspace" && !query.value) {
                  // Focus stays in the text input.
                  const last = model.value.value.at(-1);
                  if (last) { event.preventDefault(); remove(last); }
                }
              },
            }),
          ),
        ]),
      );
    };
  },
});
