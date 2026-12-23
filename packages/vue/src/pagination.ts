import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import type { PropType } from 'vue';
import { observeFieldValue } from '@hawiyah/core';
import type { FieldValueObserver } from '@hawiyah/core';
import { focusCurrentPage, getPaginationJump, getPaginationView, isPlainClick, normalizePaginationPage, placeGapMenus } from '@hawiyah/core/internal';
import { needText, ownText, rootLabel, textOf, useValue } from './shared.js';

/** A link to a page. One that leads to no page keeps its place in the tab order, so that the focus stays on it. */
const linkTo = (address: string | undefined) => address ? { href: address } : { role: 'link', 'aria-disabled': 'true', tabindex: 0 };

/** The field for a page of a gap with more than a hundred of them. */
const PaginationJump = defineComponent({
  props: {
    start: { type: Number, required: true }, end: { type: Number, required: true }, label: String, go: String,
    getHref: Function as PropType<(page: number) => string>, onGo: { type: Function as PropType<(page: number, event: MouseEvent) => void>, required: true },
  },
  setup(props) {
    const field = ref<HTMLInputElement>(), button = ref<HTMLElement>(), typed = ref(String(props.start)), tried = ref(false);
    let presence: FieldValueObserver | undefined;
    onMounted(() => { if (field.value) presence = observeFieldValue(field.value); });
    onUpdated(() => presence?.refresh());
    onBeforeUnmount(() => presence?.destroy());
    const press = (event: MouseEvent) => {
      // Read from the field: a browser that restores a form sends no event for the value.
      const { value } = field.value!, wanted = getPaginationJump(value, props);
      typed.value = value;
      if (wanted === undefined) { event.preventDefault(); tried.value = true; field.value!.reportValidity(); return; }
      if (props.getHref) (event.currentTarget as HTMLElement).setAttribute('href', props.getHref(wanted));
      props.onGo(wanted, event);
    };
    return () => {
      const page = getPaginationJump(typed.value, props), { getHref } = props, shared = { ref: button, class: 'hw-button', 'data-variant': 'secondary', 'data-hw-jump-submit': '', onClick: press };
      return h('div', { class: 'hw-pagination-jump' }, [
        h('label', { class: 'hw-label' }, [props.label, h('input', { ref: field, class: 'hw-input', 'data-hw-jump-input': '', 'data-hw-filled': 'true', form: '', type: 'number', inputmode: 'numeric', required: true, min: props.start, max: props.end, step: 1, value: typed.value, 'aria-invalid': tried.value && page === undefined ? 'true' : undefined,
          onInput: (event: Event) => { typed.value = (event.currentTarget as HTMLInputElement).value; },
          onKeydown: (event: KeyboardEvent) => { if (event.key === 'Enter') { event.preventDefault(); button.value?.click(); } } })]),
        getHref ? h('a', { ...shared, ...linkTo(page === undefined ? undefined : getHref(page)) }, props.go) : h('button', { ...shared, type: 'button' }, props.go),
      ]);
    };
  },
});

export const Pagination = defineComponent({
  name: 'HwPagination', inheritAttrs: false,
  props: {
    page: Number, defaultPage: { type: Number, default: 1 },
    /** The number of pages. It may be left out where `hasNextPage` is given. */
    totalPages: Number,
    /** Whether another page follows, while the number of pages is not known. */
    hasNextPage: { type: Boolean, default: undefined },
    /** Makes the pages links to these addresses. `page` is then what the application read from the address, and the browser or
     * its router goes to the page: `defaultPage` and `update:page` do nothing. */
    getPageHref: [String, Function] as PropType<string | ((page: number) => string)>,
    label: String, previousLabel: String, nextLabel: String,
    /** Shows `previousLabel` and `nextLabel` beside the arrows. */
    showArrowLabels: Boolean,
    getPageLabel: [String, Function] as PropType<string | ((page: number) => string)>,
    formatPage: { type: Function as PropType<(page: number) => string>, default: String },
    /** Where the reader is, such as "Page 2 of 12". It stands in place of the numbers on a narrow page. `total` is undefined
     * while it is not known. */
    getStatusLabel: [String, Function] as PropType<string | ((page: number, total: number | undefined) => string)>,
    /** With `getStatusLabel`: `compact` shows it in place of the numbers at every width. */
    display: { type: String as PropType<'responsive' | 'compact'>, default: 'responsive' },
    siblingCount: { type: Number, default: 1 }, disabled: Boolean, hideOnSinglePage: Boolean,
    getGapLabel: [String, Function] as PropType<string | ((start: number, end: number) => string)>,
    jumpLabel: String, goLabel: String,
  },
  emits: { 'update:page': (_value: number) => true },
  setup(props, { attrs, emit }) {
    const model = useValue(() => props.page, props.defaultPage, value => emit('update:page', value));
    const root = ref<HTMLElement>(), view = computed(() => getPaginationView('Pagination', model.value.value, props.totalPages, props.hasNextPage, props.siblingCount));
    let pendingFocus: number | null = null, ancestorObserver: MutationObserver | undefined;
    const close = (except?: HTMLDetailsElement) => root.value?.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => { if (details !== except) details.open = false; });
    // A fieldset that is off takes the buttons with it. A link has no such state and stays.
    const blocked = () => props.disabled || !!root.value?.querySelector(':scope > [data-hw-page]')?.matches(':disabled');
    const syncInherited = () => {
      const unavailable = blocked();
      root.value?.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
        if (unavailable) { summary.setAttribute('aria-disabled', 'true'); summary.tabIndex = -1; }
        else { summary.removeAttribute('aria-disabled'); summary.removeAttribute('tabindex'); }
      });
      if (unavailable) close();
    };
    const focusCurrent = () => { const requested = pendingFocus; pendingFocus = null; if (requested === view.value.current && root.value) focusCurrentPage(root.value); };
    watch([() => view.value.current, () => view.value.last, () => props.disabled, () => props.siblingCount], () => { close(); syncInherited(); focusCurrent(); }, { flush: 'post' });
    const outside = (event: Event) => { if (root.value && !root.value.contains(event.target as Node)) close(); };
    let stopMenus: (() => void) | undefined;
    onMounted(() => {
      const node = root.value; if (!node) return;
      node.ownerDocument.addEventListener('click', outside); stopMenus = placeGapMenus(node);
      const Observer = node.ownerDocument.defaultView?.MutationObserver;
      ancestorObserver = Observer ? new Observer(syncInherited) : undefined;
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) if (ancestor.tagName === 'FIELDSET') ancestorObserver?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
      syncInherited();
    });
    onUpdated(syncInherited);
    onBeforeUnmount(() => { root.value?.ownerDocument.removeEventListener('click', outside); stopMenus?.(); ancestorObserver?.disconnect(); });
    const select = (requested: number, gap?: HTMLDetailsElement | null) => {
      if (blocked()) return;
      const { current, last } = view.value, next = normalizePaginationPage(requested, last); close();
      if (gap) { gap.querySelector<HTMLElement>('summary')?.focus(); pendingFocus = next !== current ? next : null; }
      if (next !== normalizePaginationPage(model.asked(), last)) model.set(next);
      void nextTick(focusCurrent);
    };
    const step = (by: number) => select(normalizePaginationPage(model.asked(), view.value.last) + by);
    return () => {
      const { total, current, last, items, more } = view.value, { disabled } = props;
      const getHref = ownText('Pagination', 'getPageHref', props.getPageHref), status = ownText('Pagination', 'getStatusLabel', props.getStatusLabel)?.(current, total);
      /** A page chosen in a gap: selected at once, or shown later by the router that follows the link. */
      const choose = (page: number, event: MouseEvent) => { if (!getHref) select(page, (event.currentTarget as HTMLElement).closest('details')); else if (isPlainClick(event)) pendingFocus = page; };
      const address = (to: number) => !disabled && to >= 1 && to <= last ? getHref?.(to) : undefined;
      const arrow = (by: -1 | 1, name: string | undefined) => {
        const words = props.showArrowLabels && name ? h('span', { class: 'hw-pagination-arrow-label' }, name) : undefined, target = address(current + by);
        const shared = { class: 'hw-button hw-pagination-arrow', 'data-variant': 'ghost', [by < 0 ? 'data-hw-previous' : 'data-hw-next']: '', 'aria-label': words ? undefined : name };
        return getHref ? h('a', { ...shared, ...linkTo(target), rel: target ? by < 0 ? 'prev' : 'next' : undefined }, words)
          : h('button', { ...shared, type: 'button', disabled, 'aria-disabled': !disabled && current === (by < 0 ? 1 : last) ? 'true' : undefined, onClick: () => step(by) }, words);
      };
      const number = (value: number, inGap?: boolean) => {
        const shared = { key: value, class: 'hw-button hw-pagination-item', 'data-variant': 'ghost', 'data-hw-page': value, 'aria-label': textOf('Pagination', 'getPageLabel', props.getPageLabel, [value]), 'aria-current': value === current ? 'page' as const : undefined };
        return getHref ? h('a', { ...shared, ...linkTo(address(value)), onClick: inGap ? (event: MouseEvent) => choose(value, event) : undefined }, props.formatPage(value))
          : h('button', { ...shared, type: 'button', disabled, onClick: (event: MouseEvent) => inGap ? choose(value, event) : select(value) }, props.formatPage(value));
      };
      return h('nav', mergeProps({ 'aria-label': rootLabel('Pagination', props.label, attrs) }, attrs, { ref: root, class: 'hw-pagination', 'data-disabled': disabled || undefined, 'data-display': status ? props.display : undefined, hidden: attrs.hidden || props.hideOnSinglePage && last === 1,
        onClickCapture: (event: MouseEvent) => { if (blocked()) { event.preventDefault(); event.stopPropagation(); syncInherited(); } },
        onKeydown: (event: KeyboardEvent) => {
          if (blocked() && ['Enter', ' '].includes(event.key)) { event.preventDefault(); syncInherited(); return; }
          if (event.defaultPrevented || event.key !== 'Escape') return;
          const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
          if (details) { event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus(); }
        },
      }), [
        arrow(-1, needText('Pagination', 'previousLabel', props.previousLabel)),
        ...status ? [h('span', { class: 'hw-pagination-status' }, status)] : [],
        ...items.map(item => {
          if (typeof item === 'number') return number(item);
          if (disabled) return h('span', { key: 'gap-' + item.start, class: 'hw-pagination-ellipsis', 'aria-hidden': 'true' }, '…');
          return h('details', { key: 'gap-' + item.start, class: 'hw-pagination-gap', onToggle: (event: Event) => { const details = event.currentTarget as HTMLDetailsElement; if (blocked()) syncInherited(); else if (details.open) close(details); } }, [
            h('summary', { class: 'hw-pagination-gap-trigger', 'aria-label': textOf('Pagination', 'getGapLabel', props.getGapLabel, [item.start, item.end]) }, '…'),
            h('div', { class: 'hw-pagination-menu' }, item.end - item.start < 100 ? Array.from({ length: item.end - item.start + 1 }, (_, index) => number(item.start + index, true)) :
              h(PaginationJump, { start: item.start, end: item.end, label: needText('Pagination', 'jumpLabel', props.jumpLabel), go: needText('Pagination', 'goLabel', props.goLabel), getHref, onGo: choose })),
          ]);
        }),
        ...more ? [h('span', { key: 'more', class: 'hw-pagination-ellipsis', 'aria-hidden': 'true' }, '…')] : [],
        arrow(1, needText('Pagination', 'nextLabel', props.nextLabel)),
      ]);
    };
  },
});
