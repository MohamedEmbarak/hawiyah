import { cloneVNode, computed, defineComponent, h, isVNode, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, useId, watch, watchEffect } from 'vue';
import type { PropType, VNodeChild } from 'vue';
import { getDirection } from '@hawiyah/core';
import type { HeadingLevel, Option, Orientation } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, getNextEnabledIndex, isDisabled, observeTabOverflow, restoreFocusAfterClose, setOwnValidity, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent, ComboboxState } from '@hawiyah/core/internal';
import { Button, decorate } from './forms.js';
import { appearanceProps, decorationProps, headingTag, joinIds, needText, optionalText, rootLabel, useFailedSubmission, useField, useFormReset, useValue, validity, withoutName } from './shared.js';

export interface TabItem { value: string; label: string; content?: VNodeChild; disabled?: boolean }
export const Tabs = defineComponent({
  name: 'HwTabs', inheritAttrs: false,
  props: { items: { type: Array as PropType<readonly TabItem[]>, required: true }, label: String, modelValue: String, defaultValue: String,
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' }, activationMode: { type: String as PropType<'automatic' | 'manual'>, default: 'automatic' },
    overflow: {type: String as PropType<'menu' | 'scroll'>, default: 'menu'}, overflowLabel: String },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, slots, emit }) {
    const id = `hw-${useId()}`;
    const model = useValue(() => props.modelValue, props.defaultValue ?? props.items.find(item => !item.disabled)?.value ?? '', value => emit('update:modelValue', value));
    const focused = ref<string>();
    const active = computed(() => props.items.find(item => item.value === model.value.value && !item.disabled)?.value ?? props.items.find(item => !item.disabled)?.value);
    const buttons = new Map<string, HTMLButtonElement>();
    const bar = ref<HTMLDivElement>();
    const disclosure = ref<HTMLDetailsElement>();
    const hidden = ref<number[]>([]);
    let observer: ReturnType<typeof observeTabOverflow> | undefined;
    let alive = true;
    const visible = computed(() => props.items.filter((item, index) => !hidden.value.includes(index) && !item.disabled));
    const focusValue = computed(() => visible.value.find(item => item.value === focused.value)?.value ?? visible.value.find(item => item.value === active.value)?.value ?? visible.value[0]?.value);
    const close = () => {if (disclosure.value) disclosure.value.open = false;};
    const outside = (event: Event) => {if (!bar.value?.contains(event.target as Node)) close();};
    onMounted(() => {
      const node = bar.value!;
      observer = observeTabOverflow({container: node, tabs: () => props.items.map(item => buttons.get(item.value)!).filter(Boolean), enabled: () => props.overflow === 'menu' && props.orientation === 'horizontal', onChange: next => {
        const focusedElement = node.ownerDocument.activeElement;
        const menuValue = (focusedElement as HTMLElement | null)?.dataset.hwOverflowValue;
        const itemIndex = props.items.findIndex(item => item.value === menuValue);
        const toMenu = menuValue !== undefined && itemIndex >= 0 && next.includes(itemIndex);
        const toOriginal = menuValue !== undefined && itemIndex >= 0 && !toMenu;
        const toSummary = next.some(index => buttons.get(props.items[index]?.value ?? '') === focusedElement) || (!toMenu && !toOriginal && !!next.length && !!disclosure.value?.contains(focusedElement));
        const toTab = !next.length && disclosure.value?.contains(focusedElement);
        if (!toMenu) close(); hidden.value = next;
        void nextTick(() => {if (!alive) return; if (toMenu) [...(disclosure.value?.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === menuValue)?.focus(); else if (toOriginal) buttons.get(menuValue!)?.focus(); else if (toSummary) disclosure.value?.querySelector('summary')?.focus(); else if (toTab && focusValue.value) buttons.get(focusValue.value)?.focus();});
      }});
      node.ownerDocument.addEventListener('click', outside);
    });
    watch(() => [props.items, props.overflow, props.orientation], () => {observer?.refresh(); const focusedElement = bar.value?.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && bar.value?.contains(focusedElement)) disclosure.value?.querySelector('summary')?.focus();}, {deep: true, flush: 'post'});
    watch(active, close);
    onBeforeUnmount(() => {alive = false; observer?.destroy(); bar.value?.ownerDocument.removeEventListener('click', outside);});
    return () => h('div', mergeProps(withoutName(attrs), { class: 'hw-tabs' }), [
      h('div', {class: 'hw-tab-bar', ref: bar, 'data-hw-overflow': props.overflow, 'data-orientation': props.orientation}, [
      h('div', { class: 'hw-tab-list', 'data-hw-overflow': props.overflow, role: 'tablist', 'aria-label': rootLabel('Tabs', props.label, attrs), 'aria-labelledby': attrs['aria-labelledby'], 'aria-orientation': props.orientation, 'aria-hidden': hidden.value.length === props.items.length || undefined }, props.items.map((item, index) => h('button', {
        key: item.value, ref: (element: unknown) => { if (element) buttons.set(item.value, element as HTMLButtonElement); else buttons.delete(item.value); },
        class: 'hw-tab', type: 'button', role: 'tab', id: `${id}-tab-${index}`, 'aria-controls': `${id}-panel-${index}`, 'aria-selected': active.value === item.value,
        'data-hw-overflow-hidden': hidden.value.includes(index) ? 'true' : undefined, 'aria-hidden': hidden.value.includes(index) || undefined,
        tabindex: !hidden.value.includes(index) && focusValue.value === item.value ? 0 : -1, disabled: item.disabled,
        onFocus: () => { focused.value = item.value; }, onClick: () => {if (!item.disabled) model.set(item.value);},
        onKeydown: (event: KeyboardEvent) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
          const keys = props.orientation === 'vertical' ? ['ArrowDown', 'ArrowUp', 'Home', 'End'] : ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          event.preventDefault();
          const next = props.items[getNextEnabledIndex(index, event.key, props.items.map((candidate, i) => ({disabled: candidate.disabled || hidden.value.includes(i)})), getDirection(event.currentTarget as Element), props.orientation)];
          if (!next) return;
          focused.value = next.value; buttons.get(next.value)?.focus();
          if (props.activationMode === 'automatic') model.set(next.value);
        },
      }, slots.tab?.({ item, index }) ?? item.label))),
      h('details', {class: 'hw-tabs-overflow', ref: disclosure, hidden: !hidden.value.length, onKeydown: (event: KeyboardEvent) => {if (event.key === 'Escape' && disclosure.value?.open) {event.preventDefault(); close(); disclosure.value.querySelector('summary')?.focus();}}}, [
        h('summary', {class: 'hw-tab-overflow-trigger', 'aria-label': props.overflow === 'menu' ? needText('Tabs', 'overflowLabel', props.overflowLabel, "overflow is 'menu'") : optionalText(props.overflowLabel), 'data-active': hidden.value.some(index => props.items[index]?.value === active.value) ? 'true' : undefined}, '…'),
        h('div', {class: 'hw-tab-overflow-menu'}, hidden.value.map(index => {const item = props.items[index]; return item && h('button', {key: item.value, type: 'button', class: 'hw-tab-overflow-item', 'data-hw-overflow-value': item.value, disabled: item.disabled, 'aria-pressed': item.value === active.value, onClick: () => {if (item.disabled) return; model.set(item.value); close(); disclosure.value?.querySelector('summary')?.focus();}}, slots.tab?.({item, index}) ?? item.label);})),
      ]),
      ]),
      ...props.items.map((item, index) => h('section', { key: item.value, class: 'hw-tab-panel', id: `${id}-panel-${index}`, role: 'tabpanel', 'aria-labelledby': `${id}-tab-${index}`, tabindex: 0, hidden: active.value !== item.value }, [slots.panel?.({ item, index }) ?? item.content])),
    ]);
  },
});

export const Dialog = defineComponent({
  name: 'HwDialog', inheritAttrs: false,
  props: { open: { type: Boolean, default: undefined }, defaultOpen: Boolean, title: { type: String, required: true }, description: String, closeLabel: { type: String, required: true }, closeOnBackdrop: { type: Boolean, default: true },
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 } },
  emits: { 'update:open': (_open: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}`;
    const element = ref<HTMLDialogElement>();
    const model = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
    let previousFocus: HTMLElement | null = null;
    // The activated trigger. Safari does not focus a button that is clicked, so the browser has nothing to return to.
    let opener: HTMLElement | null = null;
    let backdropStarted = false;
    const close = () => { backdropStarted = false; model.set(false); };
    const show = (trigger?: HTMLElement | Event) => { backdropStarted = false; opener = (trigger instanceof Event ? trigger.currentTarget as HTMLElement | null : trigger) ?? null; model.set(true); };
    const returnFocus = () => { if (element.value) restoreFocusAfterClose(element.value, opener ?? previousFocus, previousFocus); opener = null; };
    watchEffect(() => {
      const dialog = element.value;
      if (!dialog) return;
      if (model.value.value && !dialog.open) {
        backdropStarted = false;
        previousFocus = dialog.ownerDocument.activeElement as HTMLElement | null;
        dialog.showModal();
      } else if (!model.value.value && dialog.open) { backdropStarted = false; dialog.close(); returnFocus(); }
    }, { flush: 'post' });
    onBeforeUnmount(() => { if (element.value?.open) { element.value.close(); returnFocus(); } });
    expose({ element, show, close });
    // The shape of the Popover and Menu slot. A modal dialog hides its trigger, so nothing on it says whether the dialog is open.
    const triggerAttrs = { 'aria-haspopup': 'dialog' as const, onClick: (event: MouseEvent) => show(event) };
    return () => [slots.trigger?.({ attrs: triggerAttrs, open: model.value.value }), h('dialog', mergeProps(attrs, {
      ref: element, class: 'hw-dialog', 'aria-labelledby': attrs['aria-labelledby'] ?? `${id}-title`, 'aria-describedby': attrs['aria-describedby'] ?? (props.description ? `${id}-description` : undefined),
      onCancel: (event: Event) => { backdropStarted = false; if (!event.defaultPrevented) { event.preventDefault(); close(); } },
      // The event comes in a later task: a dialog that is open again by then has not closed.
      onClose: () => { if (element.value?.open) return; backdropStarted = false; if (model.value.value) close(); returnFocus(); },
      onPointerdown: (event: PointerEvent) => {
        const bounds = element.value!.getBoundingClientRect();
        backdropStarted = !event.defaultPrevented && event.button === 0 && event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      },
      onPointercancel: () => { backdropStarted = false; },
      onClick: (event: MouseEvent) => {
        const started = backdropStarted; backdropStarted = false;
        if (event.defaultPrevented || !props.closeOnBackdrop || !started || event.target !== event.currentTarget) return;
        const bounds = element.value!.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      },
    }), [
      h('header', { class: 'hw-dialog-header' }, [h(headingTag(props.headingLevel, 2), { id: `${id}-title` }, props.title), h(Button, { variant: 'ghost', 'aria-label': needText('Dialog', 'closeLabel', props.closeLabel), onClick: close }, () => h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' }))]),
      h('div', { class: 'hw-dialog-body' }, [props.description && h('p', { id: `${id}-description` }, props.description), slots.default?.({ close })]),
      slots.footer && h('footer', { class: 'hw-dialog-footer' }, slots.footer({ close })),
    ])];
  },
});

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

export const Tooltip = defineComponent({
  name: 'HwTooltip', inheritAttrs: false, props: { content: { type: String, required: true }, placement: {type: String as PropType<'top' | 'bottom' | 'start' | 'end'>, default: 'top'}, align: {type: String as PropType<'start' | 'center' | 'end'>, default: 'start'} },
  setup(props, { attrs, slots }) {
    const id = `hw-${useId()}`;
    const open = ref(false);
    const root = ref<HTMLElement>();
    let hovered = false, focused = false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const show = () => { clearTimeout(hideTimer); open.value = true; };
    const hide = () => { clearTimeout(hideTimer); open.value = false; };
    const leave = () => {
      hovered = false;
      if (!focused) hideTimer = setTimeout(hide, 120);
    };
    const escape = (event: KeyboardEvent) => {
      if (!open.value || event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault(); event.stopPropagation(); hide();
    };
    watch(open, (visible, _, cleanup) => {
      const element = root.value;
      if (!visible || !element) return;
      const doc = element.ownerDocument;
      const outside = (event: PointerEvent) => { if (!element.contains(event.target as Node)) hide(); };
      doc.addEventListener('keydown', escape);
      doc.addEventListener('pointerdown', outside);
      cleanup(() => { doc.removeEventListener('keydown', escape); doc.removeEventListener('pointerdown', outside); });
    }, {flush: 'sync'});
    onBeforeUnmount(() => clearTimeout(hideTimer));
    return () => {
      const children = slots.default?.() ?? [];
      return h('span', mergeProps(attrs, {
        ref: root, 'data-hw': 'tooltip',
        onMouseenter: () => { hovered = true; show(); }, onMouseleave: leave,
        onFocusin: () => { focused = true; show(); },
        onFocusout: (event: FocusEvent) => {
          if (root.value?.contains(event.relatedTarget as Node | null)) return;
          focused = false;
          if (!hovered) hide();
        },
        onKeydown: escape,
      }), [
        ...children.map(child => isVNode(child) ? cloneVNode(child, { 'aria-describedby': joinIds(child.props?.['aria-describedby'], id) }) : child),
        h('span', { id, role: 'tooltip', class: 'hw-tooltip', 'data-placement': props.placement, 'data-align': props.align, hidden: !open.value }, props.content),
      ]);
    };
  },
});
