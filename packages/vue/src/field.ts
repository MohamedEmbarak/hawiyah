import { computed, defineComponent, getCurrentInstance, h, inject, mergeProps, provide, ref, toValue, useId } from 'vue';
import type { ComputedRef, InjectionKey, MaybeRefOrGetter, PropType, Ref, Slots, VNode, VNodeArrayChildren, VNodeChild } from 'vue';
import { isDecorated, resolveField } from '@hawiyah/core/internal';
import type { FieldDecoration, FieldFacts, FieldFrame as Frame, FieldSize, FieldState, FieldVariant } from '@hawiyah/core/internal';
import { needText, useFailedSubmission, useSettings } from './shared.js';

/** What stands around a control. A component spreads them into its props, hands them to its frame and draws none of them
 * itself: a prop that is added here and to the frame below is on every control of the library. */
export const fieldDecorationProps = { label: String, hint: String, error: String, required: { type: Boolean, default: undefined } } as const;
/** Undefined while the application writes neither, because Vue reads an absent Boolean as false: then the Field around the control decides. */
export const fieldStateProps = { disabled: { type: Boolean, default: undefined }, readonly: { type: Boolean, default: undefined } } as const;
/** Density and look of a text control, rendered as data-size and data-variant. The native `size` is not offered. The frame applies the default. */
export const fieldAppearanceProps = { size: String as PropType<FieldSize>, variant: String as PropType<FieldVariant> } as const;

export const fieldKey: InjectionKey<ComputedRef<FieldState> | undefined> = Symbol('hawiyah-field');
/** What the control receives: id, describedBy, invalid, labelId, required, disabled, readOnly, size and variant, and what the render functions draw. */
export type FieldFrame = Frame<VNodeChild> & {
  /** Whether the wrapper of the control stands: it stays from its first render on. `inField`: a Field surrounds the control. */
  wrapper: { stands: boolean; readonly inField: boolean };
};
interface ControlProps extends FieldDecoration { disabled?: boolean; readonly?: boolean; size?: string; variant?: string }
interface ControlFacts {
  /** As in core. A function where a prop decides it. */
  group?: MaybeRefOrGetter<FieldFacts['group']>;
  /** The native control, or the fieldset of several: a failed submission on it makes the control invalid. A group that marks its own parts, such as DateFields, gives none. */
  element?: Ref<Element | undefined>;
  /** The name of a component that must have an accessible name: a missing one is reported under it. */
  component?: string;
  /** The part of the component that describes the control, while it stands: its id is `{id}-{part}`. */
  part?: () => string | false | undefined;
}
/** An attribute without a value is true, and one that is not written is undefined. */
const flag = (value: unknown) => value === undefined || value === null ? undefined : value === '' || Boolean(value);
/** The frame of a control: what stands around it and its own state go in, and what it needs comes back. Called in setup. */
export function useFieldControl(props: ControlProps, attrs: Record<string, unknown>, { element, component, group, part }: ControlFacts = {}): ComputedRef<FieldFrame> {
  const generated = `hw-${useId()}`, parent = inject(fieldKey, undefined), settings = useSettings(), failed = ref(false), wrapper = { stands: false, inField: parent !== undefined };
  // The Field around the control belongs to the control alone, not to what the application puts inside it.
  if (parent) provide(fieldKey, undefined);
  if (element) useFailedSubmission(element, failed);
  return computed(() => {
    const { id, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby, 'aria-invalid': ariaInvalid } = attrs as Record<string, string | undefined>;
    const field = resolveField<VNodeChild>(props, {
      id: id === undefined ? undefined : String(id), 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby, 'aria-invalid': ariaInvalid,
      disabled: props.disabled ?? flag(attrs.disabled), readOnly: props.readonly ?? flag(attrs.readonly), size: props.size as FieldSize | undefined, variant: props.variant as FieldVariant | undefined,
    }, { field: parent?.value, generated, failed: failed.value, group: toValue(group), part: part?.() || undefined });
    if (component && !field.named) needText(component, 'label', props.label, undefined, settings);
    return { ...field, wrapper };
  });
}
/** The attributes that the frame gives to the native control, written after those of the application. */
export const controlAttributes = ({ id, required, disabled, readOnly, labelledBy, describedBy, invalid }: FieldFrame) => ({ id, required, disabled, readonly: readOnly, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, 'aria-invalid': invalid });

/** The one required marker, last child of label.hw-label or legend.hw-label. */
const requiredMarker = () => h('span', { class: 'hw-required-marker', 'aria-hidden': 'true' }, ' *');
const legendOrLabel = (tag: 'label' | 'legend', { required, parts }: Pick<FieldFrame, 'required' | 'parts'>, attributes: Record<string, unknown>) =>
  parts.label !== undefined && h(tag, mergeProps({ class: 'hw-label' }, attributes), [parts.label, required && requiredMarker()]);
const messages = ({ hint, hintId, error, errorId, errorRole }: FieldFrame['parts']): VNodeArrayChildren => [
  hint !== undefined && h('p', { class: 'hw-hint', id: hintId }, [hint]),
  error !== undefined && h('p', { class: 'hw-error', id: errorId, role: errorRole }, Array.isArray(error) ? error : [error]),
];
/** A place that is empty keeps its comment node, so that a message that appears later never replaces the control. */
const fieldBox = (field: Pick<FieldFrame, 'id' | 'required' | 'parts'>, control: VNodeChild, root: Record<string, unknown>) =>
  h('div', root, [legendOrLabel('label', field, { id: field.parts.labelId, for: field.id }), control, ...messages(field.parts)]);

interface FieldLayout {
  /** Attributes of the wrapper. */
  root?: Record<string, unknown>;
  /** Without label, hint and error the control stands without its wrapper, as an InputGroup needs it. */
  bare?: boolean;
  /** The label holds the control, as that of a checkbox does. Its text is `label`, else the default slot. */
  choice?: boolean;
}
/** The frame around one control. The wrapper stays once it is there: one that came or went with a message would replace the
 * control and take its focus. */
export function renderField(field: FieldFrame, slots: Slots, control: VNodeChild, { root = {}, bare = false, choice = false }: FieldLayout = {}): VNodeChild {
  const { wrapper, parts } = field;
  wrapper.stands ||= !bare || isDecorated(getCurrentInstance()?.vnode.props ?? {}, wrapper.inField);
  if (!wrapper.stands) return control;
  const attributes = mergeProps({ class: 'hw-field' }, root);
  if (!choice) return fieldBox(field, control, attributes);
  return h('div', attributes, [h('label', { class: 'hw-choice', for: field.id }, [control, parts.label ?? slots.default?.()]), ...messages(parts)]);
}
interface GroupLayout {
  /** Attributes of the fieldset, with its id where the group has one: `givenId` is undefined while it would be generated. */
  root?: Record<string, unknown>;
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden?: boolean;
  /** Follows the messages. */
  end?: VNodeArrayChildren;
}
/** The frame around a group of controls, which is their fieldset. */
export function renderGroup(field: FieldFrame, _slots: Slots, content: VNodeArrayChildren, { root = {}, labelHidden = false, end = [] }: GroupLayout = {}): VNode {
  return h('fieldset', mergeProps(root, { role: root.role ?? field.role, disabled: field.disabled, 'aria-required': field.role && field.required || root['aria-required'], 'aria-labelledby': field.labelledBy, 'aria-describedby': field.describedBy, 'aria-invalid': field.invalid }), [
    legendOrLabel('legend', field, { id: field.parts.labelId, class: labelHidden && 'hw-sr-only' }), ...content, ...messages(field.parts), ...end,
  ]);
}

export const Field = defineComponent({
  name: 'HwField', inheritAttrs: false, props: { ...fieldDecorationProps, controlId: String },
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`;
    const field = computed(() => resolveField<VNodeChild>(props, { id: props.controlId }, { generated }));
    provide(fieldKey, computed(() => { const { id, labelId, describedBy, invalid, required } = field.value; return { id, labelId, describedBy, required, invalid: invalid === true }; }));
    return () => { const { id, labelId, describedBy, invalid, required } = field.value; return fieldBox(field.value, slots.default?.({ id, labelId, describedby: describedBy, invalid: invalid === true, required }), mergeProps(attrs, { class: 'hw-field' })); };
  },
});
