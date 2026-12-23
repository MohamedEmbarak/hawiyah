import { defineComponent, h, mergeProps, onMounted, onUpdated, ref } from 'vue';
import type { PropType } from 'vue';
import { checkIndicatorLabel, getIndicatorText, hasText } from '@hawiyah/core/internal';
import { hasContent } from './shared.js';

/** A count or a dot on the corner of the element in its slot, or alone in a line of text. It is no live region: the
 * application says once and in words what is new. */
export const Indicator = defineComponent({
  name: 'HwIndicator', inheritAttrs: false,
  props: {
    /** The number to show. Zero shows nothing. */
    count: Number,
    /** The highest number that is written out. Above it the mark says `99+`. */
    max: { type: Number, default: 99 },
    showZero: Boolean,
    /** A word in place of the number, or the number in other digits. */
    content: String,
    /** A dot in place of the number. Its meaning in words is `label`. */
    dot: Boolean,
    tone: { type: String as PropType<'danger' | 'primary' | 'neutral' | 'success' | 'warning' | 'info'>, default: 'danger' },
    /** The corner of the element that it stands on. */
    placement: { type: String as PropType<'top-end' | 'top-start' | 'bottom-end' | 'bottom-start'>, default: 'top-end' },
    /** `circle` moves it from the corner of the box onto the edge of a round element, such as an avatar. */
    anchor: String as PropType<'square' | 'circle'>,
    /** The meaning in words, read in place of the mark. On a button or a link leave it out and put the words into the name of
     * the control. */
    label: String,
  },
  setup(props, { attrs, slots }) {
    const element = ref<HTMLElement>();
    const check = () => { if (getIndicatorText(props) === '' && !hasText(props.label)) checkIndicatorLabel('Indicator', element.value!); };
    onMounted(check); onUpdated(check);
    return () => {
      const children = slots.default?.(), alone = !hasContent(children), text = getIndicatorText(props), words = text !== undefined && hasText(props.label);
      return h('span', mergeProps(attrs, { ref: element, class: 'hw-indicator', 'data-inline': alone ? '' : undefined, 'data-placement': alone ? undefined : props.placement, 'data-anchor': alone ? undefined : props.anchor }), [
        children,
        text === undefined ? undefined : h('span', { class: ['hw-indicator-mark', text && 'hw-badge'], 'data-dot': text ? undefined : '', 'data-tone': props.tone, 'data-size': text ? 'sm' : undefined, 'aria-hidden': alone && text && !words ? undefined : 'true' }, text),
        words ? h('span', { class: 'hw-sr-only' }, props.label) : undefined,
      ]);
    };
  },
});
