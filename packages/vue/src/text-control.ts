import { onMounted, defineComponent, h, mergeProps, nextTick, ref } from 'vue';
import type { PropType, Ref, SlotsType } from 'vue';
import type { Option } from '@hawiyah/core';
import { controlAttributes, fieldAppearanceProps, fieldDecorationProps, renderField, useFieldControl } from './field.js';
import { controlHandle, showHeldText, useFormReset, useValue } from './shared.js';
import type { PlainSlot } from './shared.js';

const valueProps = { ...fieldDecorationProps, modelValue: String, defaultValue: String, placeholder: String } as const;
/** What only one member of a family has. native-attributes.ts takes it out of the types of the others. */
const selectProps = { options: { type: Array as PropType<readonly Option[]>, default: () => [] } } as const;
export function textControl(tag: 'input' | 'textarea' | 'select', className: string, name: string) {
  return defineComponent({
    name, inheritAttrs: false,
    props: { ...valueProps, ...fieldAppearanceProps, ...(tag === 'select' ? selectProps : {}) as typeof selectProps },
    emits: { 'update:modelValue': (_value: string) => true },
    // Only a select shows content, its options; the two text fields have none.
    slots: Object as SlotsType<{ default?: PlainSlot }>,
    setup(props, { attrs, slots, emit, expose }) {
      const element = ref<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>();
      const field = useFieldControl(props, attrs, { element });
      // Without a value or prompt, let a native select choose its first enabled option.
      const initial = props.defaultValue ?? (tag === 'select' ? undefined : '');
      const model = useValue<string | undefined>(() => props.modelValue, initial, value => {
        if (value !== undefined) emit('update:modelValue', value);
      });
      const syncSelect = () => nextTick(() => {
        if (element.value && model.value.value !== undefined) element.value.value = model.value.value;
      });
      // Hydration does not write the value of a select, and the server marks only the options of the prop as selected: a value held by a slotted option is applied here.
      if (tag === 'select') onMounted(() => { if (element.value && model.value.value !== undefined && element.value.value !== model.value.value) element.value.value = model.value.value; });
      // Reset target: defaultValue, else what a native control shows without a default: '' for a text
      // control and the first option that is not disabled for a select.
      useFormReset(element, () => {
        const select = tag === 'select' ? element.value as HTMLSelectElement | undefined : undefined;
        const first = select ? Array.from(select.options).find(option => !option.disabled)?.value : undefined;
        model.set(props.defaultValue ?? first ?? '');
      }, () => {
        if (tag === 'select') void syncSelect();
        else if (element.value) element.value.value = model.value.value ?? '';
      });
      expose(controlHandle(element));
      const heldText = tag === 'select' ? {} : showHeldText(element as Ref<HTMLInputElement | undefined>, () => model.value.value ?? '');
      return () => {
        const slotOptions = tag === 'select' ? slots.default?.() : undefined;
        const hasEmptyOption = props.options?.some(option => option.value === '') || slotOptions?.some(node => node.type === 'option' && node.props?.value === '');
        const prompt = props.placeholder && !hasEmptyOption && (attrs.multiple == null || attrs.multiple === false) ? h('option', {value: ''}, props.placeholder) : null;
        const options = tag === 'select' ? [prompt, ...props.options.map(option => h('option', {
          key: option.value, value: option.value, disabled: option.disabled,
          selected: model.value.value === undefined ? undefined : model.value.value === option.value,
        }, option.label)), slotOptions] : undefined;
        const control = h(tag, mergeProps(attrs, controlAttributes(field.value), {
          ref: element, class: className, 'data-size': field.value.size, 'data-variant': field.value.variant, placeholder: tag === 'select' ? undefined : props.placeholder,
          // An empty text is no attribute, as in the other adapters.
          ...(tag !== 'select' ? { value: model.value.value || undefined } : model.value.value === undefined ? {} : { value: model.value.value }),
          [tag === 'select' ? 'onChange' : 'onInput']: (event: Event) => {
            model.set((event.target as HTMLInputElement).value);
            if (tag === 'select') void syncSelect();
          },
        }, heldText), options);
        return renderField(field.value, slots, control, { bare: true });
      };
    },
  });
}
