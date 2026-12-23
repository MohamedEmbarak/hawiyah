import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { buttonEmits, buttonProps, useButtonRoot } from './button-root.js';
import { Icon } from './icon.js';

export type { ButtonVariant } from './button-root.js';
export const Button = defineComponent({
  name: 'HwButton', inheritAttrs: false,
  props: {
    ...buttonProps,
    /** An icon before the label: what the action is. It is decoration, so the label says everything. */
    icon: String as PropType<IconName>,
    /** An icon after the label: where the action leads, or "arrow-down-01" on a button that opens a menu. */
    iconEnd: String as PropType<IconName>,
    /** As wide as its container; "narrow" below 40rem only. */
    fullWidth: { type: [Boolean, String] as PropType<boolean | 'narrow'>, default: undefined },
  },
  emits: buttonEmits,
  setup(props, context) {
    const { attrs, slots } = context, render = useButtonRoot('Button', props, context);
    const icon = (name: IconName | undefined) => name ? [h(Icon, { name })] : [];
    return () => render({ 'data-full-width': props.fullWidth || attrs['data-full-width'] }, [...icon(props.icon), ...slots.default?.() ?? [], ...icon(props.iconEnd)]);
  },
});
