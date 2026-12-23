import {defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, useId, watch} from 'vue';
import type {PropType, VNode} from 'vue';
import {observeContentNavigation} from '@hawiyah/core/internal';
import type {ContentNavigationItem, HeadingLevel} from '@hawiyah/core';
import {Icon} from './icon.js';
import {headingTag, needText, optionalText, rootLabel, useFragmentLinks, useValue} from './shared.js';

export type {ContentNavigationItem} from '@hawiyah/core';
export const ContentNavigation = defineComponent({
  name: 'HwContentNavigation', inheritAttrs: false,
  props: {
    items: {type: Array as PropType<readonly ContentNavigationItem[]>, required: true},
    label: String, showHeading: {type: Boolean, default: true}, headingLevel: {type: Number as PropType<HeadingLevel>, default: 2}, sticky: Boolean,
    /** The address follows the reader: a followed link adds an entry to the history, so Back returns to the section before,
     * and scrolling to another section replaces the address. */
    updateHash: Boolean,
    /** Below 1200px the list folds behind a button that shows `label`. From there on it always stands open. */
    collapsible: Boolean,
    /** Whether a collapsible list is unfolded. */
    open: {type: Boolean, default: undefined}, defaultOpen: Boolean,
    scrollRoot: {type: Object as PropType<HTMLElement | null>, default: null}, offset: {type: Number, default: 80},
  },
  emits: {'update:current': (_id: string) => true, 'update:open': (_value: boolean) => true},
  setup(props, {attrs, emit}) {
    const navigation = ref<HTMLElement>(), toggle = ref<HTMLButtonElement>(), listId = `hw-${useId()}`; const current = ref('');
    const {value: open, asked, set: setOpen} = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
    let observer: ReturnType<typeof observeContentNavigation> | undefined;
    onMounted(() => {observer = observeContentNavigation({navigation: navigation.value!, getItems: () => props.items, getScrollRoot: () => props.scrollRoot, offset: () => props.offset, updateHash: () => props.updateHash,
      // The page folds the list before it scrolls, because the sections below move up.
      fold: {button: () => toggle.value, isOpen: () => open.value, close: () => {setOpen(false); return nextTick();}},
      onCurrentChange: id => {current.value = id; emit('update:current', id);}});});
    watch(() => [props.items, props.scrollRoot, props.offset], () => observer?.refresh(), {deep: true, flush: 'post'});
    onBeforeUnmount(() => observer?.destroy());
    // Links are packaged fragment links: "#id" as rendered, resolved against the current document from the
    // first interaction, and activated through the observer so its offset, reduced motion and aria-current apply.
    useFragmentLinks(() => [...navigation.value?.querySelectorAll<HTMLAnchorElement>('a.hw-content-nav-link') ?? []], () => ({navigate: id => observer?.follow(id) ?? false}));
    const renderItems = (entries: readonly ContentNavigationItem[], nested = false): VNode => h('ul', {class: nested ? 'hw-content-nav-sublist' : 'hw-content-nav-list', id: props.collapsible && !nested ? listId : undefined}, entries.map(item => h('li', {key: item.id}, [
      h(item.disabled ? 'span' : 'a', {class: 'hw-content-nav-link', 'data-hw-section': item.id, ...(item.disabled ? {role: 'link', 'aria-disabled': 'true'} : {href: `#${encodeURIComponent(item.id)}`, 'aria-current': current.value === item.id ? 'location' : undefined})}, [h('span', {class: 'hw-content-nav-marker', 'aria-hidden': 'true'}), h('span', {class: 'hw-content-nav-label'}, item.label)]),
      item.children?.length ? renderItems(item.children, true) : null,
    ])));
    return () => {
      const {collapsible} = props, label = rootLabel('ContentNavigation', props.label, attrs), title = optionalText(props.label);
      const button = collapsible && h('button', {ref: toggle, type: 'button', class: 'hw-content-nav-toggle', 'aria-expanded': open.value, 'aria-controls': listId, onClick: () => setOpen(!asked())}, [needText('ContentNavigation', 'label', props.label, 'collapsible is set'), h(Icon, {name: 'arrow-down-01'})]);
      return h('nav', mergeProps(attrs, {ref: navigation, class: 'hw-content-nav', 'aria-label': label, 'data-sticky': props.sticky ? 'true' : undefined, 'data-collapsible': collapsible ? 'true' : undefined, 'data-open': collapsible ? String(open.value) : undefined}), [
        props.showHeading && title ? h(headingTag(props.headingLevel, 2), {class: 'hw-content-nav-heading'}, button ? [h('span', {class: 'hw-content-nav-title'}, title), button] : title) : button || null,
        renderItems(props.items),
      ]);
    };
  },
});
