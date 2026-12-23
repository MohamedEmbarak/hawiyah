import { defineComponent, h, mergeProps, provide } from 'vue';
import type { PropType } from 'vue';
import { getStepProgressState } from '@hawiyah/core/internal';
import { Stepper } from './stepper.js';
import type { StepItem } from './stepper.js';
import { cssValue, listener, needText, optionalText, ownText, rootLabel, stepperOwner, textOf, withoutName } from './shared.js';

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current step and its neighbours. It moves nothing by itself. */
export const StepProgress = defineComponent({
  name: 'HwStepProgress', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly StepItem[]>, required: true },
    /** Value of the current step. */
    current: String,
    /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
    activeIndex: Number,
    /** Names the list and the group of the radial view; an aria-label or aria-labelledby replaces it there. */
    label: String,
    /** Visually hidden state text of a complete step and of an upcoming step in the list. */
    completeLabel: String, upcomingLabel: String,
    /** State text of a step with an error; required with such a step. It is hidden in the list and visible after the name in the radial view. */
    errorLabel: String,
    /** Visible text of the place in the sequence. `position` is 0 before the first step and `total` at the last one and at the end, where `complete` is true. */
    getProgressLabel: { type: [String, Function] as PropType<string | ((position: number, total: number, complete: boolean) => string)>, required: true },
    /** Text for the step before the current one. Not rendered on the first step. */
    getPreviousLabel: [String, Function] as PropType<string | ((item: StepItem) => string)>,
    /** Text for the step after the current one. Not rendered on the last step. */
    getNextLabel: [String, Function] as PropType<string | ((item: StepItem) => string)>,
    /** Prints the numbers in the markers and in the decorative ring, for example with the digits of the page; as given without it. */
    formatValue: Function as PropType<(value: number) => string>,
    // As in Stepper: the names of the steps that the reader can go to are buttons in the list while @step-select is bound.
    onStepSelect: listener<[value: string]>(),
    /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
    display: { type: String as PropType<'responsive' | 'radial' | 'list'>, default: 'responsive' },
    tone: { type: String as PropType<'primary' | 'neutral'>, default: 'primary' },
  },
  setup(props, { attrs }) {
    provide(stepperOwner, 'StepProgress');
    return () => {
      const naming = { 'aria-label': rootLabel('StepProgress', props.label, attrs), 'aria-labelledby': attrs['aria-labelledby'] as string | undefined, 'aria-describedby': attrs['aria-describedby'] as string | undefined };
      const { items, current, activeIndex, completeLabel, upcomingLabel, errorLabel, formatValue, onStepSelect } = props;
      const state = getStepProgressState(items, current, activeIndex);
      const position = textOf('StepProgress', 'getProgressLabel', props.getProgressLabel, [state.position, state.total, state.complete]);
      const previous = state.previous && optionalText(ownText('StepProgress', 'getPreviousLabel', props.getPreviousLabel)?.(state.previous));
      const next = state.next && optionalText(ownText('StepProgress', 'getNextLabel', props.getNextLabel)?.(state.next));
      // The list reports a missing text of its steps, in the name of this component.
      const wrong = state.current?.status === 'error' && needText('StepProgress', 'errorLabel', errorLabel, 'a step has the status error');
      const print = props.formatValue ?? String;
      return h('div', mergeProps(withoutName(attrs), { 'aria-describedby': undefined }, { class: 'hw-stepper-responsive', 'data-display': props.display, 'data-tone': props.tone }), [
        h(Stepper, { items, current, activeIndex, completeLabel, upcomingLabel, errorLabel, formatValue, onStepSelect, ...naming }),
        h('div', { class: 'hw-stepper-mobile', role: 'group', ...naming }, [
          h('span', { class: 'hw-stepper-ring', 'aria-hidden': 'true', ...cssValue('--hw-step-progress', `${state.progress}%`) }, `${print(state.position)}/${print(state.total)}`),
          h('div', { class: 'hw-stepper-summary' }, [
            position && h('p', { class: 'hw-stepper-position' }, position),
            state.current && h('strong', {}, [state.current.label, wrong && h('span', { class: 'hw-stepper-error' }, ` ${wrong}`)]),
            state.current?.description && h('p', { class: 'hw-stepper-description' }, state.current.description),
            previous && h('p', { class: 'hw-stepper-previous' }, previous),
            next && h('p', { class: 'hw-stepper-next' }, next),
          ]),
        ]),
      ]);
    };
  },
});
