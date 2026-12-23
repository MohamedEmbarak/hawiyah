import { onMounted, onUpdated, onBeforeUnmount, defineComponent, h, mergeProps, nextTick, ref, watchEffect } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { observeReadonlyChoice } from '@hawiyah/core/internal';
import { controlHandle, decorationProps, useFailedSubmission, useField, useFormReset, useValue } from './shared.js';
import type { PlainSlot } from './shared.js';

const checkboxProps = { indeterminate: Boolean } as const;

/** What a radio does with the choice of another one of its group. The browser takes its mark, without an event. */
const radios = new WeakMap<Element, (chosen: string) => void>();

export function choice<Value extends boolean | string>(kind: 'checkbox' | 'radio' | 'switch', normalize: (value: boolean | string) => Value) {
  return defineComponent({
    name: `Hw${kind[0]!.toUpperCase()}${kind.slice(1)}`, inheritAttrs: false,
    props: { ...decorationProps, modelValue: { type: [Boolean, String] as PropType<boolean | string>, default: undefined }, defaultValue: { type: [Boolean, String] as PropType<boolean | string>, default: false }, value: { type: String, default: 'on' }, readonly: Boolean, ...(kind === 'checkbox' ? checkboxProps : {}) as typeof checkboxProps },
    emits: { 'update:modelValue': (_value: Value) => true },
    slots: Object as SlotsType<{ default?: PlainSlot }>,
    setup(props, { attrs, slots, emit, expose }) {
      const field = useField(props, attrs);
      const element = ref<HTMLInputElement>();
      useFailedSubmission(element, field.failed);
      const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', normalize(value)));
      const show = () => { if (element.value) element.value.checked = kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value); };
      // An application that does not accept the choice changes no prop, so no render takes the mark back.
      const choose = (event: Event) => {
        if (props.readonly) return;
        const input = event.target as HTMLInputElement;
        model.set(kind === 'radio' ? props.value : input.checked);
        void nextTick(show);
        if (kind === 'radio' && input.name) for (const peer of (input.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type="radio"]')) if (peer !== input && peer.name === input.name && peer.form === input.form) radios.get(peer)?.(props.value);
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
      // Without a bound value it holds the choice too, so that it reports when it is chosen again; with one it shows that value again.
      onMounted(() => { if (element.value && kind === 'radio') radios.set(element.value, chosen => { if (props.modelValue === undefined) model.sync(chosen); else void nextTick(show); }); });
      onUpdated(() => { readonlyGuard?.refresh(); syncDefault(); });
      onBeforeUnmount(() => readonlyGuard?.destroy());
      watchEffect(() => { if (element.value) element.value.indeterminate = kind === 'checkbox' && props.indeterminate; });
      expose(controlHandle(element));
      return () => h('div', { class: 'hw-field' }, [
        h('label', { class: 'hw-choice', for: field.id.value, id: props.label ? `${field.id.value}-label` : undefined }, [
          h('input', mergeProps(attrs, field.controlAttrs.value, { ref: element, class: `hw-${kind}`, type: kind === 'radio' ? 'radio' : 'checkbox', role: kind === 'switch' ? 'switch' : attrs.role,
            readOnly: props.readonly, 'aria-disabled': props.readonly || attrs['aria-disabled'], value: props.value, checked: kind === 'radio' ? model.value.value === props.value : Boolean(model.value.value),
            onChange: choose })),
          props.label ?? slots.default?.(),
        ]),
        props.hint && h('p', { class: 'hw-hint', id: `${field.id.value}-hint` }, props.hint),
        props.error && h('p', { class: 'hw-error', id: `${field.id.value}-error` }, props.error),
      ]);
    },
  });
}
