import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { PropType, VNodeChild } from 'vue';
import { getDirection } from '@hawiyah/core';
import type { IconName, Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { needText, optionalText, rootLabel, useValue, withoutName } from './shared.js';

export interface TabItem {
  value: string;
  /** Names the tab. */
  label: string;
  /** An icon before the label. It is decoration: the label names the tab. */
  icon?: IconName;
  content?: VNodeChild;
  disabled?: boolean;
}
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
    const hidden = ref<readonly number[]>([]);
    let observer: ReturnType<typeof observeTabOverflow> | undefined;
    let alive = true;
    const visible = computed(() => props.items.filter((item, index) => !hidden.value.includes(index) && !item.disabled));
    const focusValue = computed(() => visible.value.find(item => item.value === focused.value)?.value ?? visible.value.find(item => item.value === active.value)?.value ?? visible.value[0]?.value);
    const close = () => {if (disclosure.value) disclosure.value.open = false;};
    const outside = (event: Event) => {if (!bar.value?.contains(event.target as Node)) close();};
    /** What a tab shows, in the row and in the menu. */
    const labelOf = (item: TabItem, index: number) => {
      const label = slots.tab?.({ item, index }) ?? item.label;
      return item.icon ? [h(Icon, { name: item.icon, size: 'sm' }), h('span', { class: 'hw-tab-label' }, label)] : label;
    };
    onMounted(() => {
      const node = bar.value!;
      observer = observeTabOverflow(node, () => props.items.map(item => buttons.get(item.value)!).filter(Boolean), () => props.overflow === 'menu' && props.orientation === 'horizontal', next => {
        const focusedElement = node.ownerDocument.activeElement;
        const menuValue = (focusedElement as HTMLElement | null)?.dataset.hwOverflowValue;
        const itemIndex = props.items.findIndex(item => item.value === menuValue);
        const toMenu = menuValue !== undefined && itemIndex >= 0 && next.includes(itemIndex);
        const toOriginal = menuValue !== undefined && itemIndex >= 0 && !toMenu;
        const toSummary = next.some(index => buttons.get(props.items[index]?.value ?? '') === focusedElement) || (!toMenu && !toOriginal && !!next.length && !!disclosure.value?.contains(focusedElement));
        const toTab = !next.length && disclosure.value?.contains(focusedElement);
        if (!toMenu) close(); hidden.value = next;
        void nextTick(() => {if (!alive) return; if (toMenu) [...(disclosure.value?.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === menuValue)?.focus(); else if (toOriginal) buttons.get(menuValue!)?.focus(); else if (toSummary) disclosure.value?.querySelector('summary')?.focus(); else if (toTab && focusValue.value) buttons.get(focusValue.value)?.focus();});
      });
      node.ownerDocument.addEventListener('click', outside);
    });
    watch(() => [props.items, props.overflow, props.orientation], () => {observer?.refresh(); const focusedElement = bar.value?.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && bar.value?.contains(focusedElement)) disclosure.value?.querySelector('summary')?.focus();}, {deep: true, flush: 'post'});
    watch(active, close);
    onBeforeUnmount(() => {alive = false; observer?.destroy(); bar.value?.ownerDocument.removeEventListener('click', outside);});
    return () => h('div', mergeProps(withoutName(attrs), { class: 'hw-tabs', 'data-orientation': props.orientation === 'vertical' ? 'vertical' : undefined }), [
      h('div', {class: 'hw-tab-bar', ref: bar, 'data-hw-overflow': props.overflow, 'data-orientation': props.orientation, 'data-truncated': hidden.value.length ? 'true' : undefined}, [
      h('div', { class: 'hw-tab-list', 'data-hw-overflow': props.overflow, role: 'tablist', 'aria-label': rootLabel('Tabs', props.label, attrs), 'aria-labelledby': attrs['aria-labelledby'], 'aria-orientation': props.orientation }, props.items.map((item, index) => h('button', {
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
      }, labelOf(item, index)))),
      h('details', {class: 'hw-tabs-overflow', ref: disclosure, hidden: !hidden.value.length, onKeydown: (event: KeyboardEvent) => {if (event.key === 'Escape' && disclosure.value?.open) {event.preventDefault(); close(); disclosure.value.querySelector('summary')?.focus();}}}, [
        h('summary', {class: 'hw-tab-overflow-trigger', 'aria-label': props.overflow === 'menu' ? needText('Tabs', 'overflowLabel', props.overflowLabel, "overflow is 'menu'") : optionalText(props.overflowLabel), 'data-active': hidden.value.some(index => props.items[index]?.value === active.value) ? 'true' : undefined}, '…'),
        h('div', {class: 'hw-tab-overflow-menu'}, hidden.value.map(index => {const item = props.items[index]; return item && h('button', {key: item.value, type: 'button', class: 'hw-tab-overflow-item', 'data-hw-overflow-value': item.value, disabled: item.disabled, 'aria-pressed': item.value === active.value, onClick: () => {if (item.disabled) return; model.set(item.value); close(); disclosure.value?.querySelector('summary')?.focus();}}, labelOf(item, index));})),
      ]),
      ]),
      ...props.items.map((item, index) => h('section', { key: item.value, class: 'hw-tab-panel', id: `${id}-panel-${index}`, role: 'tabpanel', 'aria-labelledby': `${id}-tab-${index}`, tabindex: 0, hidden: active.value !== item.value }, [slots.panel?.({ item, index }) ?? item.content])),
    ]);
  },
});
