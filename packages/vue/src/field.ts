import { computed, defineComponent, h, mergeProps, useId } from 'vue';
import type { Slot, SlotsType, VNodeArrayChildren, VNodeChild } from 'vue';
import { decorationProps, isDecorated, joinIds, provideField, requiredMarker } from './shared.js';
import type { FieldContext, FieldDecoration } from './shared.js';

export const Field = defineComponent({
  name: 'HwField', inheritAttrs: false, props: { ...decorationProps, controlId: String },
  slots: Object as SlotsType<{ default?: Slot<FieldContext> }>,
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`;
    const context = computed(() => ({ id: props.controlId ?? generated, labelId: props.label ? `${props.controlId ?? generated}-label` : undefined,
      describedby: joinIds(props.hint && `${props.controlId ?? generated}-hint`, props.error && `${props.controlId ?? generated}-error`), invalid: Boolean(props.error), required: props.required }));
    provideField(context);
    return () => h('div', mergeProps(attrs, { class: 'hw-field' }), [
      props.label && h('label', { class: 'hw-label', id: context.value.labelId, for: context.value.id }, [props.label, props.required && requiredMarker()]),
      slots.default?.(context.value),
      props.hint && h('p', { class: 'hw-hint', id: `${context.value.id}-hint` }, props.hint),
      props.error && h('p', { class: 'hw-error', id: `${context.value.id}-error` }, props.error),
    ]);
  },
});

/** `produced` is a message the component itself produces (a violated constraint): it fills the one p.hw-error
 * with role=alert when the application gives no `error`, whose text always wins and has no role. A component that can
 * produce one passes '' while there is none, so that its wrapper stands from the start. */
export function decorate(props: FieldDecoration, id: string, content: VNodeChild, extraClass?: string, decorationId = id, produced?: VNodeChild) {
  if (!extraClass && produced === undefined && !isDecorated()) return content;
  return h('div', { class: ['hw-field', extraClass] }, [
    props.label && h('label', { class: 'hw-label', id: `${decorationId}-label`, for: id }, [props.label, props.required && requiredMarker()]), content,
    props.hint && h('p', { class: 'hw-hint', id: `${decorationId}-hint` }, props.hint),
    Boolean(props.error || produced) && h('p', { class: 'hw-error', id: `${decorationId}-error`, role: props.error ? undefined : 'alert' }, [props.error || produced] as VNodeArrayChildren),
  ]);
}
