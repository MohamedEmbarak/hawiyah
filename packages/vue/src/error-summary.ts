import { computed, defineComponent, h, mergeProps, onMounted, ref, useId, watch } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { focusErrorTarget, type ErrorSummaryItem, type HeadingLevel } from '@hawiyah/core';
import { cancelMissingErrorLink, focusErrorSummary, getErrorSummaryEntries, getFragmentHref, hasText } from '@hawiyah/core/internal';
import { headingTag, needText, useFragmentLinks } from './shared.js';
import type { PlainSlot } from './shared.js';

/** Lists what is wrong in a form and leads to each field. The application builds `items` and empties it. The default
 * slot is shown between the title and the list. Nothing is rendered while `items` is empty. */
export const ErrorSummary = defineComponent({
  name: 'HwErrorSummary',
  inheritAttrs: false,
  props: {
    /** Heading and accessible name of the summary. */
    title: { type: String, required: true },
    /** One link per error. */
    items: { type: Array as PropType<readonly ErrorSummaryItem[]>, required: true },
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    /** Moves focus to the summary when `items` goes from none to some. */
    autoFocus: { type: Boolean, default: true },
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, expose }) {
    const generated = `hw-${useId()}`;
    const root = ref<HTMLElement>();
    const list = ref<HTMLElement>();
    const shown = computed(() => getErrorSummaryEntries(props.items.filter(item => needText('ErrorSummary', 'message', item.message))));
    /** `focus` serves a repeated failed submission with the same errors. Shows the summary from its title on. */
    const handle = { element: root, focus: (options?: FocusOptions) => { if (root.value) focusErrorSummary(root.value, options); } };
    const appear = () => { if (props.autoFocus && shown.value.length) handle.focus(); };
    onMounted(appear);
    watch(() => shown.value.length > 0, appear, { flush: 'post' });
    useFragmentLinks(() => [...list.value?.querySelectorAll('a') ?? []], () => ({ navigate: (_id, element) => focusErrorTarget(element) }));
    expose(handle);
    return () => {
      const title = needText('ErrorSummary', 'title', props.title);
      if (!shown.value.length) return null;
      const titleId = `${attrs.id ?? generated}-title`;
      const labelledBy = hasText(attrs['aria-labelledby']) ? attrs['aria-labelledby'] : title && !hasText(attrs['aria-label']) ? titleId : undefined;
      return h('div', mergeProps({ role: 'group', tabindex: -1 }, attrs, { ref: root, class: 'hw-error-summary', 'aria-labelledby': labelledBy }), [
        title ? h(headingTag(props.headingLevel, 2), { class: 'hw-error-summary-title', id: titleId }, title) : null,
        slots.default?.(),
        // The listener runs after the one of bindFragmentLink on the link itself.
        h('ul', { ref: list, class: 'hw-error-summary-list', onClick: cancelMissingErrorLink }, shown.value.map(item => h('li', { key: item.key }, [h('a', { class: 'hw-link', href: getFragmentHref(item.fieldId) }, item.message)]))),
      ]);
    };
  },
});
