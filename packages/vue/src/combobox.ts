import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import type { PropType } from 'vue';
import type { Option } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, isDisabled, setOwnValidity, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent, ComboboxState } from '@hawiyah/core/internal';
import { controlAttributes, fieldAppearanceProps, fieldDecorationProps, fieldStateProps, renderField, useFieldControl } from './field.js';
import { controlHandle, followElement, needText, textOf, useFormReset, useScriptFocus, useSettings, validity } from './shared.js';

export const Combobox = defineComponent({
  name: 'HwCombobox', inheritAttrs: false,
  props: { ...fieldDecorationProps, ...fieldAppearanceProps, ...fieldStateProps, options: { type: Array as PropType<readonly Option[]>, required: true }, modelValue: String, defaultValue: { type: String, default: '' },
    /** Controlled popup state when not undefined (v-model:open); `defaultOpen` is the uncontrolled start. */
    open: { type: Boolean, default: undefined }, defaultOpen: Boolean,
    emptyMessage: { type: String, required: true }, getResultsMessage: [String, Function] as PropType<string | ((count: number) => string)>, requiredMessage: String },
  emits: { 'update:modelValue': (_value: string) => true, 'update:open': (_open: boolean) => true, 'update:query': (_query: string) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const settings = useSettings();
    const resultsText = (count: number) => textOf('Combobox', 'getResultsMessage', props.getResultsMessage, [count]);
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
    const root = ref<HTMLElement>();
    const list = ref<HTMLUListElement>();
    const state = ref({ ...createComboboxState(props.options, props.modelValue ?? props.defaultValue), open: props.defaultOpen });
    const ancestorDisabled = ref(false);
    const blocked = () => field.value.disabled || field.value.readOnly || !!(element.value && isDisabled(element.value));
    followElement(element, input => {
      const refresh = () => { ancestorDisabled.value = isDisabled(input); };
      const Observer = input.ownerDocument.defaultView?.MutationObserver, disabledObserver = Observer ? new Observer(refresh) : undefined;
      for (let ancestor = input.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.localName === 'fieldset') disabledObserver?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
      }
      refresh();
      return () => disabledObserver?.disconnect();
    });
    watch(() => field.value.disabled || field.value.readOnly || ancestorDisabled.value, unavailable => {
      if (unavailable) state.value = { ...state.value, open: false, activeIndex: -1 };
    });
    const effective = computed(() => ({ ...state.value, value: props.modelValue ?? state.value.value,
      query: props.modelValue !== undefined && props.modelValue !== state.value.value ? createComboboxState(props.options, props.modelValue).query : state.value.query,
      open: !field.value.disabled && !ancestorDisabled.value && !field.value.readOnly && (props.open ?? state.value.open) }));
    const results = computed(() => getComboboxOptions(effective.value, props.options));
    // The active option stays in view while the keys move it, as in the other adapters.
    watch([() => effective.value.open, () => state.value.activeIndex], ([open, index]) => {
      if (open && index >= 0) element.value?.ownerDocument.getElementById(`${field.value.id}-option-${index}`)?.scrollIntoView?.({ block: 'nearest' });
    }, { flush: 'post' });
    let lastEmitted: string | undefined;
    // A second change before the next render builds on the first one, also when the state is bound.
    let pending: ComboboxState | undefined;
    const asked = () => pending ?? effective.value;
    function dispatch(event: ComboboxEvent) {
      if (blocked() && event.type !== 'close' && event.type !== 'reset') return;
      const previous = asked();
      const next = transitionCombobox(previous, event, props.options);
      state.value = pending = next; void nextTick(() => { pending = undefined; });
      if (next.value !== previous.value) { lastEmitted = next.value; emit('update:modelValue', next.value); }
      if (next.open !== previous.open) emit('update:open', next.open);
    }
    watch(() => props.modelValue, value => {
      if (value === undefined) return;
      if (value === lastEmitted) { lastEmitted = undefined; state.value = { ...state.value, value }; }
      else state.value = { ...createComboboxState(props.options, value), open: state.value.open };
    });
    watch(() => props.options, options => {
      if (effective.value.value) state.value = { ...createComboboxState(options, effective.value.value), open: state.value.open };
    });
    // A value of its own: a render for another reason leaves a custom validity of the application in place.
    const missing = computed(() => Boolean(field.value.required && !effective.value.value));
    watchEffect(() => setOwnValidity(element.value, validity('Combobox', 'requiredMessage', missing.value, props.requiredMessage, 'required is set', settings)), { flush: 'post' });
    useFormReset(element, () => dispatch({ type: 'reset', value: props.defaultValue }), () => {
      if (element.value) element.value.value = effective.value.query;
    });
    const scripted = useScriptFocus(element);
    const outside = (event: Event) => { if (!root.value?.contains(event.target as Node)) dispatch({ type: 'close' }); };
    onMounted(() => element.value?.ownerDocument.addEventListener('pointerdown', outside));
    onBeforeUnmount(() => element.value?.ownerDocument.removeEventListener('pointerdown', outside));
    expose({ ...controlHandle(element), close: () => dispatch({ type: 'close' }), show: () => dispatch({ type: 'open' }) });
    return () => {
      const { name, form, ...inputAttrs } = attrs;
      const listId = `${field.value.id}-listbox`;
      const active = results.value[state.value.activeIndex];
      const open = effective.value.open;
      const query = effective.value.query;
      return renderField(field.value, slots, h('div', { ref: root, class: 'hw-combobox', onFocusout: (event: FocusEvent) => { if (!root.value?.contains(event.relatedTarget as Node | null)) dispatch({ type: 'close' }); } }, [
        h('input', mergeProps(inputAttrs, controlAttributes(field.value), { ref: element, form, class: 'hw-input', 'data-size': field.value.size, 'data-variant': field.value.variant, type: 'text', role: 'combobox', autocomplete: 'off', 'aria-autocomplete': 'list', 'aria-readonly': field.value.readOnly || undefined, 'aria-expanded': open, 'aria-controls': listId,
          'aria-activedescendant': open && active && !active.disabled ? `${field.value.id}-option-${state.value.activeIndex}` : undefined, value: query,
          onInput: (event: Event) => { const input = event.target as HTMLInputElement; if (blocked()) { input.value = query; return; } const nextQuery = input.value; dispatch({ type: 'input', query: nextQuery }); emit('update:query', nextQuery); },
          onFocus: (event: FocusEvent) => { if (!event.defaultPrevented && !scripted()) dispatch({ type: 'open' }); },
          onClick: (event: MouseEvent) => { if (!event.defaultPrevented && !open) dispatch({ type: 'open' }); },
          onKeydown: (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.isComposing || blocked()) return;
            const key = event.key, { open, activeIndex } = asked();
            if (key === 'ArrowDown' || key === 'ArrowUp' || (open && (key === 'PageDown' || key === 'PageUp'))) {
              event.preventDefault(); dispatch({ type: 'navigate', key, pageSize: getListboxPageSize(list.value) });
            } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
              // The input is editable: the caret moves, and visual focus returns from the list to the input.
              if (open && activeIndex >= 0) dispatch({ type: 'deactivate' });
            } else if (key === 'Enter') {
              // The active option, else the best match of a typed query; otherwise Enter stays with the form.
              const option = getComboboxCommitOption(asked(), props.options);
              if (option) { event.preventDefault(); dispatch({ type: 'select', value: option.value }); }
            }
            else if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); dispatch({ type: 'close' }); }
            else if (event.key === 'Tab') dispatch({ type: 'close' });
          },
        })),
        h('input', { type: 'hidden', name, form, disabled: field.value.disabled, value: effective.value.value }),
        h('ul', { ref: list, id: listId, role: 'listbox', class: 'hw-listbox', 'aria-label': attrs['aria-label'], 'aria-labelledby': field.value.labelId, hidden: !open }, [
          ...results.value.map((option, index) => h('li', { key: option.value, id: `${field.value.id}-option-${index}`, role: 'option', class: 'hw-option', 'aria-selected': effective.value.value === option.value, 'aria-disabled': option.disabled || undefined,
            'data-active': state.value.activeIndex === index ? 'true' : undefined, 'data-state': state.value.activeIndex === index ? 'active' : undefined,
            onPointerdown: (event: PointerEvent) => event.preventDefault(), onClick: () => { if (!option.disabled) { dispatch({ type: 'select', value: option.value }); element.value?.focus(); } },
          }, option.label)), !results.value.length && h('li', { role: 'presentation', class: 'hw-hint' }, needText('Combobox', 'emptyMessage', props.emptyMessage)),
        ]),
        h('span', { class: 'hw-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, open ? resultsText(results.value.length) : ''),
      ]), { bare: true });
    };
  },
});
