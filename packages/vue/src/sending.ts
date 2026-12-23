// What Feedback and RatingFeedback do alike: an answer waits, is on its way, has failed, or is thanked for.
import { computed, h, onMounted, ref, watch } from 'vue';
import type { ExtractPropTypes, PropType, Ref } from 'vue';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus } from '@hawiyah/core';
import { focusedBeside, prepareAnnouncer } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { needText, useSettings } from './shared.js';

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
export function useSending(component: string, props: Readonly<ExtractPropTypes<typeof sendingProps>>, root: Ref<HTMLElement | undefined>, parts: string) {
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
    else if (returns) replaced()[0]?.querySelector<HTMLElement>('button, input')?.focus();
  }, { flush: 'post' });
  const paragraph = () => {
    const thanks = needText(component, 'successMessage', props.successMessage);
    return thanks && h('p', { ref: message, class: 'hw-feedback-success', tabindex: -1 }, [h(Icon, { name: 'checkmark-circle-02' }), ' ', thanks]);
  };
  return {
    /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
    status: () => props.status ?? (reported.value ? 'success' : undefined),
    loading: () => state.value === 'loading',
    /** The thanks stand in the place of the question and the answer. */
    sent: () => place.value !== undefined,
    /** Call it after the event. */
    report() { if (!props.status) reported.value = true; },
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
