import { h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';
import type { PropType, SetupContext, VNode } from 'vue';
import type { Option, Orientation } from '@hawiyah/core';
import { getGroupControl, hasText, observeReadonlyChoice, setCheckboxGroupValidity } from '@hawiyah/core/internal';
import { fieldDecorationProps, fieldStateProps, renderGroup, useFieldControl } from './field.js';
import { controlHandle, useFormReset } from './shared.js';

/** Props shared by RadioGroup and CheckboxGroup. Native attributes go to the fieldset. */
export const choiceGroupProps = {
  ...fieldDecorationProps,
  ...fieldStateProps,
  /** `description` is shown under the label of an option and describes its input. */
  options: { type: Array as PropType<readonly Option[]>, required: true },
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden: Boolean,
  orientation: { type: String as PropType<Orientation>, default: 'vertical' },
  name: String,
  form: String,
} as const;
interface ChoiceGroupProps {
  label?: string; hint?: string; error?: string; required?: boolean; options: readonly Option[]; labelHidden: boolean;
  orientation: Orientation; name?: string; form?: string; disabled?: boolean; readonly?: boolean;
}
interface ChoiceGroupState {
  component: string;
  type: 'radio' | 'checkbox';
  selected: () => readonly string[];
  choose: (value: string, checked: boolean) => void;
  restore: () => void;
  /** Custom validity of a required checkbox group without a choice. */
  message?: (required: boolean | undefined) => string;
}
/** The one fieldset of RadioGroup and CheckboxGroup, as a render function. Internal: not exported from index.ts. */
export function useChoiceGroup(props: ChoiceGroupProps, { attrs, slots, expose }: Pick<SetupContext, 'attrs' | 'slots' | 'expose'>, { component, type, selected, choose, restore, message }: ChoiceGroupState): () => VNode {
  const group = ref<HTMLFieldSetElement>();
  expose(controlHandle(group, getGroupControl));
  const inputs = () => [...group.value?.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`) ?? []];
  // Read while rendering, so that another text of the provider renders the group and reaches the inputs.
  let validityText: string | undefined;
  let guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  const release = () => { guards.forEach(guard => guard.destroy()); guards = []; };
  const validate = () => {
    if (validityText !== undefined) setCheckboxGroupValidity(inputs(), validityText);
  };
  const refresh = () => { release(); if (field.value.readOnly) guards = inputs().map(observeReadonlyChoice); validate(); };
  // The inputs show the state: after a reset, and after a choice that a controlled value did not follow.
  const show = () => { for (const input of inputs()) input.checked = selected().includes(input.value); validate(); };
  onMounted(refresh); onUpdated(refresh); onBeforeUnmount(release);
  // After `refresh`, so that its check after a render sees the validity that `refresh` has set.
  const field = useFieldControl(props, attrs, { element: group, component, group: true });
  // A reset is not a reader action: read-only and disabled groups reset too.
  useFormReset(group, restore, show);
  return () => {
    const { id, required, disabled, readOnly } = field.value;
    validityText = message?.(required);
    const name = type === 'radio' ? props.name || id : props.name || undefined;
    return renderGroup(field.value, slots, [
      h('div', { class: 'hw-choice-list' }, props.options.map((option, index) => {
        const inputId = `${id}-${index}`;
        const described = hasText(option.description);
        return h('label', { class: 'hw-choice', for: inputId, key: option.value }, [
          h('input', {
            class: `hw-${type}`, type, id: inputId, name, form: props.form, value: option.value,
            checked: selected().includes(option.value), required: type === 'radio' && required ? true : undefined, disabled: disabled || option.disabled,
            readonly: readOnly || undefined, 'aria-disabled': readOnly || undefined,
            'aria-labelledby': described ? `${inputId}-label` : undefined, 'aria-describedby': described ? `${inputId}-description` : undefined,
            onChange: (event: Event) => {
              if (field.value.readOnly) return;
              choose(option.value, (event.currentTarget as HTMLInputElement).checked);
              void nextTick(show);
            },
          }),
          ...described ? [h('span', { id: `${inputId}-label` }, option.label), h('span', { class: 'hw-choice-description', id: `${inputId}-description` }, option.description)] : [option.label],
        ]);
      })),
    ], { root: mergeProps(attrs, { ref: group, class: `hw-field hw-${type}-group`, id, 'data-orientation': props.orientation }), labelHidden: props.labelHidden });
  };
}
