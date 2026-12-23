import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { createAccordionMotion } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';
import type { HeadingLevelOption } from '@hawiyah/core';
import type { PropType, VNodeChild } from 'vue';
import { headingTag, useValue } from './shared.js';

export interface AccordionItem {
  value: string; title: string; content?: VNodeChild;
  /** Initially open; read only when neither `expanded` nor `defaultExpanded` is given. */
  open?: boolean;
  /** The reader can reach the title but not open or close the item; the application still can. */
  disabled?: boolean;
}
const AccordionDetail = defineComponent({
  props: { open: Boolean, name: String, disabled: Boolean },
  emits: { change: (_open?: boolean) => true },
  setup(props, { slots, emit }) {
    const details = ref<HTMLDetailsElement>();
    const content = ref<HTMLElement>();
    const initialOpen = props.open;
    let motion: AccordionMotion | undefined;
    const change = (next?: boolean) => emit('change', next);
    const setupMotion = () => {
      motion?.destroy();
      if (props.name) details.value!.setAttribute('name', props.name); else details.value!.removeAttribute('name');
      motion = createAccordionMotion(details.value!, content.value!, change, { disabled: () => props.disabled });
      motion.setOpen(props.open, true);
    };
    onMounted(setupMotion);
    watch(() => props.name, () => { if (details.value) setupMotion(); }, { flush: 'post' });
    watch(() => props.open, next => motion?.setOpen(next), { flush: 'post' });
    watch(() => props.disabled, () => motion?.refresh(), { flush: 'post' });
    onBeforeUnmount(() => motion?.destroy());
    return () => h('details', { ref: details, class: 'hw-accordion-item', name: props.name, open: initialOpen, onToggle: () => motion?.nativeToggle() }, [
      // A link, button or form control inside a rich title acts on its own and does not toggle the item.
      h('summary', { class: 'hw-accordion-trigger', 'aria-disabled': props.disabled || undefined, onClick: (event: MouseEvent) => { if ((event.target as Element).closest('a,button,input,select,textarea')) return; event.preventDefault(); if (!props.disabled) change(); } }, slots.title?.()),
      h('div', { ref: content, class: 'hw-accordion-content' }, slots.default?.()),
    ]);
  },
});
export const Accordion = defineComponent({
  name: 'HwAccordion', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly AccordionItem[]>, required: true },
    /** At most one item is open: opening one reports `[value]` once. */
    exclusive: Boolean,
    /** Values of the open items. */
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: Array as PropType<readonly string[]>,
    /** `disabled` for every item. */
    disabled: Boolean,
    /** Level of the titles, 1 to 6: one below the heading before the accordion. `false` prints them as plain text. */
    headingLevel: { type: [Number, Boolean] as PropType<HeadingLevelOption>, default: 3 },
  },
  emits: { 'update:expanded': (_value: string[]) => true },
  setup(props, { attrs, slots, emit }) {
    const group = `hw-${useId()}`;
    const model = useValue<readonly string[] | undefined>(() => props.expanded, props.defaultExpanded, value => emit('update:expanded', [...value!]));
    // Until an item is toggled, the items with `open` are open, also those that arrive later.
    const shown = (held: readonly string[] | undefined) => { const values = held ?? props.items.filter(item => item.open).map(item => item.value); return props.exclusive ? values.slice(0, 1) : values; };
    const current = computed(() => shown(model.value.value));
    // Without `open` the item is toggled. A peer that closes because another item opened asks for a state that is already
    // held: one change, one report.
    const request = (value: string, open?: boolean) => {
      const values = shown(model.asked()), opened = values.includes(value);
      if (open !== opened) model.set(opened ? values.filter(other => other !== value) : props.exclusive ? [value] : [...values, value]);
    };
    const title = (item: AccordionItem, index: number) => {
      const content = slots.title?.({ item, index }) ?? item.title;
      return props.headingLevel === false ? content : h(headingTag(props.headingLevel, 3), { class: 'hw-accordion-heading' }, content);
    };
    return () => h('div', mergeProps(attrs, { class: 'hw-accordion' }), props.items.map((item, index) => h(AccordionDetail, { key: item.value, name: props.exclusive ? group : undefined, open: current.value.includes(item.value), disabled: props.disabled || item.disabled, onChange: (next?: boolean) => request(item.value, next) }, { title: () => title(item, index), default: () => slots.content?.({ item, index }) ?? item.content })));
  },
});
