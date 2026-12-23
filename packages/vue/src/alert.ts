import { defineComponent, h, mergeProps } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { Button } from './button.js';
import { listener, listens, needText } from './shared.js';
import type { PlainSlot, Tone } from './shared.js';

export const Alert = defineComponent({
  name: 'HwAlert', inheritAttrs: false, props: { tone: { type: String as PropType<Tone>, default: 'info' }, title: String, variant: String as PropType<'default' | 'outline' | 'minimal'>, closeLabel: String, onDismiss: listener<[]>() },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit }) { return () => h('div', mergeProps({ role: props.tone === 'danger' ? 'alert' : 'status' }, attrs, { class: 'hw-alert', 'data-tone': props.tone, 'data-variant': props.variant ?? attrs['data-variant'] }), [
    h('div', { class: 'hw-alert-content' }, [props.title && h('strong', {}, props.title), slots.default?.()]),
    // The alert never removes itself: the application removes it and places focus.
    listens(props.onDismiss) && h(Button, { variant: 'ghost', class: 'hw-alert-dismiss', 'aria-label': needText('Alert', 'closeLabel', props.closeLabel, 'a dismiss listener is bound'), onClick: () => emit('dismiss') }, () => h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' })),
  ]); },
});
