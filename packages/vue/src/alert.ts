import { defineComponent, h, mergeProps, useId } from 'vue';
import type { PropType } from 'vue';
import { toneIcons } from '@hawiyah/core';
import type { FocusTarget, HeadingLevel, IconName } from '@hawiyah/core';
import { focusAfterRemoval, hasText } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { hasContent, headingTag, listener, listens, needText, optionalText } from './shared.js';
import type { Tone } from './shared.js';

/** Informational messages use status; urgent errors use alert. Override role when static. The alert never removes itself: the
 * application does it when `dismiss` is emitted. */
export const Alert = defineComponent({
  name: 'HwAlert', inheritAttrs: false,
  props: {
    tone: { type: String as PropType<Tone>, default: 'info' },
    variant: String as PropType<'default' | 'outline' | 'minimal'>,
    /** `sm` is for a card, a cell of a table or a notice of one line. */
    size: String as PropType<'sm' | 'md'>,
    /** `page` is a notice at the top of the page, as wide as the page. A title makes it a region with that name; nothing is announced by itself. */
    placement: String as PropType<'inline' | 'page'>,
    /** The slot `title` takes content in place of the text. */
    title: String,
    /** The level of the title, 1 to 6, for a message that belongs to the page. Without it the title is no heading, and in a page notice it has level 2. */
    headingLevel: Number as PropType<HeadingLevel>,
    /** Another packaged icon in the colour of the tone, or `false` for none. */
    icon: { type: [String, Boolean] as PropType<IconName | false>, default: undefined },
    /** A word for the tone, such as "Warning:", that a screen reader hears before the title. Give it when the title does not say it itself. */
    toneLabel: String,
    /** Accessible name of the close button, which is rendered while a `dismiss` listener is bound. */
    closeLabel: String,
    /** What takes the focus when the alert has gone after a press on its close button or on an action: an element, or a function that
     * is asked at that moment. Without it the application places the focus. */
    finalFocus: [Object, Function] as PropType<FocusTarget>,
    onDismiss: listener<[]>(),
  },
  setup(props, { attrs, slots, emit }) {
    const generated = `hw-${useId()}`;
    return () => {
      const page = props.placement === 'page', titleId = `${attrs.id ?? generated}-title`;
      const own = slots.title?.(), title = hasContent(own) ? own : optionalText(props.title), actions = slots.actions?.();
      const named = hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']);
      const role = page ? title || named ? 'region' : undefined : props.tone === 'danger' ? 'alert' : 'status';
      return h('div', mergeProps(attrs, {
        class: 'hw-alert', role: attrs.role ?? role, 'aria-labelledby': page && title && !named ? titleId : attrs['aria-labelledby'], 'data-tone': props.tone,
        'data-variant': props.variant ?? attrs['data-variant'], 'data-size': props.size ?? attrs['data-size'], 'data-placement': props.placement ?? attrs['data-placement'],
        onClickCapture: (event: MouseEvent) => focusAfterRemoval(event.currentTarget as HTMLElement, event, props.finalFocus),
      }), [
        props.icon !== false && h(Icon, { name: props.icon || toneIcons[props.tone], class: 'hw-alert-icon' }),
        h('div', { class: 'hw-alert-content' }, [
          h('div', { class: 'hw-alert-text' }, [
            hasText(props.toneLabel) && h('span', { class: 'hw-sr-only' }, `${props.toneLabel} `),
            title && h(page || props.headingLevel ? headingTag(props.headingLevel, 2) : 'p', { class: 'hw-alert-title', id: titleId }, title),
            slots.default?.(),
          ]),
          hasContent(actions) && h('div', { class: 'hw-alert-actions' }, actions),
        ]),
        listens(props.onDismiss) && h(Button, { variant: 'ghost', class: 'hw-alert-dismiss', 'aria-label': needText('Alert', 'closeLabel', props.closeLabel, 'a dismiss listener is bound'), onClick: () => emit('dismiss') }, () => h(Icon, { name: 'cancel-01', size: 'md' })),
      ]);
    };
  },
});
