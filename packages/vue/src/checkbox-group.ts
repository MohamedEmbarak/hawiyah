import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import { toggleOption } from '@hawiyah/core/internal';
import { useChoiceGroup, choiceGroupProps } from './choice-group.js';
import { useValue, validity } from './shared.js';

/** Any number of choices from a visible list. `modelValue` holds the checked values, reported in option order.
 * `required` means at least one; `requiredMessage` is then the custom validity message of a group without a choice. */
export const CheckboxGroup = defineComponent({
  name: 'HwCheckboxGroup',
  inheritAttrs: false,
  props: {
    ...choiceGroupProps,
    /** Required text when `required` is set. */
    requiredMessage: String,
    modelValue: Array as PropType<readonly string[]>,
    defaultValue: { type: Array as PropType<readonly string[]>, default: () => [] },
  },
  emits: { 'update:modelValue': (_value: string[]) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const model = useValue<readonly string[]>(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', [...value]));
    return useChoiceGroup(props, { attrs, slots, expose }, {
      component: 'CheckboxGroup', type: 'checkbox', selected: () => model.value.value,
      choose: (option, checked) => model.set(toggleOption(props.options, model.asked(), option, checked)), restore: () => model.set(props.defaultValue),
      message: required => validity('CheckboxGroup', 'requiredMessage', Boolean(required), props.requiredMessage, 'required is set'),
    });
  },
});
