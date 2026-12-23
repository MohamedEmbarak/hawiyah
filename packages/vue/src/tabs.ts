import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue';
import type { PropType, SlotsType, VNodeChild } from 'vue';
import { getDirection } from '@hawiyah/core';
import type { ContentMount, IconName, Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow, revealInline } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { controlHandle, hasContent, needText, optionalText, rootLabel, useValue, withoutName } from './shared.js';

export interface TabItem {
  value: string;
  /** Names the tab. */
  label: string;
  /** An icon before the label. It is decoration: the label names the tab. */
  icon?: IconName;
  content?: VNodeChild;
  /** The tab can be reached and is announced as unavailable. It cannot be selected. */
  disabled?: boolean;
}
export const Tabs = defineComponent({
  name: 'HwTabs', inheritAttrs: false,
  props: { items: { type: Array as PropType<readonly TabItem[]>, required: true }, label: String, modelValue: String, defaultValue: String,
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' }, activationMode: { type: String as PropType<'automatic' | 'manual'>, default: 'automatic' },
    overflow: {type: String as PropType<'menu' | 'scroll'>, default: 'menu'}, overflowLabel: String,
    /** Where the tabs stand in a row that is wider than they are. `fill` shares the whole width among them. */
    align: { type: String as PropType<'start' | 'center' | 'end' | 'fill'>, default: 'start' },
    /** When the content of a panel is rendered. The panels themselves are always there. */
    mount: { type: String as PropType<ContentMount>, default: 'all' } },
  emits: { 'update:modelValue': (_value: string) => true },
  /** `tab` is what a tab shows in place of its label, in the row and in the menu; it names the tab, and holds no link, button
   * or field. `actions` stands at the end of the row and is not part of the tab list. */
  slots: Object as SlotsType<{ tab: { item: TabItem; index: number; selected: boolean }; panel: { item: TabItem; index: number }; actions: Record<string, never> }>,
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}`, root = ref<HTMLElement>();
    const model = useValue(() => props.modelValue, props.defaultValue ?? props.items.find(item => !item.disabled)?.value ?? '', value => emit('update:modelValue', value));
    const focused = ref<string>();
    const active = computed(() => props.items.find(item => item.value === model.value.value && !item.disabled)?.value ?? props.items.find(item => !item.disabled)?.value);
    const buttons = new Map<string, HTMLButtonElement>();
    const bar = ref<HTMLDivElement>();
    const disclosure = ref<HTMLDetailsElement>();
    const hidden = ref<readonly number[]>([]);
    let observer: ReturnType<typeof observeTabOverflow> | undefined;
    let alive = true;
    const inRow = computed(() => props.items.filter((_, index) => !hidden.value.includes(index)));
    // Tab enters the list at the selected tab. While the focus is in the list, its place is the tab that has it, also an unavailable one.
    const focusValue = computed(() => (inRow.value.find(item => item.value === focused.value) ?? inRow.value.find(item => item.value === active.value) ?? inRow.value.find(item => !item.disabled))?.value);
    // While no tab in the row can be chosen, the button of the menu is what the reader reaches.
    expose(controlHandle(root, () => focusValue.value === undefined ? disclosure.value?.querySelector('summary') : buttons.get(focusValue.value)));
    const visited = reactive(new Set<string>());
    watch(active, value => { if (value !== undefined) visited.add(value); }, { immediate: true, flush: 'sync' });
    const isMounted = ({ value }: TabItem) => props.mount === 'all' || value === active.value || props.mount === 'visited' && visited.has(value);
    const close = () => {if (disclosure.value) disclosure.value.open = false;};
    const outside = (event: Event) => {if (!bar.value?.contains(event.target as Node)) close();};
    /** What a tab shows, in the row and in the menu. */
    const labelOf = (item: TabItem, index: number) => {
      const label = slots.tab?.({ item, index, selected: item.value === active.value }) ?? item.label;
      return item.icon ? [h(Icon, { name: item.icon, size: 'sm' }), h('span', { class: 'hw-tab-label' }, label)] : label;
    };
    /** Brings a tab into view where the row scrolls. While tabs stand in the menu, all others are in view. */
    const reveal = (value: string | undefined, smooth: boolean) => { const tab = value === undefined ? undefined : buttons.get(value); if (tab && props.orientation === 'horizontal' && !hidden.value.length) revealInline(tab.parentElement!, tab, { smooth }); };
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
      node.ownerDocument.addEventListener('click', outside); reveal(active.value, false);
    });
    watch(() => [props.items, props.overflow, props.orientation], () => {observer?.refresh(); const focusedElement = bar.value?.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && bar.value?.contains(focusedElement)) disclosure.value?.querySelector('summary')?.focus();}, {deep: true, flush: 'post'});
    watch(active, close);
    watch(active, value => reveal(value, true), { flush: 'post' }); watch([hidden, () => props.orientation], () => reveal(active.value, false), { flush: 'post' });
    onBeforeUnmount(() => {alive = false; observer?.destroy(); bar.value?.ownerDocument.removeEventListener('click', outside);});
    return () => { const actions = slots.actions?.({}); return h('div', mergeProps(withoutName(attrs), { ref: root, class: 'hw-tabs', 'data-orientation': props.orientation === 'vertical' ? 'vertical' : undefined, 'data-align': props.align === 'start' ? undefined : props.align }), [
      h('div', {class: 'hw-tab-bar', ref: bar, 'data-hw-overflow': props.overflow, 'data-orientation': props.orientation, 'data-truncated': hidden.value.length ? 'true' : undefined}, [
      h('div', { class: 'hw-tab-list', 'data-hw-overflow': props.overflow, role: 'tablist', 'aria-label': rootLabel('Tabs', props.label, attrs), 'aria-labelledby': attrs['aria-labelledby'], 'aria-orientation': props.orientation,
        onFocusout: (event: FocusEvent) => { if (!(event.currentTarget as Element).contains(event.relatedTarget as Node | null)) focused.value = undefined; } }, props.items.map((item, index) => h('button', {
        key: item.value, ref: (element: unknown) => { if (element) buttons.set(item.value, element as HTMLButtonElement); else buttons.delete(item.value); },
        class: 'hw-tab', type: 'button', role: 'tab', id: `${id}-tab-${index}`, 'aria-controls': `${id}-panel-${index}`, 'aria-selected': active.value === item.value,
        'data-hw-overflow-hidden': hidden.value.includes(index) ? 'true' : undefined, 'aria-hidden': hidden.value.includes(index) || undefined,
        tabindex: !hidden.value.includes(index) && focusValue.value === item.value ? 0 : -1, 'aria-disabled': item.disabled || undefined,
        onFocus: () => { focused.value = item.value; }, onClick: () => {if (!item.disabled) model.set(item.value);},
        onKeydown: (event: KeyboardEvent) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
          const keys = props.orientation === 'vertical' ? ['ArrowDown', 'ArrowUp', 'Home', 'End'] : ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          event.preventDefault();
          const next = props.items[getNextEnabledIndex(index, event.key, props.items.map((_, i) => ({disabled: hidden.value.includes(i)})), getDirection(event.currentTarget as Element), props.orientation)];
          if (!next) return;
          focused.value = next.value; buttons.get(next.value)?.focus(); reveal(next.value, true);
          if (props.activationMode === 'automatic' && !next.disabled) model.set(next.value);
        },
      }, labelOf(item, index)))),
      h('details', {class: 'hw-tabs-overflow', ref: disclosure, hidden: !hidden.value.length, onKeydown: (event: KeyboardEvent) => {if (event.key === 'Escape' && disclosure.value?.open) {event.preventDefault(); close(); disclosure.value.querySelector('summary')?.focus();}}}, [
        h('summary', {class: 'hw-tab-overflow-trigger', 'aria-label': props.overflow === 'menu' ? needText('Tabs', 'overflowLabel', props.overflowLabel, "overflow is 'menu'") : optionalText(props.overflowLabel), 'data-active': hidden.value.some(index => props.items[index]?.value === active.value) ? 'true' : undefined}, '…'),
        h('div', {class: 'hw-tab-overflow-menu'}, hidden.value.map(index => {const item = props.items[index]; return item && h('button', {key: item.value, type: 'button', class: 'hw-tab-overflow-item', 'data-hw-overflow-value': item.value, 'aria-disabled': item.disabled || undefined, 'aria-pressed': item.value === active.value, onClick: () => {if (item.disabled) return; model.set(item.value); close(); disclosure.value?.querySelector('summary')?.focus();}}, labelOf(item, index));})),
      ]),
      ]),
      ...hasContent(actions) ? [h('div', { class: 'hw-tab-actions' }, actions)] : [],
      ...props.items.map((item, index) => h('section', { key: item.value, class: 'hw-tab-panel', id: `${id}-panel-${index}`, role: 'tabpanel', 'aria-labelledby': `${id}-tab-${index}`, tabindex: 0, hidden: active.value !== item.value }, isMounted(item) ? [slots.panel?.({ item, index }) ?? item.content] : [])),
    ]); };
  },
});
