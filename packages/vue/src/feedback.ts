import { defineComponent, h, mergeProps, nextTick, ref, useId } from "vue";
import type { PropType } from "vue";
import { toggleOption } from "@hawiyah/core/internal";
import type { FeedbackValue, Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { sendingProps, useSending } from "./sending.js";
import { Textarea } from "./textarea.js";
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
    // While the answer is on its way every control keeps its place and its focus, and a press waits.
    const busy = () => sending.loading() && !props.disabled, waits = () => props.disabled || busy();
    const choose = (helpful: boolean) => {
      const held = model.asked();
      if (waits() || held.helpful === helpful) return;
      // Reasons belong to one answer: choosing the other empties them.
      model.set(props.yesReasons?.length || props.noReasons?.length ? { ...held, helpful, reasons: [] } : { ...held, helpful });
    };
    const send = () => {
      if (waits()) return;
      emit("feedback", model.value.value);
      sending.report();
    };
    return () => {
      const named = !!optionalText(attrs["aria-label"]) || !!optionalText(attrs["aria-labelledby"]);
      const question = named ? optionalText(props.label) : needText("Feedback", "label", props.label);
      const copy = { yes: needText("Feedback", "yesLabel", props.yesLabel), no: needText("Feedback", "noLabel", props.noLabel), comment: needText("Feedback", "commentLabel", props.commentLabel), submit: needText("Feedback", "submitLabel", props.submitLabel) };
      const current = model.value.value, asks = !sending.sent(), waiting = busy() || undefined;
      const reasons = current.helpful === null ? undefined : (current.helpful ? props.yesReasons : props.noReasons);
      const reasonsLegend = reasons?.length ? needText("Feedback", "reasonsLabel", props.reasonsLabel, "the current answer has reasons") : undefined;
      const choice = (helpful: boolean) => h(
        Button,
        { variant: "secondary", disabled: props.disabled, "aria-disabled": waiting, "aria-pressed": current.helpful === helpful, onClick: () => choose(helpful) },
        () => [h(Icon, { class: 'hw-feedback-icon', name: helpful ? 'thumbs-up' : 'thumbs-down' }), h('span', { class: 'hw-feedback-label' }, helpful ? copy.yes : copy.no)],
      );
      const step = () => h("div", { class: "hw-feedback-comment" }, [
        reasons?.length ? h("fieldset", { class: "hw-field hw-feedback-reasons", disabled: props.disabled }, [
          reasonsLegend && h("legend", { class: "hw-label" }, reasonsLegend),
          ...reasons.map((option) => h("label", { class: "hw-choice", key: option.value }, [
            h("input", {
              class: "hw-checkbox", type: "checkbox", value: option.value, checked: !!current.reasons?.includes(option.value), disabled: option.disabled, "aria-disabled": waiting,
              onChange: (event: Event) => {
                const box = event.currentTarget as HTMLInputElement;
                if (!waits()) model.set({ ...model.asked(), reasons: toggleOption(reasons, model.asked().reasons, option.value, box.checked) });
                // A choice that did not count is taken back: the answer is on its way, or a controlled value did not follow.
                void nextTick(() => { box.checked = !!model.value.value.reasons?.includes(option.value); });
              },
            }),
            option.label,
          ])),
        ]) : null,
        h(Textarea, {
          label: copy.comment,
          modelValue: current.comment,
          "onUpdate:modelValue": (comment: string) => model.set({ ...model.asked(), comment }),
          disabled: props.disabled,
          readonly: waiting,
        }),
        h(Button, { disabled: props.disabled, "aria-disabled": waiting, "aria-busy": waiting, onClick: send }, () => copy.submit),
        sending.alert(),
      ]);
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
