import { defineComponent, h, mergeProps, provide } from 'vue';
import type { PropType } from 'vue';
import { getStepProgressState } from '@hawiyah/core/internal';
import { Stepper } from './stepper.js';
import type { StepItem } from './stepper.js';
import { cssValue, needText, optionalText, ownText, rootLabel, stepperOwner, textOf, withoutName } from './shared.js';

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current and the next step. It moves nothing by itself. */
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
    /** Visible text of the place in the sequence. `position` is 0 before the first step and `total` once all are complete. */
    getProgressLabel: { type: [String, Function] as PropType<string | ((position: number, total: number) => string)>, required: true },
    /** Text for the step after the current one. Not rendered on the last step. */
    getNextLabel: [String, Function] as PropType<string | ((item: StepItem) => string)>,
    /** Prints the two numbers inside the decorative ring, for example with the digits of the page; as given without it. */
    formatValue: Function as PropType<(value: number) => string>,
    /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
    display: { type: String as PropType<'responsive' | 'radial' | 'list'>, default: 'responsive' },
    tone: { type: String as PropType<'primary' | 'neutral'>, default: 'primary' },
  },
  setup(props, { attrs }) {
    provide(stepperOwner, 'StepProgress');
    return () => {
      const naming = { 'aria-label': rootLabel('StepProgress', props.label, attrs), 'aria-labelledby': attrs['aria-labelledby'] as string | undefined };
      // The empty string keeps a missing text a text for the inner Stepper, which renders nothing for it either.
      const completeLabel = needText('StepProgress', 'completeLabel', props.completeLabel), upcomingLabel = needText('StepProgress', 'upcomingLabel', props.upcomingLabel);
      const state = getStepProgressState(props.items, props.current, props.activeIndex);
      const position = textOf('StepProgress', 'getProgressLabel', props.getProgressLabel, [state.position, state.total]);
      const next = state.next && optionalText(ownText('StepProgress', 'getNextLabel', props.getNextLabel)?.(state.next));
      const print = props.formatValue ?? String;
      return h('div', mergeProps(withoutName(attrs), { class: 'hw-stepper-responsive', 'data-display': props.display, 'data-tone': props.tone }), [
        h(Stepper, { items: props.items, current: props.current, activeIndex: props.activeIndex, completeLabel, upcomingLabel, ...naming }),
        h('div', { class: 'hw-stepper-mobile', role: 'group', ...naming }, [
          h('span', { class: 'hw-stepper-ring', 'aria-hidden': 'true', ...cssValue('--hw-step-progress', `${state.progress}%`) }, `${print(state.position)}/${print(state.total)}`),
          h('div', { class: 'hw-stepper-summary' }, [
            position && h('p', { class: 'hw-stepper-position' }, position),
            state.current && h('strong', {}, state.current.label),
            next && h('p', { class: 'hw-stepper-next' }, next),
          ]),
        ]),
      ]);
    };
  },
});
