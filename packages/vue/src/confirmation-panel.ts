import { defineComponent, h, mergeProps, ref, useId } from 'vue';
import type { PropType, SlotsType } from 'vue';
import { confirmationIcons, hasText } from '@hawiyah/core/internal';
import type { ConfirmationTone } from '@hawiyah/core';
import { CopyButton } from './copy-button.js';
import { Icon } from './icon.js';
import { controlHandle, headingTag, needText, optionalText } from './shared.js';
import type { PlainSlot } from './shared.js';

export type { ConfirmationTone } from '@hawiyah/core';

/** The outcome of a submission, its reference and what happens next (the default slot). The panel never takes focus by
 * itself: the application calls the exposed focus(), which focuses the heading, after navigation or after the panel replaced the form. */
export const ConfirmationPanel = defineComponent({
  name: 'HwConfirmationPanel', inheritAttrs: false,
  props: {
    /** The outcome in words: heading of the panel and name of its region. */
    title: { type: String, required: true },
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 1 },
    description: String,
    tone: { type: String as PropType<ConfirmationTone>, default: 'success' },
    /** Used together: the label of the reference and the reference itself. */
    referenceLabel: String, reference: String,
    /** `copyLabel` adds a button that copies the reference and then needs the other two. */
    copyLabel: String, copiedMessage: String, failedMessage: String,
  },
  slots: Object as SlotsType<{ default?: PlainSlot; actions?: PlainSlot }>,
  setup(props, { attrs, slots, expose }) {
    const generated = `hw-${useId()}`;
    const root = ref<HTMLElement>(), headingNode = ref<HTMLElement>();
    expose(controlHandle(root, () => headingNode.value));
    return () => {
      const titleId = `${attrs.id ?? generated}-title`;
      const heading = needText('ConfirmationPanel', 'title', props.title);
      const named = hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']);
      const label = hasText(props.reference) ? needText('ConfirmationPanel', 'referenceLabel', props.referenceLabel, 'reference is given') : undefined;
      const value = hasText(props.referenceLabel) ? needText('ConfirmationPanel', 'reference', props.reference, 'referenceLabel is given') : optionalText(props.reference);
      // Without a reference there is no copy button, so its texts are not needed.
      const copyLabel = value && optionalText(props.copyLabel);
      const copiedMessage = copyLabel && needText('ConfirmationPanel', 'copiedMessage', props.copiedMessage, 'copyLabel is given');
      const failedMessage = copyLabel && needText('ConfirmationPanel', 'failedMessage', props.failedMessage, 'copyLabel is given');
      return h('section', mergeProps(attrs, { ref: root, class: 'hw-confirmation', 'data-tone': props.tone, 'aria-labelledby': heading && !named ? titleId : attrs['aria-labelledby'] }), [
        h('span', { class: 'hw-confirmation-icon' }, h(Icon, { name: confirmationIcons[props.tone] })),
        heading && h(headingTag(props.headingLevel, 1), { ref: headingNode, class: 'hw-confirmation-title', id: titleId, tabindex: -1 }, heading),
        hasText(props.description) && h('p', { class: 'hw-confirmation-description' }, props.description),
        value && h('p', { class: 'hw-confirmation-reference' }, [
          ...(label ? [h('span', {}, label), ' '] : []),
          h('bdi', { class: 'hw-confirmation-reference-value' }, value),
          copyLabel && copiedMessage && failedMessage ? h(CopyButton, { text: value, label: copyLabel, copiedMessage, failedMessage }) : undefined,
        ]),
        slots.default && h('div', { class: 'hw-confirmation-content' }, slots.default()),
        slots.actions && h('div', { class: 'hw-confirmation-actions' }, slots.actions()),
      ]);
    };
  },
});
