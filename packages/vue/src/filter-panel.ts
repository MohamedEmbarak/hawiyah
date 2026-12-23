import { defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue';
import type { PropType, SlotsType } from 'vue';
import type { AppliedFilterItem } from '@hawiyah/core';
import { closeFilterPanel, hasText, observeFilterPanel, prepareAppliedFilterFocus, prepareFilterClearFocus } from '@hawiyah/core/internal';
import { Chip } from './chip.js';
import { Button } from './button.js';
import { controlHandle, listener, listens, needText, rootLabel, textOf, useValue } from './shared.js';
import type { PlainSlot } from './shared.js';

export type { AppliedFilterItem } from '@hawiyah/core';

/** A native form around the filters of a list. It must not be placed inside another form. The application supplies the
 * controls in the default slot and does the filtering. While an `apply` listener is bound it receives the data of the
 * submitted form and the native submission is prevented. `clear` clears nothing by itself: the defaults of the form may
 * be filters that are applied already, so the application resets its own state. */
export const FilterPanel = defineComponent({
  name: 'HwFilterPanel', inheritAttrs: false,
  props: {
    /** Name of the form, unless an aria-label or aria-labelledby names it. */
    label: String,
    /** Text of the toggle, shown below 48rem. */
    filterLabel: String,
    /** Text shown in the toggle while activeCount is above 0. Required then. */
    getActiveMessage: [String, Function] as PropType<string | ((count: number) => string)>,
    activeCount: { type: Number, default: 0 },
    /** Text of the submit button. */
    applyLabel: String,
    /** Text of the clear button, which is rendered while a clear listener is bound. Required then. */
    clearLabel: String,
    /** Address of the native submission, used while no apply listener is bound. */
    action: String,
    method: { type: String as PropType<'get' | 'post'>, default: 'get' },
    /** Whether the content shows below 48rem. From 48rem it always shows. */
    open: { type: Boolean, default: undefined }, defaultOpen: Boolean,
    onApply: listener<[data: FormData]>(), onClear: listener<[]>(),
  },
  // Without apply and clear: Vue does not update a component when only a listener named here is bound or removed.
  emits: { 'update:open': (_open: boolean) => true },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit }) {
    const act = emit as (event: string, ...values: unknown[]) => void;
    const generated = useId();
    const { value: open, set: setOpen } = useValue(() => props.open, props.defaultOpen, next => emit('update:open', next));
    const submit = (event: Event) => {
      const form = event.currentTarget as HTMLFormElement;
      if (!listens(props.onApply) || event.target !== form || event.defaultPrevented) return;
      event.preventDefault();
      const data = new FormData(form);
      closeFilterPanel(form, () => setOpen(false));
      act('apply', data);
    };
    let cleared: (() => void) | undefined;
    onUpdated(() => { if (!listens(props.onClear)) { cleared?.(); cleared = undefined; } });
    const clear = (event: MouseEvent) => { cleared = prepareFilterClearFocus(event.currentTarget as HTMLElement); act('clear'); };
    // Written before the render, also for a submission from script: the browser looks for a control it can focus as soon as
    // the event has been dispatched, and Safari finds none in what has just been opened until the layout has been read.
    // When the application keeps its value, the element shows that value again.
    const root = ref<HTMLFormElement>();
    const reveal = () => {
      const form = root.value;
      if (!form || form.dataset.open === 'true') return;
      form.dataset.open = 'true'; form.getBoundingClientRect(); setOpen(true);
      void nextTick(() => { form.dataset.open = String(open.value); });
    };
    // The window became narrower while a control of a closed panel had focus.
    let observer: ReturnType<typeof observeFilterPanel> | undefined;
    onMounted(() => { if (root.value) observer = observeFilterPanel(root.value, reveal); });
    onBeforeUnmount(() => observer?.destroy());
    return () => {
      const contentId = `${attrs.id ?? `hw-filter-panel-${generated}`}-content`;
      const active = props.activeCount > 0 ? textOf('FilterPanel', 'getActiveMessage', props.getActiveMessage, [props.activeCount], 'activeCount is above 0') : undefined;
      return h('form', mergeProps(attrs, { ref: root, class: 'hw-filter-panel', action: props.action, method: props.method, 'aria-label': rootLabel('FilterPanel', props.label, attrs), 'data-open': String(open.value), onSubmit: submit, onInvalidCapture: reveal }), [
        h(Button, { variant: 'outline', class: 'hw-filter-panel-toggle', 'aria-expanded': open.value, 'aria-controls': contentId, onClick: () => setOpen(!open.value) }, () => [
          h('span', { class: 'hw-icon', 'data-icon': 'filter-horizontal', 'aria-hidden': 'true' }), needText('FilterPanel', 'filterLabel', props.filterLabel),
          active && [' ', h('span', { class: 'hw-filter-panel-count' }, active)],
        ]),
        h('div', { class: 'hw-filter-panel-content', id: contentId }, [
          slots.default?.(),
          h('div', { class: 'hw-filter-panel-actions' }, [
            h(Button, { type: 'submit' }, () => needText('FilterPanel', 'applyLabel', props.applyLabel)),
            listens(props.onClear) && h(Button, { variant: 'ghost', onClick: clear }, () => needText('FilterPanel', 'clearLabel', props.clearLabel, 'a clear listener is bound')),
          ]),
        ]),
      ]);
    };
  },
});

/** A native disclosure around the controls of one filter: a group that `label` names, unless an aria-label or
 * aria-labelledby does. It opens when the browser reports an invalid control inside it. */
export const FilterGroup = defineComponent({
  name: 'HwFilterGroup', inheritAttrs: false,
  props: {
    /** Text of the summary. */
    label: { type: String, required: true },
    open: { type: Boolean, default: undefined }, defaultOpen: { type: Boolean, default: true },
  },
  emits: { 'update:open': (_open: boolean) => true },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit, expose }) {
    const generated = useId(), element = ref<HTMLDetailsElement>();
    expose(controlHandle(element, details => details.querySelector<HTMLElement>(':scope > summary')));
    const { value: open, set: setOpen } = useValue(() => props.open, props.defaultOpen, next => emit('update:open', next));
    // The browser opens details by itself (find in page). When the application keeps its value, the element shows that value again.
    const toggled = (event: Event) => {
      const details = event.currentTarget as HTMLDetailsElement;
      if (details.open === open.value) return;
      setOpen(details.open);
      void nextTick(() => { if (details.open !== open.value) details.open = open.value; });
    };
    // Opened, and the layout read, before the render, as in FilterPanel.
    const reveal = (event: Event) => {
      const details = event.currentTarget as HTMLDetailsElement;
      if (!details.open) { details.open = true; details.getBoundingClientRect(); toggled(event); }
    };
    return () => {
      const labelId = `${attrs.id ?? `hw-filter-group-${generated}`}-label`;
      return h('details', mergeProps(attrs, { ref: element, class: 'hw-filter-group', 'aria-labelledby': attrs['aria-labelledby'] ?? (hasText(attrs['aria-label']) ? undefined : labelId), open: open.value, onToggle: toggled, onInvalidCapture: reveal }), [
        h('summary', { class: 'hw-filter-group-summary', id: labelId, onClick: (event: MouseEvent) => { event.preventDefault(); setOpen(!open.value); } }, needText('FilterGroup', 'label', props.label)),
        h('div', { class: 'hw-filter-group-content' }, slots.default?.()),
      ]);
    };
  },
});

/** The filters in use, as chips; nothing is rendered without items. The application removes the item. When that removes the
 * button that had focus, focus goes to the next chip, else the previous one, else the toggle of the nearest FilterPanel
 * while it is displayed, else the first control of that panel. */
export const AppliedFilters = defineComponent({
  name: 'HwAppliedFilters', inheritAttrs: false,
  props: {
    /** Name of the group, unless an aria-label or aria-labelledby names it. */
    label: String,
    items: { type: Array as PropType<readonly AppliedFilterItem[]>, required: true },
    /** Accessible name of the remove button of a chip, which is rendered while a remove listener is bound. Required then. */
    getRemoveLabel: [String, Function] as PropType<string | ((item: AppliedFilterItem) => string)>,
    onRemove: listener<[id: string]>(),
  },
  setup(props, { attrs, emit }) {
    const root = ref<HTMLElement>();
    let pending: { id: string; focus: () => void } | undefined;
    onUpdated(() => {
      const removal = pending;
      if (removal && !props.items.some(item => item.id === removal.id)) { pending = undefined; removal.focus(); }
    });
    // The application may remove the whole list with its last item.
    onUnmounted(() => pending?.focus());
    return () => {
      if (!props.items.length) return null;
      const removable = listens(props.onRemove);
      return h('div', mergeProps(attrs, { ref: root, class: 'hw-applied-filters', role: 'group', 'aria-label': rootLabel('AppliedFilters', props.label, attrs) }), [
        h('ul', { role: 'list' }, props.items.map(item => h('li', { key: item.id }, h(Chip, removable ? {
          removeLabel: textOf('AppliedFilters', 'getRemoveLabel', props.getRemoveLabel, [item], 'a remove listener is bound'),
          onRemove: () => { if (root.value) pending = { id: item.id, focus: prepareAppliedFilterFocus(root.value) }; emit('remove', item.id); },
        } : {}, () => item.label)))),
      ]);
    };
  },
});
