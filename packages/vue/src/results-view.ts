import { Comment, defineComponent, Fragment, h, isVNode, mergeProps, onMounted, onUpdated, ref, useId, watch } from 'vue';
import type { PropType } from 'vue';
import { announce, prepareRemovalFocus } from '@hawiyah/core';
import { hasText, prepareAdditionFocus, prepareAnnouncer } from '@hawiyah/core/internal';
import type { Option } from '@hawiyah/core';
import { Alert } from './alert.js';
import { Button } from './button.js';
import { Select } from './select.js';
import { controlHandle, headingTag, listener, listens, needText, useSettings, useValue } from './shared.js';

export type ResultsStatus = 'ready' | 'loading' | 'empty' | 'error';
/** Whether a slot shows something: a v-if that is false leaves a comment. A <slot> with default content decides in the same way. */
const shows = (nodes: unknown): boolean => Array.isArray(nodes) && nodes.some(node => !isVNode(node) || (node.type !== Comment && (node.type !== Fragment || shows(node.children))));
/** The states around a list: loading, none, failed, sorted, paged. The content and the pagination stay mounted in every
 * state and are hidden only while `status` is "empty". The application fetches, sorts and counts. Slots: the content,
 * `toolbar` (controls after the two selects), `empty` (replaces the default empty message) and `pagination`. The exposed
 * `focus()` focuses the heading: call it after a page change. */
export const ResultsView = defineComponent({
  name: 'HwResultsView', inheritAttrs: false,
  props: {
    /** Text of the heading, which names the section unless an aria-label or aria-labelledby does. */
    title: { type: String, required: true },
    /** Level of the heading, 1 to 6. The heading of the empty message is one level below it. */
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 2 },
    status: { type: String as PropType<ResultsStatus>, default: 'ready' },
    /** Status text while `status` is "ready", with the count in it. Required then. */
    resultsMessage: String,
    /** Status text while `status` is "loading", and what a screen reader hears when `loadingMore` begins. Required then. */
    loadingMessage: String,
    /** Heading of the empty message, also announced while `status` is "empty". Required then. */
    emptyTitle: String,
    emptyDescription: String,
    /** Text of the alert while `status` is "error". Required then. */
    errorMessage: String,
    /** Text of the button rendered in the alert while a retry listener is bound. Required then. */
    retryLabel: String,
    /** Visible label of the sort select, which is rendered when `sortOptions` has entries. */
    sortLabel: String,
    sortOptions: { type: Array as PropType<readonly Option[]>, default: () => [] },
    /** Without `sort` and `defaultSort` the first option that is not disabled. */
    sort: String, defaultSort: String,
    /** Visible label of the page size select, which is rendered when `pageSizeOptions` has entries. */
    pageSizeLabel: String,
    pageSizeOptions: { type: Array as PropType<readonly number[]>, default: () => [] },
    /** Text of a page size in the select, for example in Arabic-Indic digits. Else the number in Latin digits. */
    formatPageSize: { type: Function as PropType<(pageSize: number) => string>, default: String },
    /** Without `pageSize` and `defaultPageSize` the first option. */
    pageSize: Number, defaultPageSize: Number,
    onRetry: listener<[]>(),
    /** The content does not show all results yet: while a load-more listener is bound a button stands below it, when `status`
     * is "ready". Use this or a pagination, not both. */
    hasMore: Boolean,
    /** More results are on their way. The button is busy and a press on it does nothing; the results shown stay as they are. */
    loadingMore: Boolean,
    /** Text of the button. Required with `hasMore`. */
    loadMoreLabel: String,
    /** Adds results at the end of the content and counts them in `resultsMessage`. The focus goes to the first new control. */
    onLoadMore: listener<[]>(),
  },
  // Without retry and load-more: Vue does not update a component when only a listener named here is bound or removed.
  emits: { 'update:sort': (_sort: string) => true, 'update:pageSize': (_pageSize: number) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const generated = useId();
    // A value that no option carries shows the first option, also after a form reset.
    const shownSort = (value?: string) => value !== undefined && props.sortOptions.some(option => option.value === value) ? value : props.sortOptions.find(option => !option.disabled)?.value ?? '';
    const shownPageSize = (value?: number) => value !== undefined && props.pageSizeOptions.includes(value) ? value : props.pageSizeOptions[0] ?? 0;
    const sort = useValue(() => props.sort, props.defaultSort ?? shownSort(), value => emit('update:sort', value));
    const pageSize = useValue(() => props.pageSize, props.defaultPageSize ?? shownPageSize(), value => emit('update:pageSize', value));
    const root = ref<HTMLElement>(), heading = ref<HTMLElement>(), content = ref<HTMLElement>();
    expose(controlHandle(root, () => heading.value));
    // A retry usually leads to "loading", which removes the button that has focus; so does a retry that takes the listener away.
    let retried: (() => void) | undefined;
    onUpdated(() => { if (props.status !== 'error' || !listens(props.onRetry)) { retried?.(); retried = undefined; } });
    const report = emit as (event: string) => void;
    const retry = (event: MouseEvent) => {
      retried = prepareRemovalFocus(root.value!, event.currentTarget as HTMLElement, { item: ':scope > .hw-alert', control: 'button', fallback: heading.value });
      report('retry');
    };
    const settings = useSettings(), hasMore = () => props.status === 'ready' && props.hasMore && listens(props.onLoadMore);
    const loadMore = (event: MouseEvent) => {
      if (props.loadingMore) return;
      prepareAdditionFocus(root.value!, event.currentTarget as HTMLElement, { content: content.value!, scroll: event.detail === 0, item: ':scope > .hw-results-more', control: 'button', fallback: heading.value });
      report('loadMore');
    };
    // Heard only: the ring in the button shows it, and the status keeps the count.
    const moreMessage = () => hasMore() && props.loadingMore ? needText('ResultsView', 'loadingMessage', props.loadingMessage, 'loadingMore is true', settings) : undefined;
    const say = () => { const message = moreMessage(); if (hasMore()) prepareAnnouncer(); if (message) announce(message); };
    onMounted(say); watch([hasMore, moreMessage], say, { flush: 'post' });
    return () => {
      const id = String(attrs.id ?? `hw-results-${generated}`), { status } = props;
      const title = needText('ResultsView', 'title', props.title), named = hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']);
      const emptyName = status === 'empty' ? needText('ResultsView', 'emptyTitle', props.emptyTitle, 'status is "empty"') : undefined;
      const message = status === 'ready' ? needText('ResultsView', 'resultsMessage', props.resultsMessage, 'status is "ready"') : status === 'loading' ? needText('ResultsView', 'loadingMessage', props.loadingMessage, 'status is "loading"') : emptyName;
      const sortName = props.sortOptions.length ? needText('ResultsView', 'sortLabel', props.sortLabel, 'sortOptions is given') : undefined;
      const pageSizeName = props.pageSizeOptions.length ? needText('ResultsView', 'pageSizeLabel', props.pageSizeLabel, 'pageSizeOptions is given') : undefined;
      const own = status === 'empty' ? slots.empty?.() : undefined;
      return h('section', mergeProps(attrs, { ref: root, class: 'hw-results', 'data-status': status, 'aria-labelledby': attrs['aria-labelledby'] ?? (named || !title ? undefined : `${id}-title`) }), [
        h('div', { class: 'hw-results-header hw-toolbar' }, [
          title && h(headingTag(props.headingLevel, 2), { ref: heading, class: 'hw-results-title', id: `${id}-title`, tabindex: -1 }, title),
          // The alert announces an error itself.
          h('p', { class: 'hw-results-status', role: 'status' }, message),
          (sortName || pageSizeName || slots.toolbar) && h('div', { class: 'hw-results-controls' }, [
            sortName && h('div', { class: 'hw-results-control' }, h(Select, { id: `${id}-sort`, label: sortName, options: props.sortOptions, modelValue: shownSort(sort.value.value), defaultValue: shownSort(props.defaultSort), 'onUpdate:modelValue': (value: string) => sort.set(value) })),
            pageSizeName && h('div', { class: 'hw-results-control' }, h(Select, { id: `${id}-page-size`, label: pageSizeName, options: props.pageSizeOptions.map(size => ({ value: String(size), label: props.formatPageSize(size) })), modelValue: String(shownPageSize(pageSize.value.value)), defaultValue: String(shownPageSize(props.defaultPageSize)), 'onUpdate:modelValue': (value: string) => pageSize.set(Number(value)) })),
            slots.toolbar?.(),
          ]),
        ]),
        status === 'error' ? h(Alert, { key: 'alert', tone: 'danger' }, () => [
          h('p', needText('ResultsView', 'errorMessage', props.errorMessage, 'status is "error"')),
          listens(props.onRetry) && h(Button, { variant: 'secondary', onClick: retry }, () => needText('ResultsView', 'retryLabel', props.retryLabel, 'a retry listener is bound')),
        ]) : null,
        status === 'empty' ? shows(own) ? own : h('div', { key: 'empty', class: 'hw-empty' }, [emptyName && h(headingTag(props.headingLevel, 2, 1), emptyName), props.emptyDescription && h('p', props.emptyDescription)]) : null,
        h('div', { key: 'content', ref: content, class: 'hw-results-content', 'aria-busy': status === 'loading' || undefined, hidden: status === 'empty' }, slots.default?.()),
        hasMore() ? h('div', { key: 'more', class: 'hw-results-more' }, h(Button, { variant: 'secondary', 'aria-busy': props.loadingMore || undefined, 'aria-disabled': props.loadingMore || undefined, onClick: loadMore }, () => needText('ResultsView', 'loadMoreLabel', props.loadMoreLabel, 'hasMore is true'))) : null,
        slots.pagination && h('div', { key: 'pagination', class: 'hw-results-pagination', hidden: status === 'empty' }, slots.pagination()),
      ]);
    };
  },
});
