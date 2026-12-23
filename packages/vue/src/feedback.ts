import { defineComponent, h, mergeProps, nextTick, ref, useId } from "vue";
import type { PropType, SlotsType } from "vue";
import { toggleOption } from "@hawiyah/core/internal";
import type { FeedbackValue, Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { Textarea } from "./textarea.js";
import { controlHandle, needText, optionalText, useValue } from "./shared.js";
import type { PlainSlot } from "./shared.js";
export type { FeedbackValue } from "@hawiyah/core";

export const Feedback = defineComponent({
  name: "HwFeedback",
  inheritAttrs: false,
  props: {
    choiceVariant: { type: String as PropType<'text' | 'icon' | 'icon-text'>, default: 'text' },
    // The visible question that names the group; an application aria-label or aria-labelledby replaces it.
    label: String,
    modelValue: Object as PropType<FeedbackValue>,
    defaultValue: { type: Object as PropType<FeedbackValue>, default: () => ({ helpful: null, comment: "" }) },
    yesLabel: String,
    noLabel: String,
    // The comment field appears once a reader answers (run-time data), so both texts are needed in every use.
    commentLabel: String,
    submitLabel: String,
    successMessage: { type: String, required: true },
    // Optional reasons offered after each answer, as checkboxes before the comment field; while either list is given the
    // value carries `reasons`. reasonsLabel, the legend, is required while the current answer has reasons.
    yesReasons: Array as PropType<readonly Option[]>,
    noReasons: Array as PropType<readonly Option[]>,
    reasonsLabel: String,
    disabled: Boolean,
  },
  emits: {
    "update:modelValue": (_value: FeedbackValue) => true,
    feedback: (_value: FeedbackValue) => true,
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, emit, slots, expose }) {
    const id = useId(), root = ref<HTMLElement>();
    expose(controlHandle(root, group => group.querySelector<HTMLElement>(".hw-feedback-actions button")));
    const model = useValue<FeedbackValue>(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const sent = ref(false);
    const change = (next: FeedbackValue) => { sent.value = false; model.set(next); };
    return () => {
      const named = !!optionalText(attrs["aria-label"]) || !!optionalText(attrs["aria-labelledby"]);
      const question = named ? optionalText(props.label) : needText("Feedback", "label", props.label);
      const copy = { yes: needText("Feedback", "yesLabel", props.yesLabel), no: needText("Feedback", "noLabel", props.noLabel), comment: needText("Feedback", "commentLabel", props.commentLabel), submit: needText("Feedback", "submitLabel", props.submitLabel), success: needText("Feedback", "successMessage", props.successMessage) };
      const current = model.value.value;
      // Reasons belong to one answer: choosing the other empties them.
      const offersReasons = !!(props.yesReasons?.length || props.noReasons?.length), reasons = current.helpful === null ? undefined : (current.helpful ? props.yesReasons : props.noReasons);
      const reasonsLegend = reasons?.length ? needText("Feedback", "reasonsLabel", props.reasonsLabel, "the current answer has reasons") : undefined;
      const choice = (helpful: boolean) => h(
        Button,
        {
          variant: "secondary",
          disabled: props.disabled,
          "aria-pressed": current.helpful === helpful,
          onClick: () => { const held = model.asked(); if (props.disabled || held.helpful === helpful) return; change(offersReasons ? { ...held, helpful, reasons: [] } : { ...held, helpful }); },
        },
        () => [h(Icon, { class: 'hw-feedback-icon', name: helpful ? 'thumbs-up' : 'thumbs-down' }), h('span', { class: 'hw-feedback-label' }, helpful ? copy.yes : copy.no)],
      );
      return h(
        "div",
        mergeProps(attrs, { ref: root, class: "hw-feedback", role: "group", "aria-labelledby": attrs["aria-labelledby"] ?? (question && !optionalText(attrs["aria-label"]) ? `${id}-label` : undefined), "data-choice-variant": props.choiceVariant }),
        [
          question && h("p", { id: `${id}-label` }, question),
          h("div", { class: "hw-feedback-actions" }, [choice(true), choice(false)]),
          current.helpful !== null &&
            h("div", { class: "hw-feedback-comment" }, [
              reasons?.length ? h("fieldset", { class: "hw-field hw-feedback-reasons", disabled: props.disabled }, [
                reasonsLegend && h("legend", { class: "hw-label" }, reasonsLegend),
                ...reasons.map((option) => h("label", { class: "hw-choice", key: option.value }, [
                  h("input", {
                    class: "hw-checkbox", type: "checkbox", value: option.value, checked: !!current.reasons?.includes(option.value), disabled: option.disabled,
                    onChange: (event: Event) => {
                      if (props.disabled) return;
                      const box = event.currentTarget as HTMLInputElement;
                      change({ ...model.asked(), reasons: toggleOption(reasons, model.asked().reasons, option.value, box.checked) });
                      // A choice that a controlled value did not follow is taken back.
                      void nextTick(() => { box.checked = !!model.value.value.reasons?.includes(option.value); });
                    },
                  }),
                  option.label,
                ])),
              ]) : null,
              h(Textarea, {
                label: copy.comment,
                modelValue: current.comment,
                "onUpdate:modelValue": (comment: string) => change({ ...model.asked(), comment }),
                disabled: props.disabled,
              }),
              h(
                Button,
                {
                  disabled: props.disabled,
                  onClick: () => {
                    if (props.disabled) return;
                    emit("feedback", model.value.value);
                    sent.value = true;
                  },
                },
                () => copy.submit,
              ),
            ]),
          h("p", { role: "status" }, sent.value ? copy.success : undefined),
          slots.default?.(),
        ],
      );
    };
  },
});
