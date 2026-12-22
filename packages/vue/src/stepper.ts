import { defineComponent, h, inject, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { needText, rootLabel, stepperOwner } from './shared.js';

export interface StepItem { value: string; label: string; description?: string; status?: 'complete' | 'current' | 'upcoming' }
export const Stepper = defineComponent({
  name: 'HwStepper', inheritAttrs: false, props: { items: { type: Array as PropType<readonly StepItem[]>, required: true }, current: String, activeIndex: Number, label: String, completeLabel: { type: String, required: true }, upcomingLabel: { type: String, required: true } },
  setup(props, { attrs }) { const owner = inject(stepperOwner, 'Stepper'); return () => h('ol', mergeProps({ 'aria-label': rootLabel(owner, props.label, attrs) }, attrs, { class: 'hw-stepper' }), props.items.map((item, index) => {
    const requested = props.activeIndex ?? props.items.findIndex(step => step.value === props.current);
    const current = Number.isInteger(requested) && requested >= -1 && requested <= props.items.length ? requested : -1;
    const status = item.status ?? (index === current ? 'current' : index < current ? 'complete' : 'upcoming');
    // Text equivalent of the state; the current step is announced by aria-current.
    const stateText = status === 'complete' ? needText(owner, 'completeLabel', props.completeLabel) : status === 'upcoming' ? needText(owner, 'upcomingLabel', props.upcomingLabel) : undefined;
    return h('li', { key: item.value, class: 'hw-step', 'data-state': status, 'aria-current': status === 'current' ? 'step' : undefined }, [h('span', {}, item.label), stateText && h('span', { class: 'hw-sr-only', 'data-hw-step-status': '' }, stateText), item.description && h('p', { class: 'hw-hint' }, item.description)]);
  })); },
});
