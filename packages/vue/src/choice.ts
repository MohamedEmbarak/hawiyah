import { onMounted, onUpdated, onBeforeUnmount, defineComponent, h, mergeProps, nextTick, ref, watchEffect } from 'vue';
import type { PropType } from 'vue';
import { observeReadonlyChoice } from '@hawiyah/core/internal';
import { controlAttributes, fieldDecorationProps, fieldStateProps, renderField, useFieldControl } from './field.js';
import { useFormReset, useValue } from './shared.js';

/** Lets a bound radio show its value again. A choice takes the mark from another radio of the group, which gets no event. */
const boundRadios = new WeakMap<Element, () => void>();

export function choice<Value extends boolean | string>(kind: 'checkbox' | 'radio' | 'switch', normalize: (value: boolean | string) => Value) {
  return defineComponent({
    name: `Hw${kind[0]!.toUpperCase()}${kind.slice(1)}`, inheritAttrs: false,
    props: { ...fieldDecorationProps, modelValue: { type: [Boolean, String] as PropType<boolean | string>, default: undefined }, defaultValue: { type: [Boolean, String] as PropType<boolean | string>, default: false }, value: { type: String, default: 'on' }, readonly: fieldStateProps.readonly, indeterminate: Boolean },
    emits: { 'update:modelValue': (_value: Value) => true },
    setup(props, { attrs, slots, emit, expose }) {
      const element = ref<HTMLInputElement>();
      const field = useFieldControl(props, attrs, { element });
      const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', normalize(value)));
      const show = () => { if (element.value) element.value.checked = kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value); };
      // An application that does not accept the choice changes no prop, so no render takes the mark back.
      const choose = (event: Event) => {
        if (field.value.readOnly) return;
        const input = event.target as HTMLInputElement;
        model.set(kind === 'radio' ? props.value : input.checked);
        void nextTick(() => {
          show();
          if (kind === 'radio') for (const peer of (input.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type="radio"]')) if (peer.name === input.name && peer.form === input.form) boundRadios.get(peer)?.();
        });
      };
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
      }, show);
      let readonlyGuard: ReturnType<typeof observeReadonlyChoice> | undefined;
      onMounted(() => { if (element.value) readonlyGuard = observeReadonlyChoice(element.value); syncDefault(); });
      onMounted(() => { if (element.value && kind === 'radio') boundRadios.set(element.value, () => { if (props.modelValue !== undefined) show(); }); });
      onUpdated(() => { readonlyGuard?.refresh(); syncDefault(); });
      onBeforeUnmount(() => readonlyGuard?.destroy());
      watchEffect(() => { if (element.value) element.value.indeterminate = kind === 'checkbox' && props.indeterminate; });
      expose({ element, focus: () => element.value?.focus() });
      return () => renderField(field.value, slots, h('input', mergeProps(attrs, controlAttributes(field.value), { ref: element, class: `hw-${kind}`, type: kind === 'radio' ? 'radio' : 'checkbox', role: kind === 'switch' ? 'switch' : attrs.role,
        'aria-disabled': field.value.readOnly || attrs['aria-disabled'], value: props.value, checked: kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value),
        onChange: choose })), { choice: () => slots.default?.() });
    },
  });
}
