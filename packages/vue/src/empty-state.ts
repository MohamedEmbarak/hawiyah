import { defineComponent, h, mergeProps } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import type { PropType } from 'vue';
import { headingTag } from './shared.js';

export const EmptyState = defineComponent({
  name: 'HwEmptyState', inheritAttrs: false, props: { title: { type: String, required: true }, description: String, headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 } },
  setup(props, { attrs, slots }) { return () => h('div', mergeProps(attrs, { class: 'hw-empty' }), [slots.icon && h('span', { class: 'hw-empty-icon', 'aria-hidden': 'true' }, slots.icon()), h(headingTag(props.headingLevel, 3), {}, props.title), props.description && h('p', {}, props.description), slots.default?.(), slots.action?.()]); },
});
