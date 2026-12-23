import { onMounted, onUpdated, onBeforeUnmount, defineComponent, h, mergeProps, ref, watchEffect } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { observeReadonlyChoice } from '@hawiyah/core/internal';
import { controlHandle, decorationProps, useFailedSubmission, useField, useFormReset, useValue } from './shared.js';
import type { PlainSlot } from './shared.js';

export function choice<Value extends boolean | string>(kind: 'checkbox' | 'radio' | 'switch', normalize: (value: boolean | string) => Value) {
  return defineComponent({
    name: `Hw${kind[0]!.toUpperCase()}${kind.slice(1)}`, inheritAttrs: false,
    props: { ...decorationProps, modelValue: { type: [Boolean, String] as PropType<boolean | string>, default: undefined }, defaultValue: { type: [Boolean, String] as PropType<boolean | string>, default: false }, value: { type: String, default: 'on' }, readonly: Boolean, indeterminate: Boolean },
    emits: { 'update:modelValue': (_value: Value) => true },
    slots: Object as SlotsType<{ default?: PlainSlot }>,
    setup(props, { attrs, slots, emit, expose }) {
      const field = useField(props, attrs);
      const element = ref<HTMLInputElement>();
      useFailedSubmission(element, field.failed);
      const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', normalize(value)));
      const syncDefault = () => {
        const input = element.value;
        if (kind !== 'radio' || !input) return;
        const selected = props.defaultValue === props.value;
        if (input.defaultChecked !== selected) input.defaultChecked = selected;
      };
      useFormReset(element, () => {
        const input = element.value;
        if (kind !== 'radio' || !input?.form) { model.set(props.defaultValue); return; }
        const peers = input.name ? Array.from(input.form.elements).filter((node): node is HTMLInputElement =>
          node.matches('input[type="radio" i]') && node.getAttribute('name') === input.name) : [input];
        const checked = peers.find(peer => peer.checked);
        const restored = checked?.value ?? '';
        // A group has one reset result. Its other members synchronize silently
        // so an unchecked sibling cannot replace the selected default.
        if ((checked ?? peers[0]) === input) model.set(restored);
        else model.sync(restored);
      }, () => {
        if (element.value) element.value.checked = kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value);
      });
      let readonlyGuard: ReturnType<typeof observeReadonlyChoice> | undefined;
      onMounted(() => { if (element.value) readonlyGuard = observeReadonlyChoice(element.value); syncDefault(); });
      onUpdated(() => { readonlyGuard?.refresh(); syncDefault(); });
      onBeforeUnmount(() => readonlyGuard?.destroy());
      watchEffect(() => { if (element.value) element.value.indeterminate = kind === 'checkbox' && props.indeterminate; });
      expose(controlHandle(element));
      return () => h('div', { class: 'hw-field' }, [
        h('label', { class: 'hw-choice', for: field.id.value, id: props.label ? `${field.id.value}-label` : undefined }, [
          h('input', mergeProps(attrs, field.controlAttrs.value, { ref: element, class: `hw-${kind}`, type: kind === 'radio' ? 'radio' : 'checkbox', role: kind === 'switch' ? 'switch' : attrs.role,
            readOnly: props.readonly, 'aria-disabled': props.readonly || attrs['aria-disabled'], value: props.value, checked: kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value),
            onChange: (event: Event) => { if (!props.readonly) model.set(kind === 'radio' ? props.value : (event.target as HTMLInputElement).checked); } })),
          props.label ?? slots.default?.(),
        ]),
        props.hint && h('p', { class: 'hw-hint', id: `${field.id.value}-hint` }, props.hint),
        props.error && h('p', { class: 'hw-error', id: `${field.id.value}-error` }, props.error),
      ]);
    },
  });
}
