import { defineComponent, h, mergeProps, ref } from 'vue';
import type { PropType } from 'vue';
import { isDisabled } from '@hawiyah/core/internal';
import { controlHandle } from './shared.js';

export const Card = defineComponent({
  name: 'HwCard', inheritAttrs: false,
  props: { variant: String as PropType<'default' | 'flat' | 'elevated' | 'outlined' | 'ghost'>, href: String, disabled: Boolean },
  setup(props, { attrs, slots, expose }) { const element = ref<HTMLElement>(); expose(controlHandle(element, card => isDisabled(card) ? undefined : card)); return () => {
    const action = props.href !== undefined;
    const { onClick, ...rest } = attrs;
    return h(action ? 'a' : 'article', mergeProps(rest, {
      ref: element, class: ['hw-card', action && 'hw-card-action'],
      'data-variant': props.variant ?? attrs['data-variant'], 'data-disabled': props.disabled || undefined,
      ...(action ? { href: props.disabled ? undefined : props.href, role: props.disabled ? 'link' : attrs.role, 'aria-disabled': props.disabled || undefined, tabindex: props.disabled ? -1 : attrs.tabindex } : {}),
      onClick: (event: MouseEvent) => {
        if (props.disabled) { event.preventDefault(); event.stopPropagation(); return; }
        for (const handler of Array.isArray(onClick) ? onClick : [onClick]) if (typeof handler === 'function') handler(event);
      },
    }), [slots.header && h('header', { class: 'hw-card-header' }, slots.header()), h('div', { class: 'hw-card-body' }, slots.default?.()), slots.footer && h('footer', { class: 'hw-card-footer' }, slots.footer())]);
  }; },
});
