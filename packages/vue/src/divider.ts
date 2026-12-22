import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';

export const Divider = defineComponent({
  name: 'HwDivider', inheritAttrs: false,
  props: {
    tone: String as PropType<'neutral' | 'primary' | 'gold' | 'tertiary'>,
    orientation: String as PropType<'horizontal' | 'vertical'>,
  },
  setup(props, { attrs }) {
    return () => h('hr', mergeProps({ 'data-tone': props.tone, 'aria-orientation': props.orientation }, attrs, { class: 'hw-divider' }));
  },
});
