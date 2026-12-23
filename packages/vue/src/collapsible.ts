import { defineComponent, h, mergeProps, useId } from 'vue';
import { useDetails } from './details.js';
import { controlHandle, useValue } from './shared.js';

export const Collapsible = defineComponent({
  name: 'HwCollapsible', inheritAttrs: false,
  props: { label: { type: String, required: true }, open: { type: Boolean, default: undefined }, defaultOpen: Boolean, disabled: Boolean },
  emits: { 'update:open': (_value: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}-content`;
    const model = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
    const { element, details, summary, content } = useDetails(() => ({ open: model.value.value, disabled: props.disabled, name: attrs.name as string | undefined }), next => {
      const held = model.asked(); if (next !== held) model.set(!held);
    });
    expose(controlHandle(element, root => root.querySelector<HTMLElement>(':scope > summary')));
    return () => h('details', mergeProps(attrs, { class: 'hw-collapsible' }, details()), [
      h('summary', { ...summary(), class: 'hw-collapsible-trigger', 'aria-controls': id }, props.label),
      h('div', { ref: content, class: 'hw-collapsible-content', id }, slots.default?.()),
    ]);
  },
});
