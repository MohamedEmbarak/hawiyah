import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch, watchEffect } from 'vue';
import type { PropType } from 'vue';
import { observeFieldValue, parseDateFields } from '@hawiyah/core';
import type { CalendarSystem, DateFieldPart, DateFieldParts, DateFieldsViolation } from '@hawiyah/core';
import { bindGroupLabel, DATE_FIELD_PARTS, getDateFieldAutocomplete, getDateFieldsState, normalizeDateFieldText, rewriteInputText, setOwnValidity, splitDateMessage } from '@hawiyah/core/internal';
import type { DateFieldsDraft } from '@hawiyah/core/internal';
import { controlHandle, decorationProps, joinIds, needText, optionalText, requiredMarker, sharedText, useField, useFieldFocus, useFormReset, useSettings, useValue } from './shared.js';
import { appearanceProps, useFailedSubmission } from './shared.js';

/** A known date, such as a birth date, typed as day, month and year. Attributes reach the fieldset. */
export const DateFields = defineComponent({
  name: 'HwDateFields', inheritAttrs: false,
  props: {
    ...decorationProps,
    ...appearanceProps,
    /** The Gregorian ISO date in either calendar, '' while the inputs are empty or hold no valid date. */
    modelValue: String,
    defaultValue: { type: String, default: '' },
    /** Hides the legend visually; it stays the accessible name of the group. */
    labelHidden: Boolean,
    /** Visible labels of the three inputs. */
    dayLabel: String,
    monthLabel: String,
    yearLabel: String,
    /** Without it the calendar of the provider, else the Gregorian. */
    calendar: String as PropType<CalendarSystem>,
    /** Inclusive bounds, Gregorian ISO dates. A date outside them is reported with `invalidMessage`. */
    min: String,
    max: String,
    /** Submits the ISO date in a hidden input; the three inputs have no name. */
    name: String,
    form: String,
    disabled: Boolean,
    readonly: Boolean,
    /** "bday" becomes the token of each input, in the Gregorian calendar only. */
    autocomplete: String,
    /** Required with `required`. */
    requiredMessage: String,
    incompleteMessage: { type: String, required: true },
    invalidMessage: { type: String, required: true },
    /** For a date outside the Umm al-Qura table. Required with that calendar. */
    unsupportedMessage: String,
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit, expose }) {
    const settings = useSettings();
    const calendar = computed(() => sharedText('DateFields', 'calendar', props.calendar, settings) ?? 'gregory');
    const field = useField(props, attrs, true);
    const id = field.id;
    const element = ref<HTMLFieldSetElement>();
    const input = (part: DateFieldPart) => element.value?.querySelector<HTMLInputElement>(`[data-part="${part}"] input`) ?? undefined;
    const model = useValue(() => props.modelValue, props.defaultValue, value => emit('update:modelValue', value));
    const draft = shallowRef<DateFieldsDraft>();
    const needed = computed(() => Boolean(field.controlAttrs.value.required));
    const options = computed(() => ({ calendar: calendar.value, min: props.min, max: props.max, required: needed.value, readOnly: props.readonly }));
    const state = computed(() => getDateFieldsState(model.value.value, draft.value, options.value));
    // Shown once focus left the group with it, or after a failed submission; an unshown value is reported at once.
    const committed = ref<DateFieldsViolation>('');
    // Not the state of `field`: a failed submission marks the input to correct, not the group.
    const failed = ref(false);
    useFailedSubmission(element, failed);
    const reported = computed(() => state.value.violation !== '' && (failed.value || state.value.unshown || committed.value === state.value.violation));
    const message = computed(() => {
      const { violation } = state.value;
      if (violation === 'empty') return needText('DateFields', 'requiredMessage', props.requiredMessage, 'required is set', settings);
      if (violation === 'incomplete') return needText('DateFields', 'incompleteMessage', props.incompleteMessage);
      if (violation === 'invalid') return needText('DateFields', 'invalidMessage', props.invalidMessage);
      return violation === 'unsupported' ? needText('DateFields', 'unsupportedMessage', props.unsupportedMessage, "calendar is 'islamic-umalqura'", settings) : undefined;
    });
    // The bound value follows with the next render, but a script can fill the next input before it: until then this is the state.
    let written: DateFieldsDraft | undefined;
    const write = (parts: DateFieldParts, value: string) => {
      const before = written ? written.value : model.value.value;
      draft.value = written = { parts, value, calendar: calendar.value }; void nextTick(() => { written = undefined; });
      model.sync(value); if (value !== before) emit('update:modelValue', value);
    };
    let composing = false;
    const type = (part: DateFieldPart, target: HTMLInputElement) => {
      // A composed text is rewritten when its composition ends, so that the input method keeps its place.
      const typed = composing ? target.value : rewriteInputText(target, normalizeDateFieldText), shown = written ? written.parts : state.value.parts;
      if (typed === shown[part]) return;
      const parts = { ...shown, [part]: typed };
      const next = parseDateFields(parts, options.value);
      write(parts, next.value);
      if (next.violation !== committed.value) committed.value = '';
    };
    // Another value of the application ends the draft, so that its texts do not return with a later value. The reader did not commit that value.
    watch(() => model.value.value, value => { if (draft.value?.value !== value) { draft.value = undefined; committed.value = ''; } });
    // Texts that were no date before can be one under new rules, and the other way round.
    watch(() => [calendar.value, props.min, props.max], () => {
      if (draft.value && state.value.parts === draft.value.parts && state.value.value !== model.value.value) write(draft.value.parts, state.value.value);
    });
    watchEffect(() => {
      const inputs = DATE_FIELD_PARTS.map(part => input(part));
      inputs.forEach((target, index) => setOwnValidity(target, state.value.part === DATE_FIELD_PARTS[index] ? message.value ?? ' ' : ''));
    }, { flush: 'post' });
    useFieldFocus(element, { leave: () => { if (!props.readonly) committed.value = state.value.violation === 'empty' ? '' : state.value.violation; } });
    useFormReset(element, () => { draft.value = undefined; committed.value = ''; model.set(props.defaultValue); }, () => {
      for (const part of DATE_FIELD_PARTS) { const target = input(part); if (target) target.value = state.value.parts[part]; }
    });
    const handle = controlHandle(element, () => input('day'));
    let presence: ReturnType<typeof observeFieldValue>[] = [];
    let label: ReturnType<typeof bindGroupLabel> | undefined;
    onMounted(() => {
      presence = DATE_FIELD_PARTS.flatMap(part => { const target = input(part); return target ? [observeFieldValue(target)] : []; });
      if (element.value) label = bindGroupLabel(element.value, handle.focus);
    });
    onUpdated(() => presence.forEach(observer => observer.refresh()));
    onBeforeUnmount(() => { presence.forEach(observer => observer.destroy()); label?.destroy(); });
    expose(handle);
    return () => {
      const { 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, 'aria-invalid': invalid } = field.controlAttrs.value;
      const named = optionalText(attrs['aria-label']) || optionalText(attrs['aria-labelledby']) || (!props.label && labelledBy);
      const legend = named ? optionalText(props.label) : needText('DateFields', 'label', props.label);
      const labels = { day: needText('DateFields', 'dayLabel', props.dayLabel), month: needText('DateFields', 'monthLabel', props.monthLabel), year: needText('DateFields', 'yearLabel', props.yearLabel) };
      const shown = reported.value && !props.error ? message.value : undefined;
      const errorId = `${field.decorationId.value}-error`;
      return h('fieldset', mergeProps(attrs, {
        ref: element, id: id.value, class: 'hw-field hw-date-fields', disabled: props.disabled,
        'data-size': props.size, 'data-variant': props.variant,
        'aria-labelledby': attrs['aria-labelledby'] ?? (props.label ? undefined : labelledBy),
        'aria-describedby': joinIds(describedBy, shown && errorId), 'aria-invalid': invalid,
      }), [
        legend && h('legend', { class: props.labelHidden ? 'hw-label hw-sr-only' : 'hw-label' }, [legend, needed.value && requiredMarker()]),
        h('div', { class: 'hw-date-fields-inputs' }, DATE_FIELD_PARTS.map(part => h('label', { key: part, class: 'hw-date-fields-part', 'data-part': part }, [
          labels[part] && h('span', { class: 'hw-label' }, labels[part]),
          h('input', {
            // No maxlength: the browser would cut a pasted ' 15' before the space is removed.
            id: `${id.value}-${part}`, class: 'hw-input', type: 'text', inputmode: 'numeric',
            form: props.form, readonly: props.readonly, autocomplete: getDateFieldAutocomplete(props.autocomplete, part, calendar.value),
            'data-size': props.size, 'data-variant': props.variant,
            'aria-required': needed.value || undefined, 'aria-invalid': (reported.value ? state.value.part === part : failed.value) || undefined,
            value: state.value.parts[part],
            onInput: (event: Event) => type(part, event.target as HTMLInputElement),
            onCompositionstart: () => { composing = true; },
            onCompositionend: (event: Event) => { composing = false; type(part, event.target as HTMLInputElement); },
          }),
        ]))),
        props.name && h('input', { type: 'hidden', name: props.name, form: props.form, value: state.value.value }),
        props.hint && h('p', { class: 'hw-hint', id: `${field.decorationId.value}-hint` }, props.hint),
        (props.error || shown) && h('p', { class: 'hw-error', id: errorId, role: props.error ? undefined : 'alert' },
          props.error || splitDateMessage(shown!).map(part => part.date ? h('bdi', { dir: 'ltr' }, part.text) : part.text)),
      ]);
    };
  },
});
