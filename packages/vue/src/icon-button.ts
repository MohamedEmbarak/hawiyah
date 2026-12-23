import { defineComponent, h, inject, useId, withDirectives } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { joinIds } from '@hawiyah/core/internal';
import { buttonEmits, buttonProps, useButtonRoot } from './button-root.js';
import type { ButtonVariant } from './button-root.js';
import { Icon } from './icon.js';
import { needText, optionalText, ownText, rootLabel } from './shared.js';
import { tooltipTriggerKey, vTooltipBubble } from './tooltip-trigger.js';

export const IconButton = defineComponent({
  name: 'HwIconButton', inheritAttrs: false,
  props: {
    ...buttonProps,
    /** Accessible name; not required when aria-label or aria-labelledby names the button. The text contract reports a button left without a name. */
    label: String,
    /** A packaged icon. An own drawing is the content instead. */
    icon: String as PropType<IconName>,
    variant: { type: String as PropType<ButtonVariant>, default: 'ghost' },
    shape: String as PropType<'square' | 'circle'>,
    /** Shows the name in a bubble while the pointer rests on the button or it has the keyboard focus; `false` where the same
     * words stand beside the button. In a Tooltip of the application only that one shows. */
    tooltip: { type: Boolean, default: true },
    /** The side of the button on which the bubble is tried first: "top" unless it is given. */
    tooltipPlacement: String as PropType<'top' | 'bottom' | 'start' | 'end'>,
    /** A short text on the corner of the icon, such as "3" or "99+". */
    badge: String,
    /** The words of the mark, such as "3 unread notifications", which the name of the button takes in after `label`. Required
     * with `badge`; alone they draw a dot. */
    badgeLabel: String,
  },
  emits: buttonEmits,
  setup(props, context) {
    const { attrs, slots } = context, render = useButtonRoot('IconButton', props, context), generated = `hw-button-${useId()}`;
    const inTooltip = inject(tooltipTriggerKey, false), placement = () => props.tooltipPlacement;
    return () => {
      const id = attrs.id as string | undefined ?? generated, shown = optionalText(props.label) ?? optionalText(attrs['aria-label'] as string | undefined);
      const badge = optionalText(props.badge), words = badge ? needText('IconButton', 'badgeLabel', props.badgeLabel, 'badge is given') : ownText('IconButton', 'badgeLabel', props.badgeLabel);
      return render({
        class: 'hw-icon-button', 'data-shape': props.shape ?? attrs['data-shape'], 'aria-label': rootLabel('IconButton', props.label, attrs),
        // The number is a visible text, so the name has to hold it: the button names itself, whose aria-label counts, and the words.
        ...words ? { id, 'aria-labelledby': joinIds(optionalText(attrs['aria-labelledby'] as string | undefined) ?? id, `${id}-badge`) } : {},
        'aria-describedby': joinIds(attrs['aria-describedby'] as string | undefined, props.href !== undefined && props.external && `${id}-external`),
      }, [
        h('span', { 'aria-hidden': 'true' }, [
          ...props.icon ? [h(Icon, { name: props.icon })] : slots.default?.() ?? [],
          ...badge || words ? [h('span', { class: 'hw-indicator-mark', 'data-dot': badge ? undefined : '', 'aria-hidden': 'true' }, badge)] : [],
        ]),
        ...words ? [h('span', { id: `${id}-badge`, hidden: true }, words)] : [],
        ...props.tooltip && !inTooltip && shown ? [withDirectives(h('span', { class: 'hw-tooltip hw-icon-button-tooltip', 'aria-hidden': 'true', 'data-placement': props.tooltipPlacement, hidden: true }, shown), [[vTooltipBubble, placement]])] : [],
      ], message => h('span', { id: `${id}-external`, hidden: true }, message));
    };
  },
});
