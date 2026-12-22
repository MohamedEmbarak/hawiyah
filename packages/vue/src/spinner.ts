import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { needText, optionalText } from './shared.js';

export const Spinner = defineComponent({
  name: 'HwSpinner', inheritAttrs: false, props: { label: String, size: String as PropType<'sm' | 'lg'> },
  setup(props, { attrs }) { return () => {
    // An application name or aria-hidden (a decorative spinner beside visible text) makes label optional.
    const decorative = String(attrs['aria-hidden']) === 'true';
    const named = !!optionalText(attrs['aria-label']) || !!optionalText(attrs['aria-labelledby']);
    const name = decorative || named ? optionalText(props.label) : needText('Spinner', 'label', props.label);
    return h('span', mergeProps(attrs, { class: 'hw-spinner', role: 'status', 'data-size': props.size ?? attrs['data-size'] }), name ? [h('span', { class: 'hw-sr-only' }, name)] : undefined);
  }; },
});
