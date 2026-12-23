import { computed, defineComponent, h, mergeProps, onUpdated, ref, watchEffect } from "vue";
import type { PropType } from "vue";
import { prepareRemovalFocus } from "@hawiyah/core";
import { isDisabled, setOwnValidity } from "@hawiyah/core/internal";
import { controlAttributes, renderField, useFieldControl } from "./field.js";
import { Icon } from "./icon.js";
import { textOf, useFormReset, useSettings, useValue, validity } from "./shared.js";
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
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const box = ref<HTMLElement>();
    const field = useFieldControl(props, attrs, { element });
    const query = ref("");
    let composing = false;
    const blocked = () => field.value.disabled || field.value.readOnly || !!element.value && isDisabled(element.value);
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
    const missing = computed(() => Boolean(field.value.required && !model.value.value.length));
    const settings = useSettings();
    watchEffect(() => setOwnValidity(element.value, validity("TagInput", "requiredMessage", missing.value, props.requiredMessage, "required is set", settings)), { flush: "post" });
    expose({ element, focus: () => element.value?.focus() });
    const remove = (value: string) => {
      if (!blocked()) model.set(model.asked().filter((item) => item !== value));
    };
    // After every render: the application may take the tag away only after a confirmation.
    let removing: (() => void) | undefined;
    onUpdated(() => removing?.());
    return () => {
      const { name, form, ...rest } = attrs, { required, disabled, readOnly } = field.value;
      return renderField(
        field.value,
        slots,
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
                    disabled: disabled || readOnly,
                    "aria-label": textOf("TagInput", "getRemoveLabel", props.getRemoveLabel, [value]),
                    onClick: (event: MouseEvent) => {
                      if (blocked()) return;
                      // Focus moves to the remove button now at the same place, else the previous one, else the input.
                      if (box.value) removing = prepareRemovalFocus(box.value, event.currentTarget as HTMLElement, { item: ".hw-chip", control: "button", fallback: element.value });
                      remove(value);
                    },
                  },
                  h(Icon, { name: 'cancel-01', size: 'md' }),
                ),
                h("input", {
                  type: "hidden",
                  name,
                  form,
                  value,
                  disabled,
                }),
              ]),
            ),
          ),
          h(
            "input",
            mergeProps(rest, controlAttributes(field.value), {
              ref: element,
              form,
              type: "text",
              class: "hw-input",
              value: query.value,
              required: undefined,
              "aria-required": required || undefined,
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
                  if (value && !model.asked().includes(value))
                    model.set([...model.asked(), value]);
                  query.value = "";
                } else if (event.key === "Backspace" && !query.value) {
                  // Focus stays in the text input.
                  const last = model.asked().at(-1);
                  if (last) { event.preventDefault(); remove(last); }
                }
              },
            }),
          ),
        ]),
        { bare: true },
      );
    };
  },
});
