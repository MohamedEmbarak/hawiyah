import { defineComponent, h, mergeProps, ref } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { controlHandle } from './shared.js';
import type { PlainSlot } from './shared.js';

/** The look of a Button, also used by the packaged triggers of Menu and Popover. */
export type ButtonVariant = 'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'ghost' | 'soft' | 'link';
export const Button = defineComponent({
  name: 'HwButton', inheritAttrs: false,
  props: { variant: { type: String as PropType<ButtonVariant>, default: 'primary' }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, loading: Boolean, disabled: Boolean, type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' } },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, expose }) {
    const element = ref<HTMLButtonElement>();
    expose(controlHandle(element));
    return () => h('button', mergeProps(attrs, { ref: element, class: 'hw-button', type: props.type, disabled: props.disabled || props.loading, 'aria-busy': props.loading || attrs['aria-busy'], 'data-variant': props.variant, 'data-size': props.size }), slots.default?.());
  },
});
