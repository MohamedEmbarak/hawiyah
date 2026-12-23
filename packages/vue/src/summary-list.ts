import { defineComponent, h, mergeProps, onUpdated, useId } from 'vue';
import type { PropType, Slot, SlotsType } from 'vue';
import { checkDistinctName, checkLabelInName, getSummaryListActions, hasText, prepareSummaryListFocus } from '@hawiyah/core/internal';
import type { SummaryListAction, SummaryListActionEvent, SummaryListItem } from '@hawiyah/core';
import { headingTag, listener, listens, needText, textOf } from './shared.js';
import type { PlainSlot } from './shared.js';

export type { SummaryListAction, SummaryListActionEvent, SummaryListItem } from '@hawiyah/core';

/** The answers a reader checks before submitting, each with the links or buttons that change it. The #item slot shows
 * the value of every item that has one; its content is not wrapped in bdi. */
export const SummaryList = defineComponent({
  name: 'HwSummaryList', inheritAttrs: false,
  props: {
    /** `id` keys the row, so two items may not share one. */
    items: { type: Array as PropType<readonly SummaryListItem[]>, required: true },
    /** Text in place of an answer that has no value. */
    missingMessage: String,
    /** The full accessible name of an action; it contains the visible label and names the row. Required when an item has actions. */
    getActionLabel: [String, Function] as PropType<string | ((action: SummaryListAction, item: SummaryListItem) => string)>,
    // An action without href is a button that is rendered only while @action is bound. When the application removes the row in response,
    // focus moves to the same action of the next row, else of the previous one, else to the list.
    onAction: listener<[event: SummaryListActionEvent]>(),
  },
  slots: Object as SlotsType<{ item?: Slot<{ item: SummaryListItem; index: number }> }>,
  setup(props, { attrs, slots, emit }) {
    let restoreFocus: (() => void) | undefined;
    onUpdated(() => restoreFocus?.());
    const names = new Map<string, unknown>();
    const actionName = (action: SummaryListAction, item: SummaryListItem) => {
      const name = textOf('SummaryList', 'getActionLabel', props.getActionLabel, [action, item], 'an item has actions');
      if (name) { checkLabelInName('SummaryList', 'getActionLabel', action.label, name); checkDistinctName('SummaryList', 'getActionLabel', names, item.id, name); }
      return name;
    };
    return () => (names.clear(), h('dl', mergeProps(attrs, { class: 'hw-summary-list', tabindex: attrs.tabindex ?? (listens(props.onAction) ? -1 : undefined) }), props.items.map((item, index) => {
      const actions = getSummaryListActions(item.actions, listens(props.onAction));
      return h('div', { key: item.id, class: 'hw-summary-row' }, [
        h('dt', { class: 'hw-summary-term' }, item.term),
        hasText(item.value)
          ? h('dd', { class: 'hw-summary-value' }, slots.item?.({ item, index }) ?? [h('bdi', {}, item.value)])
          : h('dd', { class: 'hw-summary-value', 'data-missing': 'true' }, needText('SummaryList', 'missingMessage', props.missingMessage, 'an item has no value')),
        actions.length > 0 && h('dd', { class: 'hw-summary-actions' }, actions.map(action => action.href != null
          ? h('a', { key: action.value, class: 'hw-link', href: action.href, 'aria-label': actionName(action, item) }, action.label)
          : h('button', { key: action.value, type: 'button', class: 'hw-button', 'data-variant': 'link', 'data-hw-action': action.value, 'aria-label': actionName(action, item), onClick: (event: MouseEvent) => { restoreFocus = prepareSummaryListFocus(event.currentTarget as HTMLElement); emit('action', { item: item.id, action: action.value }); } }, action.label))),
      ]);
    })));
  },
});

/** Groups the answers of one step under a heading. An aria-label or aria-labelledby replaces the reference to the heading. */
export const SummaryCard = defineComponent({
  name: 'HwSummaryCard', inheritAttrs: false,
  props: {
    /** Heading of the card and name of its region. */
    title: { type: String, required: true },
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  slots: Object as SlotsType<{ actions?: PlainSlot; default?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`;
    return () => {
      const titleId = `${attrs.id ?? generated}-title`;
      const heading = needText('SummaryCard', 'title', props.title);
      const named = hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']);
      return h('section', mergeProps(attrs, { class: 'hw-card hw-summary-card', 'aria-labelledby': heading && !named ? titleId : attrs['aria-labelledby'] }), [
        (heading || slots.actions) && h('div', { class: 'hw-summary-card-header' }, [
          heading && h(headingTag(props.headingLevel, 3), { class: 'hw-summary-card-title', id: titleId }, heading),
          slots.actions && h('div', { class: 'hw-summary-card-actions' }, slots.actions()),
        ]),
        slots.default?.(),
      ]);
    };
  },
});
