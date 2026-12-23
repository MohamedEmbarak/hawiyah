import { h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';
import type { PropType, SetupContext, VNode } from 'vue';
import type { Option, Orientation } from '@hawiyah/core';
import { getGroupControl, hasText, observeReadonlyChoice, setCheckboxGroupValidity } from '@hawiyah/core/internal';
import { controlHandle, decorationProps, needText, optionalText, requiredMarker, useField, useFormReset } from './shared.js';

/** Props shared by RadioGroup and CheckboxGroup. Native attributes go to the fieldset. */
export const choiceGroupProps = {
  ...decorationProps,
  /** `description` is shown under the label of an option and describes its input. */
  options: { type: Array as PropType<readonly Option[]>, required: true },
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden: Boolean,
  orientation: { type: String as PropType<Orientation>, default: 'vertical' },
  name: String,
  form: String,
  disabled: Boolean,
  readonly: Boolean,
} as const;
interface ChoiceGroupProps {
  label?: string; hint?: string; error?: string; required?: boolean; options: readonly Option[]; labelHidden: boolean;
  orientation: Orientation; name?: string; form?: string; disabled: boolean; readonly: boolean;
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
export function useChoiceGroup(props: ChoiceGroupProps, { attrs, expose }: Pick<SetupContext, 'attrs' | 'expose'>, { component, type, selected, choose, restore, message }: ChoiceGroupState): () => VNode {
  // Without the label: useField would name the control by a label element, and here the legend does that.
  const field = useField({ get hint() { return props.hint; }, get error() { return props.error; }, get required() { return props.required; } }, attrs, true);
  const group = ref<HTMLFieldSetElement>();
  expose(controlHandle(group, getGroupControl));
  const inputs = () => [...group.value?.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`) ?? []];
  // Read while rendering, so that another text of the provider renders the group and reaches the inputs.
  let validityText: string | undefined;
  // A submission failed on an input of the group; cleared once every input is valid again, or by a reset. Kept here and not
  // by useFailedSubmission: a choice that a controlled value does not follow is taken back after the event.
  const { failed } = field;
  let guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  const release = () => { guards.forEach(guard => guard.destroy()); guards = []; };
  const validate = () => {
    if (validityText !== undefined) setCheckboxGroupValidity(inputs(), validityText);
    // A disabled group is not validated, and the `required` of its radios stays.
    if (failed.value && inputs().every(input => input.matches(':disabled') || input.validity.valid)) failed.value = false;
  };
  const refresh = () => { release(); if (props.readonly) guards = inputs().map(observeReadonlyChoice); validate(); };
  // The inputs show the state: after a reset, and after a choice that a controlled value did not follow.
  const show = () => { for (const input of inputs()) input.checked = selected().includes(input.value); validate(); };
  onMounted(refresh); onUpdated(refresh); onBeforeUnmount(release);
  // A reset is not a reader action: read-only and disabled groups reset too.
  useFormReset(group, () => { failed.value = false; restore(); }, show);
  return () => {
    const { id, required, ...control } = field.controlAttrs.value;
    validityText = message?.(required);
    // The label of a surrounding Field names the group only while it has no legend of its own.
    const labelledBy = hasText(props.label) ? attrs['aria-labelledby'] : control['aria-labelledby'];
    const name = type === 'radio' ? props.name || id : props.name || undefined;
    const legend = hasText(attrs['aria-label']) || hasText(labelledBy) ? optionalText(props.label) : needText(component, 'label', props.label);
    return h('fieldset', mergeProps(attrs, {
      ref: group, class: `hw-field hw-${type}-group`, id, disabled: props.disabled, 'data-orientation': props.orientation,
      'aria-labelledby': labelledBy, 'aria-describedby': control['aria-describedby'], 'aria-invalid': control['aria-invalid'],
    }), [
      legend ? h('legend', { class: props.labelHidden ? 'hw-label hw-sr-only' : 'hw-label' }, [legend, required ? requiredMarker() : null]) : null,
      h('div', { class: 'hw-choice-list' }, props.options.map((option, index) => {
        const inputId = `${id}-${index}`;
        const described = hasText(option.description);
        return h('label', { class: 'hw-choice', for: inputId, key: option.value }, [
          h('input', {
            class: `hw-${type}`, type, id: inputId, name, form: props.form, value: option.value,
            checked: selected().includes(option.value), required: type === 'radio' && required ? true : undefined, disabled: props.disabled || option.disabled,
            readonly: props.readonly || undefined, 'aria-disabled': props.readonly || undefined,
            'aria-labelledby': described ? `${inputId}-label` : undefined, 'aria-describedby': described ? `${inputId}-description` : undefined,
            onInvalid: () => { failed.value = true; },
            onChange: (event: Event) => {
              if (props.readonly) return;
              choose(option.value, (event.currentTarget as HTMLInputElement).checked);
              void nextTick(show);
            },
          }),
          ...described ? [h('span', { id: `${inputId}-label` }, option.label), h('span', { class: 'hw-choice-description', id: `${inputId}-description` }, option.description)] : [option.label],
        ]);
      })),
      props.hint ? h('p', { class: 'hw-hint', id: `${field.decorationId.value}-hint` }, props.hint) : null,
      props.error ? h('p', { class: 'hw-error', id: `${field.decorationId.value}-error` }, props.error) : null,
    ]);
  };
}
