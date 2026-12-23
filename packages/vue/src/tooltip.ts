import { cloneVNode, defineComponent, h, isVNode, mergeProps, onBeforeUnmount, ref, useId, watch } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { joinIds } from '@hawiyah/core/internal';
import type { PlainSlot } from './shared.js';

export const Tooltip = defineComponent({
  name: 'HwTooltip', inheritAttrs: false, props: { content: { type: String, required: true }, placement: {type: String as PropType<'top' | 'bottom' | 'start' | 'end'>, default: 'top'}, align: {type: String as PropType<'start' | 'center' | 'end'>, default: 'start'} },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    const id = `hw-${useId()}`;
    const open = ref(false);
    const root = ref<HTMLElement>();
    let hovered = false, focused = false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const show = () => { clearTimeout(hideTimer); open.value = true; };
    const hide = () => { clearTimeout(hideTimer); open.value = false; };
    const leave = () => {
      hovered = false;
      if (!focused) hideTimer = setTimeout(hide, 120);
    };
    const escape = (event: KeyboardEvent) => {
      if (!open.value || event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault(); event.stopPropagation(); hide();
    };
    watch(open, (visible, _, cleanup) => {
      const element = root.value;
      if (!visible || !element) return;
      const doc = element.ownerDocument;
      const outside = (event: PointerEvent) => { if (!element.contains(event.target as Node)) hide(); };
      doc.addEventListener('keydown', escape);
      doc.addEventListener('pointerdown', outside);
      cleanup(() => { doc.removeEventListener('keydown', escape); doc.removeEventListener('pointerdown', outside); });
    }, {flush: 'sync'});
    onBeforeUnmount(() => clearTimeout(hideTimer));
    return () => {
      const children = slots.default?.() ?? [];
      return h('span', mergeProps(attrs, {
        ref: root, class: 'hw-tooltip-anchor', 'data-hw': 'tooltip',
        onMouseenter: () => { hovered = true; show(); }, onMouseleave: leave,
        onFocusin: () => { focused = true; show(); },
        onFocusout: (event: FocusEvent) => {
          if (root.value?.contains(event.relatedTarget as Node | null)) return;
          focused = false;
          if (!hovered) hide();
        },
        onKeydown: escape,
      }), [
        ...children.map(child => isVNode(child) ? cloneVNode(child, { class: 'hw-tooltip-trigger', 'aria-describedby': joinIds(child.props?.['aria-describedby'], id) }) : child),
        h('span', { id, role: 'tooltip', class: 'hw-tooltip', 'data-placement': props.placement, 'data-align': props.align, hidden: !open.value }, props.content),
      ]);
    };
  },
});
