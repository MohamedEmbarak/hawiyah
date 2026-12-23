import { defineComponent, h, mergeProps, ref, useId } from 'vue';
import type { PropType, SlotsType } from 'vue';
import type { HeadingLevel, Option, RatingFeedbackValue } from '@hawiyah/core';
import { getGroupControl, keepReasons, sameAnswer } from '@hawiyah/core/internal';
import { Rating } from './rating.js';
import { answerStep, sendingProps, useSending } from './sending.js';
import { controlHandle, hasContent, headingTag, needText, optionalText, useFormReset, useValue } from './shared.js';
export type { RatingFeedbackValue } from '@hawiyah/core';

const unnamed = () => '';
/** A question about a service that is answered with stars. The first star opens the step with the reasons for it, a comment and
 * the button that sends; `feedback` reports the whole answer. A star alone sends nothing. */
export const RatingFeedback = defineComponent({
  name: 'HwRatingFeedback',
  inheritAttrs: false,
  props: {
    ...sendingProps,
    /** The question. It is the heading of the section and the name of the stars. */
    label: { type: String, required: true },
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    /** A sentence below the question, for example what the answer is used for. It also describes the stars. */
    description: String,
    modelValue: Object as PropType<RatingFeedbackValue>,
    defaultValue: { type: Object as PropType<RatingFeedbackValue>, default: () => ({ rating: 0, comment: '' }) },
    /** The number of stars. */
    max: { type: Number, default: 5 },
    /** Name of the stars in a form. */
    name: String,
    getRatingLabel: [String, Function] as PropType<string | ((value: number, max: number) => string)>,
    /** The reasons offered for a rating, as checkboxes before the comment. With it the value carries `reasons`. */
    getReasons: Function as PropType<(rating: number) => readonly Option[] | undefined>,
    /** Legend of the reasons; required while the current rating has reasons. */
    reasonsLabel: String,
    commentLabel: String,
    submitLabel: String,
    disabled: Boolean,
  },
  emits: {
    /** Every change: a star, a reason or the comment. */
    'update:modelValue': (_value: RatingFeedbackValue) => true,
    /** The reader sent the answer. */
    feedback: (_value: RatingFeedbackValue) => true,
  },
  slots: Object as SlotsType<{
    default?: () => unknown;
    /** What others have said, for example RatingDisplay with the average and the number of votes as text. It is no part of the
     * answer and stays when the thanks take the place of the question. */
    summary?: () => unknown;
  }>,
  setup(props, { attrs, emit, slots, expose }) {
    const generated = useId(), root = ref<HTMLElement>();
    expose(controlHandle(root, section => { const stars = section.querySelector('.hw-rating'); return stars ? getGroupControl(stars) : section.querySelector<HTMLElement>('.hw-feedback-success'); }));
    const model = useValue<RatingFeedbackValue>(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', value));
    const sending = useSending('RatingFeedback', props, root, '.hw-rating, .hw-rating-feedback-comment');
    useFormReset(root, () => { sending.reset(); if (!sameAnswer(model.asked(), props.defaultValue)) model.set(props.defaultValue); });
    const rate = (rating: number) => {
      const held = model.asked(); if (held.rating === rating) return;
      model.set({ ...held, rating, ...(props.getReasons && { reasons: keepReasons(props.getReasons(rating), held.reasons) }) });
    };
    return () => {
      const id = (attrs.id as string | undefined) ?? generated, question = needText('RatingFeedback', 'label', props.label), optionLabel = needText('RatingFeedback', 'getRatingLabel', props.getRatingLabel);
      const comment = needText('RatingFeedback', 'commentLabel', props.commentLabel), submit = needText('RatingFeedback', 'submitLabel', props.submitLabel);
      const current = model.value.value, asks = !sending.sent(), description = optionalText(props.description), summary = slots.summary?.();
      return h('section', mergeProps(attrs, {
        ref: root, class: 'hw-rating-feedback', 'data-status': sending.status(),
        'aria-labelledby': attrs['aria-labelledby'] ?? (asks && question && !optionalText(attrs['aria-label']) ? `${id}-title` : undefined),
      }), [
        ...sending.thanks(),
        asks && question && h(headingTag(props.headingLevel, 2), { id: `${id}-title` }, question),
        asks && description && h('p', { class: 'hw-rating-feedback-description', id: `${id}-description` }, description),
        hasContent(summary) && h('div', { class: 'hw-rating-feedback-summary' }, summary as never),
        // A form reset is applied to the whole answer above, so the stars have nothing of their own to go back to.
        asks && h(Rating, { label: question, 'aria-describedby': description && `${id}-description`, modelValue: current.rating, defaultValue: current.rating, 'onUpdate:modelValue': rate, max: props.max, name: props.name, getRatingLabel: optionLabel ?? unnamed, disabled: props.disabled, readonly: sending.busy() }),
        asks && current.rating > 0 && answerStep('RatingFeedback', model, sending, {
          class: 'hw-rating-feedback-comment', reasons: props.getReasons?.(current.rating), reasonsLabel: props.reasonsLabel, commentLabel: comment, submitLabel: submit, disabled: props.disabled,
          onSend: () => sending.send(() => emit('feedback', model.value.value)),
        }),
        slots.default?.(),
      ]);
    };
  },
});
