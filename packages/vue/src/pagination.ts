import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import { getPaginationItems, observeFieldValue } from '@hawiyah/core';
import type { FieldValueObserver } from '@hawiyah/core';
import { normalizePaginationPage, normalizePaginationTotal } from '@hawiyah/core/internal';
import type { PropType } from 'vue';
import { needText, optionalText, rootLabel, useValue } from './shared.js';

const PaginationJumpInput = defineComponent({
  props: {start: {type: Number, required: true}, end: {type: Number, required: true}},
  setup(props) {
    const element = ref<HTMLInputElement>(); let presence: FieldValueObserver | undefined;
    onMounted(() => {if(element.value) presence = observeFieldValue(element.value);});
    onUpdated(() => presence?.refresh());
    onBeforeUnmount(() => presence?.destroy());
    return () => h('input', {ref: element, class: 'hw-input', 'data-hw-jump-input': '', 'data-hw-filled': 'true', form: '', type: 'number', inputmode: 'numeric', required: true, min: props.start, max: props.end, step: 1, value: props.start, onInput: (event: Event) => {
      const input = event.currentTarget as HTMLInputElement;
      if(input.dataset.hwJumpTouched === 'true') {if(input.checkValidity()) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid','true');}
    }});
  },
});
export const Pagination = defineComponent({
  name: 'HwPagination', inheritAttrs: false,
  props: {
    page: Number, defaultPage: {type: Number, default: 1}, totalPages: {type: Number, required: true},
    label: String, previousLabel: {type: String, required: true}, nextLabel: {type: String, required: true},
    getPageLabel: {type: Function as PropType<(page: number) => string>, required: true},
    formatPage: {type: Function as PropType<(page: number) => string>, default: String}, siblingCount: {type: Number, default: 1},
    disabled: Boolean, hideOnSinglePage: Boolean,
    getGapLabel: {type: Function as PropType<(start: number, end: number) => string>, required: true},
    jumpLabel: {type: String, required: true}, goLabel: {type: String, required: true},
  },
  emits: {'update:page': (_value: number) => true},
  setup(props, {attrs, emit}) {
    const model = useValue(() => props.page, props.defaultPage, value => emit('update:page', value));
    const root = ref<HTMLElement>(); const total = computed(() => normalizePaginationTotal(props.totalPages)), current = computed(() => normalizePaginationPage(model.value.value, total.value));
    let pendingFocus: number | null = null; let ancestorObserver: MutationObserver | undefined;
    const close = (except?: HTMLDetailsElement) => root.value?.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => {if(details !== except) details.open = false;});
    const blocked = () => props.disabled || !!root.value?.querySelector<HTMLButtonElement>(':scope > [data-hw-page]')?.matches(':disabled');
    const syncInherited = () => {
      const unavailable = blocked();
      root.value?.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
        if(unavailable) {summary.setAttribute('aria-disabled','true');summary.tabIndex = -1;}
        else {summary.removeAttribute('aria-disabled');summary.removeAttribute('tabindex');}
      });
      if(unavailable) close();
    };
    const focusCurrent = () => {if(pendingFocus !== null) {const requested = pendingFocus; pendingFocus = null; if(current.value === requested) root.value?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();}};
    watch([current, total, () => props.disabled, () => props.siblingCount], () => {close(); syncInherited(); focusCurrent();}, {flush: 'post'});
    const outside = (event: Event) => {if(root.value && !root.value.contains(event.target as Node)) close();};
    onMounted(() => {
      const node = root.value; if(!node) return;
      node.ownerDocument.addEventListener('click', outside);
      const Observer = node.ownerDocument.defaultView?.MutationObserver;
      ancestorObserver = Observer ? new Observer(syncInherited) : undefined;
      for(let ancestor=node.parentElement;ancestor;ancestor=ancestor.parentElement) if(ancestor.tagName==='FIELDSET') ancestorObserver?.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
      syncInherited();
    });
    onUpdated(syncInherited);
    onBeforeUnmount(() => {root.value?.ownerDocument.removeEventListener('click', outside);ancestorObserver?.disconnect();});
    const select = (requested: number, gap?: HTMLDetailsElement | null) => {
      if(blocked() || !Number.isFinite(requested)) return;
      const next = normalizePaginationPage(requested, total.value); close();
      if(gap) {gap.querySelector<HTMLElement>('summary')?.focus(); pendingFocus = next !== current.value ? next : null;}
      if(next !== normalizePaginationPage(model.asked(), total.value)) model.set(next);
      void nextTick(focusCurrent);
    };
    const step = (by: number) => select(normalizePaginationPage(model.asked(), total.value) + by);
    const jump = (node: HTMLElement, start: number, end: number) => {
      const input = node.querySelector<HTMLInputElement>('input');
      if(!input || blocked()) return;
      input.dataset.hwJumpTouched = 'true';
      if(input.checkValidity() && Number.isInteger(input.valueAsNumber) && input.valueAsNumber >= start && input.valueAsNumber <= end) {input.removeAttribute('aria-invalid');select(input.valueAsNumber, node.closest('details'));}
      else {input.setAttribute('aria-invalid','true');input.reportValidity();}
    };
    const pageLabel = (page: number) => { const get = needText('Pagination', 'getPageLabel', props.getPageLabel); return get ? optionalText(get(page)) : undefined; };
    const gapLabel = (start: number, end: number) => { const get = needText('Pagination', 'getGapLabel', props.getGapLabel); return get ? optionalText(get(start, end)) : undefined; };
    return () => h('nav', mergeProps({'aria-label': rootLabel('Pagination', props.label, attrs)}, attrs, {ref: root, class: 'hw-pagination', 'data-disabled': props.disabled || undefined, hidden: attrs.hidden || props.hideOnSinglePage && total.value === 1,
      onClickCapture: (event: MouseEvent) => {if(blocked()) {event.preventDefault();event.stopPropagation();syncInherited();}},
      onKeydown: (event: KeyboardEvent) => {
        if(blocked() && ['Enter',' '].includes(event.key)) {event.preventDefault();syncInherited();return;}
        if(event.defaultPrevented || event.key !== 'Escape') return;
        const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
        if(details) {event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus();}
      },
    }), [
      h('button', {class: 'hw-button hw-pagination-arrow', 'data-variant': 'ghost', 'data-hw-previous': '', type: 'button', 'aria-label': needText('Pagination', 'previousLabel', props.previousLabel), disabled: props.disabled, 'aria-disabled': !props.disabled && current.value === 1 ? 'true' : undefined, onClick: () => step(-1)}),
      ...getPaginationItems(current.value, total.value, props.siblingCount).map(item => {
        if(typeof item === 'number') return h('button', {key: item, class: 'hw-button hw-pagination-item', 'data-variant': 'ghost', 'data-hw-page': item, type: 'button', disabled: props.disabled, 'aria-label': pageLabel(item), 'aria-current': current.value === item ? 'page' : undefined, onClick: () => select(item)}, props.formatPage(item));
        if(props.disabled) return h('span', {key: 'gap-' + item.start, class: 'hw-pagination-ellipsis', 'aria-hidden': 'true'}, '…');
        return h('details', {key: 'gap-' + item.start, class: 'hw-pagination-gap', onToggle: (event: Event) => {const details = event.currentTarget as HTMLDetailsElement; if(blocked()) syncInherited();else if(details.open) close(details);}}, [
          h('summary', {class: 'hw-pagination-gap-trigger', 'aria-label': gapLabel(item.start, item.end)}, h('span', {'aria-hidden': 'true'}, '…')),
          h('div', {class: 'hw-pagination-menu'}, item.end - item.start < 100 ?
            Array.from({length: item.end - item.start + 1}, (_, index) => item.start + index).map(page => h('button', {key: page, type: 'button', class: 'hw-button hw-pagination-item', 'data-variant': 'ghost', 'data-hw-page': page, 'aria-label': pageLabel(page), onClick: (event: MouseEvent) => select(page, (event.currentTarget as HTMLElement).closest('details'))}, props.formatPage(page))) :
            h('div', {class: 'hw-pagination-jump', onKeydown: (event: KeyboardEvent) => {if(event.key === 'Enter') {event.preventDefault(); jump(event.currentTarget as HTMLElement, item.start, item.end);}}}, [
              h('label', {class: 'hw-label'}, [needText('Pagination', 'jumpLabel', props.jumpLabel), h(PaginationJumpInput, {start: item.start, end: item.end})]),
              h('button', {type: 'button', class: 'hw-button', 'data-hw-jump-submit': '', onClick: (event: MouseEvent) => jump((event.currentTarget as HTMLElement).parentElement!, item.start, item.end)}, needText('Pagination', 'goLabel', props.goLabel)),
            ])),
        ]);
      }),
      h('button', {class: 'hw-button hw-pagination-arrow', 'data-variant': 'ghost', 'data-hw-next': '', type: 'button', 'aria-label': needText('Pagination', 'nextLabel', props.nextLabel), disabled: props.disabled, 'aria-disabled': !props.disabled && current.value === total.value ? 'true' : undefined, onClick: () => step(1)}),
    ]);
  },
});
