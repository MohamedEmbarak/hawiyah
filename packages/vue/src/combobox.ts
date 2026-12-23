import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import type { PropType } from 'vue';
import type { Option } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, isDisabled, setOwnValidity, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent, ComboboxState } from '@hawiyah/core/internal';
import { decorate } from './field.js';
import { appearanceProps, decorationProps, needText, optionalText, useFailedSubmission, useField, useFormReset, validity } from './shared.js';

export const Combobox = defineComponent({
  name: 'HwCombobox', inheritAttrs: false,
  props: { ...decorationProps, ...appearanceProps, options: { type: Array as PropType<readonly Option[]>, required: true }, modelValue: String, defaultValue: { type: String, default: '' }, disabled: Boolean, readonly: Boolean,
    /** Controlled popup state when not undefined (v-model:open); `defaultOpen` is the uncontrolled start. */
    open: { type: Boolean, default: undefined }, defaultOpen: Boolean,
    emptyMessage: { type: String, required: true }, getResultsMessage: { type: Function as PropType<(count: number) => string>, required: true }, requiredMessage: String },
  emits: { 'update:modelValue': (_value: string) => true, 'update:open': (_open: boolean) => true, 'update:query': (_query: string) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const resultsText = (count: number) => { const get = needText('Combobox', 'getResultsMessage', props.getResultsMessage); return get ? optionalText(get(count)) : undefined; };
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    const root = ref<HTMLElement>();
    const list = ref<HTMLUListElement>();
    const state = ref({ ...createComboboxState(props.options, props.modelValue ?? props.defaultValue), open: props.defaultOpen });
    const ancestorDisabled = ref(false);
    const blocked = () => props.disabled || props.readonly || !!(element.value && isDisabled(element.value));
    let disabledObserver: MutationObserver | undefined;
    onMounted(() => {
      const input = element.value;
      if (!input) return;
      const refresh = () => { ancestorDisabled.value = isDisabled(input); };
      const Observer = input.ownerDocument.defaultView?.MutationObserver;
      if (Observer) disabledObserver = new Observer(refresh);
      for (let ancestor = input.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.localName === 'fieldset') disabledObserver?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
      }
      refresh();
    });
    onBeforeUnmount(() => disabledObserver?.disconnect());
    watch(() => props.disabled || props.readonly || ancestorDisabled.value, unavailable => {
      if (unavailable) state.value = { ...state.value, open: false, activeIndex: -1 };
    });
    const effective = computed(() => ({ ...state.value, value: props.modelValue ?? state.value.value,
      query: props.modelValue !== undefined && props.modelValue !== state.value.value ? createComboboxState(props.options, props.modelValue).query : state.value.query,
      open: !props.disabled && !ancestorDisabled.value && !props.readonly && (props.open ?? state.value.open) }));
    const results = computed(() => getComboboxOptions(effective.value, props.options));
    // The active option stays in view while the keys move it, as in the other adapters.
    watch([() => effective.value.open, () => state.value.activeIndex], ([open, index]) => {
      if (open && index >= 0) element.value?.ownerDocument.getElementById(`${field.id.value}-option-${index}`)?.scrollIntoView?.({ block: 'nearest' });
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
    const missing = computed(() => Boolean(field.controlAttrs.value.required && !effective.value.value));
    watchEffect(() => setOwnValidity(element.value, validity('Combobox', 'requiredMessage', missing.value, props.requiredMessage, 'required is set')), { flush: 'post' });
    useFormReset(element, () => dispatch({ type: 'reset', value: props.defaultValue }), () => {
      if (element.value) element.value.value = effective.value.query;
    });
    // The focus the component itself gives the input after a selection does not reopen the list.
    let refocusing = false;
    const outside = (event: Event) => { if (!root.value?.contains(event.target as Node)) dispatch({ type: 'close' }); };
    onMounted(() => element.value?.ownerDocument.addEventListener('pointerdown', outside));
    onBeforeUnmount(() => element.value?.ownerDocument.removeEventListener('pointerdown', outside));
    expose({ element, focus: () => element.value?.focus(), close: () => dispatch({ type: 'close' }), show: () => dispatch({ type: 'open' }) });
    return () => {
      const { name, form, ...inputAttrs } = attrs;
      const listId = `${field.id.value}-listbox`;
      const active = results.value[state.value.activeIndex];
      const open = effective.value.open;
      const query = effective.value.query;
      return decorate(props, field.id.value, h('div', { ref: root, class: 'hw-combobox', onFocusout: (event: FocusEvent) => { if (!root.value?.contains(event.relatedTarget as Node | null)) dispatch({ type: 'close' }); } }, [
        h('input', mergeProps(inputAttrs, field.controlAttrs.value, { ref: element, form, disabled: props.disabled, readonly: props.readonly, class: 'hw-input', 'data-size': props.size, 'data-variant': props.variant, type: 'text', role: 'combobox', autocomplete: 'off', 'aria-autocomplete': 'list', 'aria-readonly': props.readonly || undefined, 'aria-expanded': open, 'aria-controls': listId,
          'aria-activedescendant': open && active && !active.disabled ? `${field.id.value}-option-${state.value.activeIndex}` : undefined, value: query,
          onInput: (event: Event) => { const input = event.target as HTMLInputElement; if (blocked()) { input.value = query; return; } const nextQuery = input.value; dispatch({ type: 'input', query: nextQuery }); emit('update:query', nextQuery); },
          onFocus: (event: FocusEvent) => { if (!event.defaultPrevented && !refocusing) dispatch({ type: 'open' }); },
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
        h('input', { type: 'hidden', name, form, disabled: props.disabled, value: effective.value.value }),
        h('ul', { ref: list, id: listId, role: 'listbox', class: 'hw-listbox', 'aria-label': attrs['aria-label'], 'aria-labelledby': field.controlAttrs.value['aria-labelledby'], hidden: !open }, [
          ...results.value.map((option, index) => h('li', { key: option.value, id: `${field.id.value}-option-${index}`, role: 'option', class: 'hw-option', 'aria-selected': effective.value.value === option.value, 'aria-disabled': option.disabled || undefined,
            'data-active': state.value.activeIndex === index ? 'true' : undefined, 'data-state': state.value.activeIndex === index ? 'active' : undefined,
            onPointerdown: (event: PointerEvent) => event.preventDefault(), onClick: () => { if (!option.disabled) { dispatch({ type: 'select', value: option.value }); refocusing = true; element.value?.focus(); refocusing = false; } },
          }, option.label)), !results.value.length && h('li', { role: 'presentation', class: 'hw-hint' }, needText('Combobox', 'emptyMessage', props.emptyMessage)),
        ]),
        h('span', { class: 'hw-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, open ? resultsText(results.value.length) : ''),
      ]));
    };
  },
});
