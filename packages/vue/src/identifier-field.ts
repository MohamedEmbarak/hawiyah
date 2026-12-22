import { computed, defineComponent, h, mergeProps, nextTick, onUpdated, ref, watch, watchEffect } from 'vue';
import type { PropType } from 'vue';
import { formatIdentifier, getIdentifierViolation, normalizeIdentifier } from '@hawiyah/core';
import { getIdentifierInputMode, resolveIdentifierFormat, rewriteInputText, setOwnValidity } from '@hawiyah/core/internal';
import type { IdentifierFormat } from '@hawiyah/core';
import { decorationProps, joinIds, needText, optionalText, requiredMarker, useField, useFieldFocus, useFormReset, useValue } from './shared.js';

/** An identity, registration or account number of a known format. Attributes reach the input. */
export const IdentifierField = defineComponent({
  name: 'HwIdentifierField', inheritAttrs: false,
  props: {
    ...decorationProps,
    /** The canonical identifier: Latin digits, upper-case letters, no separators. It can be incomplete or invalid. */
    modelValue: String,
    defaultValue: { type: String, default: '' },
    /** The name of a packaged format ('iban', 'national-id', 'residency' or 'commercial-registration'), or a rule with length, prefix, characters, groups and check.
     * It checks how the value is written, never that it was issued. */
    format: { type: [String, Object] as PropType<IdentifierFormat>, required: true },
    /** Shown once focus left the field with a value that does not have the format, or after a failed submission. */
    invalidMessage: { type: String, required: true },
    name: String,
    form: String,
    disabled: Boolean,
    readonly: Boolean,
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs, true);
    const element = ref<HTMLInputElement>();
    const normalize = (typed: string) => normalizeIdentifier(typed, props.format);
    const model = useValue(() => props.modelValue, normalize(props.defaultValue), value => emit('update:modelValue', value));
    const current = computed(() => normalize(model.value.value));
    const violation = computed(() => getIdentifierViolation(current.value, props.format));
    // What is shown follows from texts alone, so a format object written inline in the template changes nothing.
    const draft = ref<string>();
    const editing = ref(false);
    const shown = computed(() => draft.value !== undefined && normalize(draft.value) === current.value ? draft.value : editing.value ? current.value : formatIdentifier(current.value, props.format));
    const committed = ref(false);
    // Kept here and not by useFailedSubmission: Vue applies the rule after the event, and only then is the validity right.
    const { failed } = field;
    const reported = computed(() => violation.value !== '' && (committed.value || failed.value));
    const show = () => { if (element.value && element.value.value !== shown.value) element.value.value = shown.value; };
    let composing = false;
    let typed: string | undefined;
    const type = (target: HTMLInputElement) => {
      // A composed text is rewritten when its composition ends, so that the input method keeps its place.
      if (composing) draft.value = target.value; else { rewriteInputText(target, normalize); draft.value = undefined; }
      // A browser fills the field without focus: then the value is shown in groups at once.
      editing.value = (target.getRootNode() as Document | ShadowRoot).activeElement === target;
      const next = typed = normalize(target.value);
      if (next !== current.value) model.set(next);
      if (!getIdentifierViolation(next, props.format)) committed.value = false;
      // Vue renders nothing when the application keeps its value.
      void nextTick(show);
    };
    useFieldFocus(element, {
      enter: () => { if (props.readonly) return; if (!composing) rewriteInputText(element.value!, normalize); editing.value = true; },
      leave: () => { editing.value = false; if (!props.readonly) committed.value = violation.value !== ''; },
    });
    useFormReset(element, () => {
      const initial = normalize(props.defaultValue); if (initial !== current.value) model.set(initial);
      draft.value = undefined; committed.value = false; failed.value = false;
    }, show);
    watchEffect(() => {
      const message = needText('IdentifierField', 'invalidMessage', props.invalidMessage);
      setOwnValidity(element.value, violation.value ? message ?? ' ' : '');
    }, { flush: 'post' });
    // After every render, because the browser's own `required` follows the value and the attribute, not the violation.
    onUpdated(() => { if (failed.value && element.value?.validity.valid) failed.value = false; });
    // The reader did not commit a value that the application gives.
    watch(current, value => { if (value !== typed) { typed = value; committed.value = false; } });
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const { 'aria-describedby': describedBy, 'aria-invalid': invalid, ...control } = field.controlAttrs.value;
      const named = optionalText(attrs['aria-label']) || optionalText(attrs['aria-labelledby']) || (!props.label && control['aria-labelledby']);
      const label = named ? optionalText(props.label) : needText('IdentifierField', 'label', props.label);
      const message = needText('IdentifierField', 'invalidMessage', props.invalidMessage), error = props.error || (reported.value ? message : undefined);
      const mode = getIdentifierInputMode(props.format), grouped = Boolean(resolveIdentifierFormat(props.format).groups?.length), decoration = field.decorationId.value;
      return h('div', { class: 'hw-field' }, [
        label && h('label', { class: 'hw-label', id: `${decoration}-label`, for: control.id }, [label, control.required && requiredMarker()]),
        h('input', mergeProps(attrs, control, {
          ref: element, class: 'hw-input hw-identifier-field', type: 'text', dir: 'ltr', inputmode: mode, spellcheck: 'false', autocapitalize: mode === 'text' ? 'characters' : 'off',
          name: grouped ? undefined : props.name, form: props.form, disabled: props.disabled, readonly: props.readonly, value: shown.value,
          'aria-describedby': joinIds(describedBy, error && `${decoration}-error`), 'aria-invalid': reported.value ? true : invalid,
          onInput: (event: Event) => type(event.target as HTMLInputElement),
          onInvalid: () => { failed.value = true; },
          onCompositionstart: () => { composing = true; },
          onCompositionend: (event: Event) => { composing = false; type(event.target as HTMLInputElement); },
        })),
        grouped && props.name && h('input', { type: 'hidden', name: props.name, form: props.form, disabled: props.disabled, value: current.value }),
        props.hint && h('p', { class: 'hw-hint', id: `${decoration}-hint` }, props.hint),
        error && h('p', { class: 'hw-error', id: `${decoration}-error`, role: props.error ? undefined : 'alert' }, error),
      ]);
    };
  },
});
