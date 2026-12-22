import { computed, defineComponent, h, inject, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watch } from 'vue';
import { getPaginationItems, observeFieldValue, type FieldValueObserver } from '@hawiyah/core';
import { createAccordionMotion, normalizePaginationPage, normalizePaginationTotal } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import type { AccordionMotion } from '@hawiyah/core/internal';
import type { PropType, VNodeChild } from 'vue';
import { Button } from './forms.js';
import { headingTag, listener, listens, needText, optionalText, rootLabel, stepperOwner, useValue } from './shared.js';

export interface AccordionItem { value: string; title: string; content?: VNodeChild; /** Initially open; read only when neither `expanded` nor `defaultExpanded` is given. */ open?: boolean }
const AccordionDetail = defineComponent({
  props: { title: { type: String, required: true }, open: Boolean, name: String },
  emits: { change: (_open?: boolean) => true },
  setup(props, { slots, emit }) {
    const details = ref<HTMLDetailsElement>();
    const content = ref<HTMLElement>();
    const initialOpen = props.open;
    let motion: AccordionMotion | undefined;
    const change = (next?: boolean) => emit('change', next);
    const setupMotion = () => {
      motion?.destroy();
      if (props.name) details.value!.setAttribute('name', props.name); else details.value!.removeAttribute('name');
      motion = createAccordionMotion(details.value!, content.value!, change);
      motion.setOpen(props.open, true);
    };
    onMounted(setupMotion);
    watch(() => props.name, () => { if (details.value) setupMotion(); }, { flush: 'post' });
    watch(() => props.open, next => motion?.setOpen(next), { flush: 'post' });
    onBeforeUnmount(() => motion?.destroy());
    return () => h('details', { ref: details, class: 'hw-accordion-item', name: props.name, open: initialOpen, onToggle: () => motion?.nativeToggle() }, [
      // A link, button or form control inside a rich title acts on its own and does not toggle the item.
      h('summary', { class: 'hw-accordion-trigger', onClick: (event: MouseEvent) => { if ((event.target as Element).closest('a,button,input,select,textarea')) return; event.preventDefault(); change(); } }, slots.title?.() ?? props.title),
      h('div', { ref: content, class: 'hw-accordion-content' }, slots.default?.()),
    ]);
  },
});
export const Accordion = defineComponent({
  name: 'HwAccordion', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly AccordionItem[]>, required: true },
    /** At most one item is open: opening one reports `[value]` once. */
    exclusive: Boolean,
    /** Values of the open items. */
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: Array as PropType<readonly string[]>,
  },
  emits: { 'update:expanded': (_value: string[]) => true },
  setup(props, { attrs, slots, emit }) {
    const group = `hw-${useId()}`;
    const model = useValue<readonly string[] | undefined>(() => props.expanded, props.defaultExpanded, value => emit('update:expanded', [...value!]));
    // Until an item is toggled, the items with `open` are open, also those that arrive later.
    const shown = (held: readonly string[] | undefined) => { const values = held ?? props.items.filter(item => item.open).map(item => item.value); return props.exclusive ? values.slice(0, 1) : values; };
    const current = computed(() => shown(model.value.value));
    // Without `open` the item is toggled. A peer that closes because another item opened asks for a state that is already
    // held: one change, one report.
    const request = (value: string, open?: boolean) => {
      const values = shown(model.asked()), opened = values.includes(value);
      if (open !== opened) model.set(opened ? values.filter(other => other !== value) : props.exclusive ? [value] : [...values, value]);
    };
    return () => h('div', mergeProps(attrs, { class: 'hw-accordion' }), props.items.map((item, index) => h(AccordionDetail, { key: item.value, title: item.title, name: props.exclusive ? group : undefined, open: current.value.includes(item.value), onChange: (next?: boolean) => request(item.value, next) }, { default: () => slots.content?.({ item, index }) ?? item.content, ...(slots.title ? { title: () => slots.title!({ item, index }) } : {}) })));
  },
});
export const Card = defineComponent({
  name: 'HwCard', inheritAttrs: false,
  props: { variant: String as PropType<'default' | 'flat' | 'elevated' | 'outlined' | 'ghost'>, href: String, disabled: Boolean },
  setup(props, { attrs, slots }) { return () => {
    const action = props.href !== undefined;
    const { onClick, ...rest } = attrs;
    return h(action ? 'a' : 'article', mergeProps(rest, {
      class: ['hw-card', action && 'hw-card-action'],
      'data-variant': props.variant ?? attrs['data-variant'], 'data-disabled': props.disabled || undefined,
      ...(action ? { href: props.disabled ? undefined : props.href, role: props.disabled ? 'link' : attrs.role, 'aria-disabled': props.disabled || undefined, tabindex: props.disabled ? -1 : attrs.tabindex } : {}),
      onClick: (event: MouseEvent) => {
        if (props.disabled) { event.preventDefault(); event.stopPropagation(); return; }
        for (const handler of Array.isArray(onClick) ? onClick : [onClick]) if (typeof handler === 'function') handler(event);
      },
    }), [slots.header && h('header', { class: 'hw-card-header' }, slots.header()), h('div', { class: 'hw-card-body' }, slots.default?.()), slots.footer && h('footer', { class: 'hw-card-footer' }, slots.footer())]);
  }; },
});
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export const Badge = defineComponent({
  name: 'HwBadge', inheritAttrs: false, props: { tone: { type: String as PropType<Tone>, default: 'neutral' }, variant: String as PropType<'soft' | 'outline' | 'dot'> },
  setup(props, { attrs, slots }) { return () => h('span', mergeProps(attrs, { class: 'hw-badge', 'data-tone': props.tone, 'data-variant': props.variant ?? attrs['data-variant'] }), slots.default?.()); },
});
export const Alert = defineComponent({
  name: 'HwAlert', inheritAttrs: false, props: { tone: { type: String as PropType<Tone>, default: 'info' }, title: String, variant: String as PropType<'default' | 'outline' | 'minimal'>, closeLabel: String, onDismiss: listener<[]>() },
  setup(props, { attrs, slots, emit }) { return () => h('div', mergeProps({ role: props.tone === 'danger' ? 'alert' : 'status' }, attrs, { class: 'hw-alert', 'data-tone': props.tone, 'data-variant': props.variant ?? attrs['data-variant'] }), [
    h('div', { class: 'hw-alert-content' }, [props.title && h('strong', {}, props.title), slots.default?.()]),
    // The alert never removes itself: the application removes it and places focus.
    listens(props.onDismiss) && h(Button, { variant: 'ghost', class: 'hw-alert-dismiss', 'aria-label': needText('Alert', 'closeLabel', props.closeLabel, 'a dismiss listener is bound'), onClick: () => emit('dismiss') }, () => h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' })),
  ]); },
});
export interface TableColumn { key: string; label: string; cell?: (row: Record<string, unknown>, index: number) => VNodeChild; rowHeader?: boolean }
export const Table = defineComponent({
  name: 'HwTable', inheritAttrs: false,
  props: { columns: Array as PropType<readonly TableColumn[]>, rows: { type: Array as PropType<readonly Record<string, unknown>[]>, default: () => [] }, caption: String, variant: String as PropType<'default' | 'striped' | 'bordered'>, size: String as PropType<'sm' | 'md' | 'lg'>, emptyMessage: String, wrapperProps: Object as PropType<Record<string, unknown>>, rowKey: Function as PropType<(row: Record<string, unknown>, index: number) => string | number> },
  setup(props, { attrs, slots }) { const captionId = useId(); return () => { const emptyMessage = props.columns ? needText('Table', 'emptyMessage', props.emptyMessage, 'columns is given') : undefined; return h('div', mergeProps({ class: 'hw-table-wrap', tabindex: 0, role: props.caption ? 'region' : undefined, 'aria-labelledby': props.caption ? captionId : undefined }, props.wrapperProps ?? {}), [h('table', mergeProps(attrs, { class: 'hw-table', 'data-variant': props.variant ?? attrs['data-variant'], 'data-size': props.size ?? attrs['data-size'] }), [
    props.caption && h('caption', {id: captionId}, props.caption),
    props.columns ? [h('thead', {}, [h('tr', {}, props.columns.map(column => h('th', { key: column.key, scope: 'col' }, column.label)))]), h('tbody', {}, props.rows.length ? props.rows.map((row, index) => h('tr', { key: props.rowKey?.(row, index) ?? index }, props.columns!.map(column => h(column.rowHeader ? 'th' : 'td', { key: column.key, scope: column.rowHeader ? 'row' : undefined }, slots[`cell-${column.key}`]?.({ row, index, column }) ?? column.cell?.(row, index) ?? String(row[column.key] ?? ''))))) : h('tr', {}, h('td', {colspan: props.columns.length || 1}, emptyMessage)))] : slots.default?.(),
  ])]); }; },
});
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
export interface BreadcrumbItem { label: string; href?: string; current?: boolean; disabled?: boolean }
export const Breadcrumb = defineComponent({
  name: 'HwBreadcrumb', inheritAttrs: false, props: { items: { type: Array as PropType<readonly BreadcrumbItem[]>, required: true }, label: String },
  setup(props, { attrs }) { return () => {
    // One current item: the first flagged `current`, else the last. It is text, never a link.
    const flagged = props.items.findIndex(item => item.current);
    const currentIndex = flagged === -1 ? props.items.length - 1 : flagged;
    return h('nav', mergeProps({ 'aria-label': rootLabel('Breadcrumb', props.label, attrs) }, attrs, { class: 'hw-breadcrumb' }), [h('ol', {}, props.items.map((item, index) => h('li', { key: index }, [index === currentIndex
      ? h('span', { 'aria-current': 'page' }, item.label)
      : h(item.href && !item.disabled ? 'a' : 'span', { href: item.disabled ? undefined : item.href, role: item.disabled ? 'link' : undefined, 'aria-disabled': item.disabled || undefined }, item.label)])))]);
  }; },
});
export const Progress = defineComponent({
  name: 'HwProgress', inheritAttrs: false, props: { label: String, value: Number, max: { type: Number, default: 100 }, size: String as PropType<'sm' | 'lg'> },
  setup(props, { attrs }) { return () => h('progress', mergeProps(attrs, { class: 'hw-progress', 'aria-label': rootLabel('Progress', props.label, attrs), 'data-size': props.size ?? attrs['data-size'], value: props.value, max: props.max })); },
});
export const Skeleton = defineComponent({
  name: 'HwSkeleton', inheritAttrs: false, props: { variant: String as PropType<'text' | 'circle'> },
  setup(props, { attrs }) { return () => h('span', mergeProps(attrs, { class: 'hw-skeleton', 'aria-hidden': 'true', 'data-variant': props.variant ?? attrs['data-variant'] })); },
});
export const Spinner = defineComponent({
  name: 'HwSpinner', inheritAttrs: false, props: { label: String, size: String as PropType<'sm' | 'lg'> },
  setup(props, { attrs }) { return () => {
    // An application name or aria-hidden (a decorative spinner beside visible text) makes label optional.
    const decorative = String(attrs['aria-hidden']) === 'true';
    const named = !!optionalText(attrs['aria-label']) || !!optionalText(attrs['aria-labelledby']);
    const name = decorative || named ? optionalText(props.label) : needText('Spinner', 'label', props.label);
    return h('span', mergeProps(attrs, { class: 'hw-spinner', role: 'status', 'data-size': props.size ?? attrs['data-size'] }), name ? [h('span', { class: 'hw-sr-only' }, name)] : undefined);
  }; },
});
export const Avatar = defineComponent({
  name: 'HwAvatar', inheritAttrs: false, props: { name: { type: String, required: true }, src: String, initials: String, size: String as PropType<'sm' | 'md' | 'lg' | 'xl' | '40' | '64' | '80' | '120'>, variant: String as PropType<'circle' | 'square'> },
  setup(props, { attrs }) {
    const imageFailed = ref(false); watch(() => props.src, () => {imageFailed.value = false;}, {flush: 'sync'});
    return () => {const visible = !!props.src && !imageFailed.value; const src = props.src;
      return h('span', mergeProps(attrs, { class: 'hw-avatar', 'data-size': props.size ?? attrs['data-size'], 'data-variant': props.variant ?? attrs['data-variant'], role: visible ? undefined : 'img', 'aria-label': visible ? undefined : props.name }), visible ? [h('img', { key: src, src, alt: props.name, onError: () => {if(props.src === src) imageFailed.value = true;} })] : h('span', {'aria-hidden': 'true'}, props.initials ?? props.name.trim().split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('')));
    };
  },
});
export const Divider = defineComponent({
  name: 'HwDivider', inheritAttrs: false,
  props: {
    tone: String as PropType<'neutral' | 'primary' | 'gold' | 'tertiary'>,
    orientation: String as PropType<'horizontal' | 'vertical'>,
  },
  setup(props, { attrs }) {
    return () => h('hr', mergeProps({ 'data-tone': props.tone, 'aria-orientation': props.orientation }, attrs, { class: 'hw-divider' }));
  },
});
export interface StepItem { value: string; label: string; description?: string; status?: 'complete' | 'current' | 'upcoming' }
export const Stepper = defineComponent({
  name: 'HwStepper', inheritAttrs: false, props: { items: { type: Array as PropType<readonly StepItem[]>, required: true }, current: String, activeIndex: Number, label: String, completeLabel: { type: String, required: true }, upcomingLabel: { type: String, required: true } },
  setup(props, { attrs }) { const owner = inject(stepperOwner, 'Stepper'); return () => h('ol', mergeProps({ 'aria-label': rootLabel(owner, props.label, attrs) }, attrs, { class: 'hw-stepper' }), props.items.map((item, index) => {
    const requested = props.activeIndex ?? props.items.findIndex(step => step.value === props.current);
    const current = Number.isInteger(requested) && requested >= -1 && requested <= props.items.length ? requested : -1;
    const status = item.status ?? (index === current ? 'current' : index < current ? 'complete' : 'upcoming');
    // Text equivalent of the state; the current step is announced by aria-current.
    const stateText = status === 'complete' ? needText(owner, 'completeLabel', props.completeLabel) : status === 'upcoming' ? needText(owner, 'upcomingLabel', props.upcomingLabel) : undefined;
    return h('li', { key: item.value, class: 'hw-step', 'data-state': status, 'aria-current': status === 'current' ? 'step' : undefined }, [h('span', {}, item.label), stateText && h('span', { class: 'hw-sr-only', 'data-hw-step-status': '' }, stateText), item.description && h('p', { class: 'hw-hint' }, item.description)]);
  })); },
});
export const EmptyState = defineComponent({
  name: 'HwEmptyState', inheritAttrs: false, props: { title: { type: String, required: true }, description: String, headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 } },
  setup(props, { attrs, slots }) { return () => h('div', mergeProps(attrs, { class: 'hw-empty' }), [slots.icon && h('span', { class: 'hw-empty-icon', 'aria-hidden': 'true' }, slots.icon()), h(headingTag(props.headingLevel, 3), {}, props.title), props.description && h('p', {}, props.description), slots.default?.(), slots.action?.()]); },
});
