import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { PropType, Slot, SlotsType, VNodeChild } from 'vue';
import { getDirection } from '@hawiyah/core';
import type { Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow } from '@hawiyah/core/internal';
import { controlHandle, needText, optionalText, rootLabel, useItemContent, useValue, withoutName } from './shared.js';

export interface TabItem { value: string; label: string; content?: VNodeChild; disabled?: boolean }
export const Tabs = defineComponent({
  name: 'HwTabs', inheritAttrs: false,
  props: { items: { type: Array as PropType<readonly TabItem[]>, required: true }, label: String, modelValue: String, defaultValue: String,
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' }, activationMode: { type: String as PropType<'automatic' | 'manual'>, default: 'automatic' },
    overflow: {type: String as PropType<'menu' | 'scroll'>, default: 'menu'}, overflowLabel: String },
  emits: { 'update:modelValue': (_value: string) => true },
  slots: Object as SlotsType<{ tab?: Slot<{ item: TabItem; index: number }>; panel?: Slot<{ item: TabItem; index: number }> }>,
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}`, root = ref<HTMLElement>();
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
    // While every tab is in the overflow menu, its button is what the reader reaches.
    expose(controlHandle(root, () => focusValue.value === undefined ? disclosure.value?.querySelector('summary') : buttons.get(focusValue.value)));
    useItemContent('Tabs', () => buttons.values());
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
    return () => h('div', mergeProps(withoutName(attrs), { ref: root, class: 'hw-tabs' }), [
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
