import { defineComponent, h, mergeProps, onMounted, onUpdated, ref } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { checkBadgeText } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import type { Tone } from './shared.js';

export const Badge = defineComponent({
  name: 'HwBadge', inheritAttrs: false,
  props: {
    /** What the badge says of its subject; `primary` is the colour of the brand. */
    tone: { type: String as PropType<Tone | 'primary'>, default: 'neutral' },
    /** `soft` when not given. For a kind take `neutral` or `outline`, for a state `soft` or `dot`; `inverted` is for the one thing
     * on a page that must be seen, and `ghost` for a place that has a fill of its own. */
    variant: String as PropType<'soft' | 'neutral' | 'outline' | 'inverted' | 'ghost' | 'dot'>,
    /** An icon before the text. It is decoration: the text says the same. */
    icon: String as PropType<IconName>,
    /** An icon after the text. */
    iconEnd: String as PropType<IconName>,
  },
  setup(props, { attrs, slots }) {
    const element = ref<HTMLElement>(), check = () => { if (props.icon || props.iconEnd) checkBadgeText('Badge', element.value!); };
    onMounted(check); onUpdated(check);
    return () => h('span', mergeProps(attrs, { ref: element, class: 'hw-badge', 'data-tone': props.tone, 'data-variant': props.variant ?? attrs['data-variant'] }), [props.icon ? h(Icon, { name: props.icon }) : undefined, slots.default?.(), props.iconEnd ? h(Icon, { name: props.iconEnd }) : undefined]);
  },
});
