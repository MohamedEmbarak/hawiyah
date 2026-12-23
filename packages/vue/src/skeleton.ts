import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';

export const Skeleton = defineComponent({
  name: 'HwSkeleton', inheritAttrs: false, props: { variant: String as PropType<'text' | 'circle'> },
  setup(props, { attrs }) { return () => h('span', mergeProps(attrs, { class: 'hw-skeleton', 'aria-hidden': 'true', 'data-variant': props.variant ?? attrs['data-variant'] })); },
});
