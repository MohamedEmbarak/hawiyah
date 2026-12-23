import { defineComponent, h, mergeProps, ref } from 'vue';
import { controlAttributes, fieldAppearanceProps, fieldDecorationProps, renderField, useFieldControl } from './field.js';
import { inputIconProps, useInputBox } from './input-box.js';
import { controlHandle, showHeldText, useFormReset, useValue } from './shared.js';

/** One line of text. Attributes reach the input. */
export const TextField = defineComponent({
  name: 'HwTextField', inheritAttrs: false,
  props: { ...fieldDecorationProps, modelValue: String, defaultValue: { type: String, default: '' }, placeholder: String, ...fieldAppearanceProps, ...inputIconProps },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
    const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', value));
    useFormReset(element, () => model.set(props.defaultValue), () => { if (element.value) element.value.value = model.value.value; });
    const heldText = showHeldText(element, () => model.value.value);
    const box = useInputBox(props);
    expose(controlHandle(element));
    return () => renderField(field.value, slots, box(h('input', mergeProps(attrs, controlAttributes(field.value), {
      ref: element, class: 'hw-input', 'data-size': field.value.size, 'data-variant': field.value.variant, placeholder: props.placeholder,
      // An empty text is no attribute, as in the other adapters.
      value: model.value.value || undefined,
      onInput: (event: Event) => model.set((event.target as HTMLInputElement).value),
    }, heldText))), { bare: true });
  },
});
