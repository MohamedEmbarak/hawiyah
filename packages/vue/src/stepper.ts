import { defineComponent, h, inject, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { getStepControl, getStepStates, isStepChosen } from '@hawiyah/core/internal';
import { listener, listens, needText, rootLabel, stepperOwner } from './shared.js';

export interface StepItem {
  value: string;
  label: string;
  description?: string;
  /** Replaces the state that follows from the place of the step. A step with an error is not complete; at the current place it stays the current one. */
  status?: 'complete' | 'current' | 'upcoming' | 'error';
  /** Address of the step, for a form with one page for each step. The name of the step is then a link. */
  href?: string;
  /** `true` lets the reader go to a step that is still upcoming, `false` keeps the name of any step plain text. */
  selectable?: boolean;
}
export const Stepper = defineComponent({
  name: 'HwStepper', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly StepItem[]>, required: true },
    current: String,
    /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
    activeIndex: Number,
    label: String,
    /** Visually hidden state text after the label of a complete step, of an upcoming one, and of one with an error, which is required with such a step. */
    completeLabel: String, upcomingLabel: String, errorLabel: String,
    /** Prints the number in the marker of a step, for example with the digits of the page; as given without it. */
    formatValue: Function as PropType<(value: number) => string>,
    /** `vertical` puts the steps below each other at every width, as every stepper does below 40rem. */
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    /** `bottom` puts the name and the description under the marker of a horizontal stepper. */
    labelPlacement: { type: String as PropType<'end' | 'bottom'>, default: 'end' },
    // The reader chose a complete step, or an upcoming one with `selectable: true`. The names of those steps and of the current one are buttons
    // while @step-select is bound. The application answers with the next `current`; the stepper moves nothing by itself.
    onStepSelect: listener<[value: string]>(),
  },
  setup(props, { attrs, emit }) {
    const owner = inject(stepperOwner, 'Stepper');
    return () => {
      const states = getStepStates(props.items, props.current, props.activeIndex);
      return h('ol', mergeProps({ 'aria-label': rootLabel(owner, props.label, attrs) }, attrs, { class: 'hw-stepper', 'data-orientation': props.orientation === 'vertical' ? 'vertical' : undefined, 'data-label-placement': props.labelPlacement === 'bottom' ? 'bottom' : undefined }), props.items.map((item, index) => {
        const { status, current } = states[index]!, control = getStepControl(item, status, listens(props.onStepSelect)), place = current ? 'step' : undefined;
        // Text equivalent of the state; the current step is announced by aria-current.
        const text = status === 'complete' ? needText(owner, 'completeLabel', props.completeLabel) : status === 'upcoming' ? needText(owner, 'upcomingLabel', props.upcomingLabel) : status === 'error' ? needText(owner, 'errorLabel', props.errorLabel, 'a step has the status error') : undefined;
        const state = text && h('span', { class: 'hw-sr-only', 'data-hw-step-status': '' }, ` ${text}`);
        const trigger = control && { class: 'hw-step-trigger', 'aria-current': place, onClick: (event: MouseEvent) => { if (isStepChosen(event, control, current)) emit('stepSelect', item.value); } };
        return h('li', { key: item.value, class: 'hw-step', 'data-state': status, 'data-hw-step-number': props.formatValue?.(index + 1), 'aria-current': control ? undefined : place }, [
          !trigger ? h('span', {}, item.label) : control === 'link' ? h('a', { ...trigger, href: item.href }, [item.label, state]) : h('button', { ...trigger, type: 'button' }, [item.label, state]),
          !trigger && state,
          item.description && h('p', { class: 'hw-hint' }, item.description),
        ]);
      }));
    };
  },
});
