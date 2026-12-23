import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import type { Tone } from './shared.js';

export const Badge = defineComponent({
  name: 'HwBadge', inheritAttrs: false, props: { tone: { type: String as PropType<Tone>, default: 'neutral' }, variant: String as PropType<'soft' | 'outline' | 'dot'> },
  setup(props, { attrs, slots }) { return () => h('span', mergeProps(attrs, { class: 'hw-badge', 'data-tone': props.tone, 'data-variant': props.variant ?? attrs['data-variant'] }), slots.default?.()); },
});
