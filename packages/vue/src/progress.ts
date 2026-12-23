import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { rootLabel } from './shared.js';

export const Progress = defineComponent({
  name: 'HwProgress', inheritAttrs: false, props: { label: String, value: Number, max: { type: Number, default: 100 }, size: String as PropType<'sm' | 'lg'> },
  setup(props, { attrs }) { return () => h('progress', mergeProps(attrs, { class: 'hw-progress', 'aria-label': rootLabel('Progress', props.label, attrs), 'data-size': props.size ?? attrs['data-size'], value: props.value, max: props.max })); },
});
