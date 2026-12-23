import { defineComponent, h, mergeProps, ref, useId } from "vue";
import type { PropType } from "vue";
import type { FeedbackValue, Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { answerStep, sendingProps, useSending } from "./sending.js";
import { controlHandle, needText, optionalText, useValue } from "./shared.js";
export type { FeedbackStatus, FeedbackValue } from "@hawiyah/core";

export const Feedback = defineComponent({
  name: "HwFeedback",
  inheritAttrs: false,
  props: {
    ...sendingProps,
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
  setup(props, { attrs, emit, slots, expose }) {
    const id = useId(), root = ref<HTMLElement>();
    expose(controlHandle(root, group => group.querySelector<HTMLElement>(".hw-feedback-actions button, .hw-feedback-success")));
    const model = useValue<FeedbackValue>(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const sending = useSending("Feedback", props, root, ".hw-feedback-actions, .hw-feedback-comment");
    const choose = (helpful: boolean) => {
      const held = model.asked();
      if (sending.waits() || held.helpful === helpful) return;
      // Reasons belong to one answer: choosing the other empties them.
      model.set(props.yesReasons?.length || props.noReasons?.length ? { ...held, helpful, reasons: [] } : { ...held, helpful });
    };
    return () => {
      const named = !!optionalText(attrs["aria-label"]) || !!optionalText(attrs["aria-labelledby"]);
      const question = named ? optionalText(props.label) : needText("Feedback", "label", props.label);
      const copy = { yes: needText("Feedback", "yesLabel", props.yesLabel), no: needText("Feedback", "noLabel", props.noLabel), comment: needText("Feedback", "commentLabel", props.commentLabel), submit: needText("Feedback", "submitLabel", props.submitLabel) };
      const current = model.value.value, asks = !sending.sent(), waiting = sending.busy() || undefined;
      const choice = (helpful: boolean) => h(
        Button,
        { variant: "secondary", disabled: props.disabled, "aria-disabled": waiting, "aria-pressed": current.helpful === helpful, onClick: () => choose(helpful) },
        () => [h(Icon, { class: 'hw-feedback-icon', name: helpful ? 'thumbs-up' : 'thumbs-down' }), h('span', { class: 'hw-feedback-label' }, helpful ? copy.yes : copy.no)],
      );
      const step = () => answerStep("Feedback", model, sending, {
        class: "hw-feedback-comment", reasons: current.helpful ? props.yesReasons : props.noReasons, reasonsLabel: props.reasonsLabel, commentLabel: copy.comment, submitLabel: copy.submit, disabled: props.disabled,
        onSend: () => sending.send(() => emit("feedback", model.value.value)),
      });
      return h(
        "div",
        mergeProps(attrs, {
          ref: root, class: "hw-feedback", role: "group",
          "aria-labelledby": attrs["aria-labelledby"] ?? (asks && question && !optionalText(attrs["aria-label"]) ? `${id}-label` : undefined),
          "data-choice-variant": props.choiceVariant === "text" ? undefined : props.choiceVariant,
          "data-status": sending.status(),
        }),
        [
          asks && question && h("p", { id: `${id}-label` }, question),
          asks && h("div", { class: "hw-feedback-actions" }, [choice(true), choice(false)]),
          asks && current.helpful !== null && step(),
          ...sending.thanks(),
          slots.default?.(),
        ],
      );
    };
  },
});
