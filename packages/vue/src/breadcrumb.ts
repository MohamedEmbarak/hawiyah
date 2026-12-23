import { defineComponent, h, mergeProps, nextTick, ref, watch } from 'vue';
import type { PropType, SlotsType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { focusRevealedItem, getBreadcrumbTrail } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { needText, ownText, rootLabel, useValue } from './shared.js';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  /** An icon before the label. It is decoration: the label names the link. */
  icon?: IconName;
  /** The page the reader is on. Without a flagged item it is the last one. */
  current?: boolean;
  disabled?: boolean;
}
/** The current item is text with aria-current="page", never a link. */
export const Breadcrumb = defineComponent({
  name: 'HwBreadcrumb', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly BreadcrumbItem[]>, required: true }, label: String,
    /** A trail of more items than this, at least 2, shows the first and the last one with a button between them. `false` never shortens it. */
    visibleItems: { type: [Number, Boolean] as PropType<number | false>, default: 5 },
    /** Names the button that shows the hidden items. Required unless `visibleItems` is false. */
    expandLabel: String,
    /** Whether every item shows. */
    expanded: { type: Boolean, default: undefined }, defaultExpanded: Boolean,
    /** The words of the link that stands in place of the trail on a phone and leads to the parent page. Without it they are the label of that page. */
    getBackLabel: [String, Function] as PropType<string | ((item: BreadcrumbItem) => string)>,
    /** The trail stands on a coloured surface. */
    onColor: Boolean,
  },
  emits: { 'update:expanded': (expanded: boolean) => typeof expanded === 'boolean' },
  /** What an item shows, inside its link or text. */
  slots: Object as SlotsType<{ item?: { item: BreadcrumbItem; index: number; current: boolean } }>,
  setup(props, { attrs, emit, slots }) {
    const { value: expanded, set } = useValue(() => props.expanded, props.defaultExpanded, value => emit('update:expanded', value));
    const list = ref<HTMLElement>(), more = ref<HTMLElement>();
    let pressed = false;
    // The button goes away with the items it hid, so the focus that was on it goes on to them.
    watch(expanded, open => {
      const moves = pressed || (!!more.value && more.value.ownerDocument.activeElement === more.value); pressed = false;
      if (open && moves) void nextTick(() => { if (list.value) focusRevealedItem(list.value); });
    });
    return () => {
      const { items } = props, moreLabel = props.visibleItems === false ? undefined : needText('Breadcrumb', 'expandLabel', props.expandLabel, 'visibleItems is not false');
      const trail = getBreadcrumbTrail(items, moreLabel ? props.visibleItems : false, expanded.value), parent = items[trail.parent], backLabel = ownText('Breadcrumb', 'getBackLabel', props.getBackLabel);
      return h('nav', mergeProps({ 'aria-label': rootLabel('Breadcrumb', props.label, attrs), 'data-on-color': props.onColor ? 'true' : undefined }, attrs, { class: 'hw-breadcrumb', 'data-truncated': trail.truncated ? 'true' : undefined }), [
        parent && h('a', { class: 'hw-breadcrumb-back', href: parent.href }, [h(Icon, { name: 'arrow-left-01', size: 'sm' }), backLabel?.(parent) || parent.label]),
        h('ol', { ref: list }, items.flatMap((item, index) => {
          const current = index === trail.current, content = slots.item?.({ item, index, current }) ?? (item.icon ? [h(Icon, { name: item.icon, size: 'sm' }), item.label] : item.label);
          return [
            h('li', { key: index, 'data-hw-middle': trail.middle.includes(index) ? '' : undefined }, [current ? h('span', { 'aria-current': 'page' }, content)
              : item.href && !item.disabled ? h('a', { href: item.href }, content) : h('span', { role: item.disabled ? 'link' : undefined, 'aria-disabled': item.disabled || undefined }, content)]),
            ...(index === 0 && trail.middle.length ? [h('li', { key: 'more', 'data-hw-more': '' }, [h('button', { ref: more, type: 'button', class: 'hw-breadcrumb-more', 'aria-expanded': 'false', 'aria-label': moreLabel, onClick: () => { pressed = true; set(true); void nextTick(() => { pressed = false; }); } }, '…')])] : []),
          ];
        })),
      ]);
    };
  },
});
