import { defineComponent } from 'vue';
import { useChoiceGroup, choiceGroupProps } from './choice-group.js';
import { useValue } from './shared.js';

/** One choice from a visible list. `modelValue` is '' while nothing is chosen. The radios are native and share `name`,
 * generated when it is absent. */
export const RadioGroup = defineComponent({
  name: 'HwRadioGroup',
  inheritAttrs: false,
  props: { ...choiceGroupProps, modelValue: String, defaultValue: { type: String, default: '' } },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', value));
    return useChoiceGroup(props, { attrs, slots, expose }, { component: 'RadioGroup', type: 'radio', selected: () => [model.value.value], choose: model.set, restore: () => model.set(props.defaultValue) });
  },
});
