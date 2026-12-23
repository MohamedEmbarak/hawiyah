import { computed, defineComponent, h, mergeProps, nextTick, ref, watchEffect } from "vue";
import type { PropType } from "vue";
import { filterOptions } from "@hawiyah/core";
import type { Option } from "@hawiyah/core";
import { setOwnValidity } from "@hawiyah/core/internal";
import { controlHandle, needText, optionalText, ownText, requiredMarker, textOf, useFailedSubmission, useField, useFormReset, useSettings, useValue, validity } from "./shared.js";
import { arrayProps } from "./value-props.js";

export const MultiSelect = defineComponent({
  name: "HwMultiSelect",
  inheritAttrs: false,
  props: {
    ...arrayProps,
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Visible label of the filter input. */
    searchLabel: String,
    emptyMessage: { type: String, required: true },
    /** Announced politely after the reader filters: the number of options shown. */
    getResultsMessage: [String, Function] as PropType<string | ((count: number) => string)>,
    /** Optional status with the number of selected options, present from the first render. */
    getSelectedMessage: [String, Function] as PropType<string | ((count: number) => string)>,
    requiredMessage: String,
  },
  emits: { "update:modelValue": (_value: string[]) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>(), group = ref<HTMLFieldSetElement>();
    expose(controlHandle(group, () => element.value));
    useFailedSubmission(element, field.failed);
    const query = ref("");
    // The results status stays empty until the reader filters, and again after a reset.
    const announce = ref(false);
    // Renders the option rows anew after a reset, so that their checked state is the held value again.
    const resetCount = ref(0);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", [...v]),
    );
    // Keep caller state intact; only known, enabled choices count or submit.
    const available = (value: string) => props.options.some(option => option.value === value && !option.disabled);
    const selected = computed(() => model.value.value.filter(available));
    useFormReset(element, () => {
      query.value = "";
      announce.value = false;
      model.set(props.defaultValue);
    }, () => {
      if (element.value) element.value.value = "";
      resetCount.value++;
    });
    // A value of its own: a render for another reason leaves a custom validity of the application in place.
    const missing = computed(() => Boolean(field.controlAttrs.value.required && !props.disabled && !selected.value.length));
    const settings = useSettings();
    watchEffect(() => setOwnValidity(element.value, validity("MultiSelect", "requiredMessage", missing.value, props.requiredMessage, "required is set", settings)), { flush: "post" });
    return () => {
      const options = filterOptions(props.options, query.value);
      const { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, name, form, ...inputAttrs } = attrs;
      const legend = optionalText(ariaLabel) || optionalText(ariaLabelledby) ? optionalText(props.label) : needText("MultiSelect", "label", props.label);
      const searchLabel = needText("MultiSelect", "searchLabel", props.searchLabel), selectedMessage = ownText("MultiSelect", "getSelectedMessage", props.getSelectedMessage);
      const invalid = field.controlAttrs.value["aria-invalid"];
      return h(
        "fieldset",
        {
          ref: group,
          class: "hw-field hw-multi-select",
          disabled: props.disabled,
          "aria-label": ariaLabel,
          "aria-labelledby": ariaLabelledby,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": invalid,
          "data-hw-readonly": props.readonly ? "true" : undefined,
        },
        [
          legend && h("legend", { class: "hw-label" }, [legend, field.controlAttrs.value.required && requiredMarker()]),
          searchLabel && h("label", { class: "hw-label", for: field.id.value }, searchLabel),
          h(
            "input",
            mergeProps(inputAttrs, {
              ref: element,
              id: field.id.value,
              // The filter input owns the custom validity, so it belongs to the same form as the values.
              form,
              type: "search",
              class: "hw-input",
              "aria-required": field.controlAttrs.value.required || undefined,
              "aria-describedby": field.controlAttrs.value["aria-describedby"],
              "aria-invalid": invalid,
              disabled: props.disabled,
              value: query.value,
              onInput: (event: Event) => {
                query.value = (event.target as HTMLInputElement).value;
                announce.value = true;
              },
            }),
          ),
          h(
            "div",
            { class: "hw-multi-select-options", key: resetCount.value },
            [
              ...options.map((option) =>
                h("label", { class: "hw-choice", key: option.value }, [
                  h("input", {
                    type: "checkbox",
                    class: "hw-checkbox",
                    value: option.value,
                    checked: selected.value.includes(option.value),
                    disabled: props.disabled || option.disabled,
                    "aria-disabled": props.readonly || undefined,
                    onClick: (event: MouseEvent) => {
                      if (props.readonly) event.preventDefault();
                    },
                    onChange: (event: Event) => {
                      if (props.disabled || props.readonly || option.disabled)
                        return;
                      const box = event.target as HTMLInputElement, kept = model.asked().filter(available);
                      model.set(
                        box.checked
                          ? [...kept, option.value]
                          : kept.filter(
                              (value) => value !== option.value,
                            ),
                      );
                      // A choice that a controlled value did not follow is taken back.
                      void nextTick(() => { box.checked = selected.value.includes(option.value); });
                    },
                  }),
                  option.label,
                ]),
              ),
              !options.length && h("p", { class: "hw-hint" }, needText("MultiSelect", "emptyMessage", props.emptyMessage)),
            ],
          ),
          h("span", { class: "hw-sr-only", role: "status", "aria-live": "polite", "aria-atomic": "true" },
            announce.value ? textOf("MultiSelect", "getResultsMessage", props.getResultsMessage, [options.length]) : ""),
          selectedMessage &&
            h("p", { class: "hw-multi-select-selected", role: "status" }, optionalText(selectedMessage(selected.value.length))),
          ...selected.value.map((value) =>
            h("input", {
              type: "hidden",
              name,
              form,
              value,
              disabled: props.disabled,
            }),
          ),
          props.hint &&
            h(
              "p",
              { id: `${field.id.value}-hint`, class: "hw-hint" },
              props.hint,
            ),
          props.error &&
            h(
              "p",
              { id: `${field.id.value}-error`, class: "hw-error" },
              props.error,
            ),
        ],
      );
    };
  },
});
