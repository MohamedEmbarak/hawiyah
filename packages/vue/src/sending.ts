// What Feedback and RatingFeedback do alike: an answer waits, is on its way, has failed, or is thanked for.
import { computed, h, nextTick, onMounted, ref, watch } from 'vue';
import type { ExtractPropTypes, PropType, Ref } from 'vue';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus, Option } from '@hawiyah/core';
import { focusedBeside, getGroupControl, prepareAnnouncer, toggleOption } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { needText, useSettings } from './shared.js';
import type { useValue } from './shared.js';
import { Textarea } from './textarea.js';

export const sendingProps = {
  /** Where the answer is that `feedback` reported: the application sets it. Without it the thanks come right after the report. */
  status: String as PropType<FeedbackStatus>,
  /** What a screen reader hears once when `status` becomes "loading". Required then. */
  loadingMessage: String,
  /** The thanks, which replace the question and the answer. */
  successMessage: { type: String, required: true },
  /** Shown below the button while `status` is "error": the answer stays, and can be sent again. Required then. */
  errorMessage: String,
} as const;
const holdsFocus = (element: Element | null | undefined) => !!element && element.contains(focusedBeside(element));

/** `parts` selects in `root` what the thanks replace. Called in setup. */
export function useSending(component: string, props: Readonly<ExtractPropTypes<typeof sendingProps> & { disabled?: boolean }>, root: Ref<HTMLElement | undefined>, parts: string) {
  const settings = useSettings(), reported = ref(false);
  const state = computed<FeedbackStatus>(() => props.status ?? (reported.value ? 'success' : 'idle'));
  const place = ref<'focus' | 'status' | undefined>(state.value === 'success' ? 'status' : undefined), message = ref<HTMLElement>();
  const replaced = () => [...root.value?.querySelectorAll<HTMLElement>(parts) ?? []];
  let returns = false;
  const say = () => { const text = state.value === 'loading' ? needText(component, 'loadingMessage', props.loadingMessage, 'status is "loading"', settings) : undefined; if (text) announce(text); };
  onMounted(() => { if (props.status) prepareAnnouncer(); say(); });
  // Before the render, so that the focus is still found in the question and the answer. A reader who had it there gets it back
  // on the thanks and hears them so; for everybody else the status element says them.
  watch([state, () => props.status], ([next, status]) => {
    if (status) reported.value = false;
    const sent = next === 'success'; if (sent === Boolean(place.value)) return;
    returns = !sent && holdsFocus(message.value);
    place.value = sent ? replaced().some(holdsFocus) ? 'focus' : 'status' : undefined;
  });
  watch(state, say);
  watch(place, now => {
    if (now === 'focus') message.value?.focus();
    else if (returns) { const [answers] = replaced(); if (answers) getGroupControl(answers)?.focus(); }
  }, { flush: 'post' });
  const paragraph = () => {
    const thanks = needText(component, 'successMessage', props.successMessage);
    return thanks && h('p', { ref: message, class: 'hw-feedback-success', tabindex: -1 }, [h(Icon, { name: 'checkmark-circle-02' }), ' ', thanks]);
  };
  // While the answer is on its way every control keeps its place and its focus, and a press waits.
  const busy = () => state.value === 'loading' && !props.disabled, waits = () => !!props.disabled || busy();
  return {
    /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
    status: () => props.status ?? (reported.value ? 'success' : undefined),
    busy, waits,
    /** The thanks stand in the place of the question and the answer. */
    sent: () => place.value !== undefined,
    /** `report` hands the answer to the application. */
    send(report: () => void) { if (waits()) return; report(); if (!props.status) reported.value = true; },
    /** The question comes back, unless the application says where the answer is. */
    reset() { reported.value = false; },
    /** The place of the alert is below the button that sends. */
    alert() {
      const failure = state.value === 'error' ? needText(component, 'errorMessage', props.errorMessage, 'status is "error"') : undefined;
      return failure && h('p', { class: 'hw-error', role: 'alert' }, failure);
    },
    /** In the page from the first render, so that what comes into the status element is announced. */
    thanks() {
      const text = paragraph();
      return [place.value === 'focus' ? text : null, h('div', { role: 'status' }, place.value === 'status' && text ? [text] : [])];
    },
  };
}

/** What an answer holds besides the choice itself. */
interface Answer { comment: string; reasons?: string[] }
interface AnswerStep {
  class: string;
  /** The reasons offered for the current answer. */
  reasons?: readonly Option[];
  reasonsLabel?: string;
  commentLabel?: string;
  submitLabel?: string;
  disabled?: boolean;
  onSend: () => void;
}
/** The step after the choice: its reasons as checkboxes, a comment and the button that sends. Called at render. */
export function answerStep<Value extends Answer>(component: string, model: Pick<ReturnType<typeof useValue<Value>>, 'value' | 'asked' | 'set'>, sending: Pick<ReturnType<typeof useSending>, 'busy' | 'waits' | 'alert'>, { class: name, reasons, reasonsLabel, commentLabel, submitLabel, disabled, onSend }: AnswerStep) {
  const current = model.value.value, waiting = sending.busy() || undefined;
  const legend = reasons?.length ? needText(component, 'reasonsLabel', reasonsLabel, 'the current answer has reasons') : undefined;
  return h('div', { class: name }, [
    reasons?.length ? h('fieldset', { class: 'hw-field hw-feedback-reasons', disabled }, [
      legend && h('legend', { class: 'hw-label' }, legend),
      ...reasons.map(option => h('label', { class: 'hw-choice', key: option.value }, [
        h('input', {
          class: 'hw-checkbox', type: 'checkbox', value: option.value, checked: !!current.reasons?.includes(option.value), disabled: option.disabled, 'aria-disabled': waiting,
          onChange: (event: Event) => {
            const box = event.currentTarget as HTMLInputElement;
            if (!sending.waits()) model.set({ ...model.asked(), reasons: toggleOption(reasons, model.asked().reasons, option.value, box.checked) });
            // A choice that did not count is taken back: the answer is on its way, or a controlled value did not follow.
            void nextTick(() => { box.checked = !!model.value.value.reasons?.includes(option.value); });
          },
        }),
        option.label,
      ])),
    ]) : null,
    // A form reset is applied to the whole answer, so the comment has nothing of its own to go back to.
    h(Textarea, { label: commentLabel, modelValue: current.comment, defaultValue: current.comment, 'onUpdate:modelValue': (comment: string) => model.set({ ...model.asked(), comment }), disabled, readonly: waiting }),
    h(Button, { disabled, 'aria-disabled': waiting, 'aria-busy': waiting, onClick: onSend }, () => submitLabel),
    sending.alert(),
  ]);
}
