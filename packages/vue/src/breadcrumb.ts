import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { rootLabel } from './shared.js';

export interface BreadcrumbItem { label: string; href?: string; current?: boolean; disabled?: boolean }
export const Breadcrumb = defineComponent({
  name: 'HwBreadcrumb', inheritAttrs: false, props: { items: { type: Array as PropType<readonly BreadcrumbItem[]>, required: true }, label: String },
  setup(props, { attrs }) { return () => {
    // One current item: the first flagged `current`, else the last. It is text, never a link.
    const flagged = props.items.findIndex(item => item.current);
    const currentIndex = flagged === -1 ? props.items.length - 1 : flagged;
    return h('nav', mergeProps({ 'aria-label': rootLabel('Breadcrumb', props.label, attrs) }, attrs, { class: 'hw-breadcrumb' }), [h('ol', {}, props.items.map((item, index) => h('li', { key: index }, [index === currentIndex
      ? h('span', { 'aria-current': 'page' }, item.label)
      : h(item.href && !item.disabled ? 'a' : 'span', { href: item.disabled ? undefined : item.href, role: item.disabled ? 'link' : undefined, 'aria-disabled': item.disabled || undefined }, item.label)])))]);
  }; },
});
