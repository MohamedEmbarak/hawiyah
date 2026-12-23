'use client';
import { useContext, useId } from 'react';
import type { IconName } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import { ButtonRoot } from './button.js';
import type { ButtonActionProps, ButtonLinkProps } from './button.js';
import { Icon } from './icon.js';
import { cx, descriptionIds, ownText, rootLabel, text } from './shared.js';
import { TooltipTriggerContext, useTooltipBubble } from './tooltip-trigger.js';

export type IconButtonProps = (ButtonActionProps | ButtonLinkProps) & {
  /** The name of the button. */
  label: string;
  /** A packaged icon. An own drawing is the content instead. */
  icon?: IconName;
  shape?: 'square' | 'circle';
  'data-shape'?: string;
  /** Shows the name in a bubble while the pointer rests on the button or it has the keyboard focus. Default true; `false`
   * where the same words stand beside the button. In a Tooltip of the application only that one shows. */
  tooltip?: boolean;
  /** The side of the button on which the bubble is tried first. Default "top". */
  tooltipPlacement?: 'top' | 'bottom' | 'start' | 'end';
  /** A short text on the corner of the icon, such as "3" or "99+". */
  badge?: string;
  /** The words of the mark, such as "3 unread notifications", which the name of the button takes in after `label`. Required
   * with `badge`; alone they draw a dot. */
  badgeLabel?: string;
};
export function IconButton({ label, icon, shape, variant = 'ghost', tooltip = true, tooltipPlacement, badge, badgeLabel, className, children, ...props }: IconButtonProps) {
  const generated = useId(), id = props.id ?? `hw-button-${generated}`;
  const bubble = useTooltipBubble(tooltipPlacement), inTooltip = useContext(TooltipTriggerContext);
  const shown = hasText(label) ? label : props['aria-label'];
  const counted = hasText(badge), words = counted ? text('IconButton', 'badgeLabel', badgeLabel, 'badge is given') : ownText('IconButton', 'badgeLabel', badgeLabel);
  // The number is a visible text, so the name has to hold it: the button names itself, whose aria-label counts, and the words.
  return <ButtonRoot component="IconButton" {...props} id={words ? id : props.id} variant={variant} data-shape={shape ?? props['data-shape']} aria-label={rootLabel('IconButton', props, label)}
    aria-labelledby={words ? descriptionIds(hasText(props['aria-labelledby']) ? props['aria-labelledby'] : id, `${id}-badge`) : props['aria-labelledby']}
    aria-describedby={descriptionIds(props['aria-describedby'], props.external ? `${id}-external` : undefined)} className={cx('hw-icon-button', className)}
    newTab={message => <span id={`${id}-external`} hidden>{message}</span>}>
    <span aria-hidden="true">{icon ? <Icon name={icon} /> : children}{(counted || words) && <span className="hw-indicator-mark" data-dot={counted ? undefined : ''} aria-hidden="true">{badge}</span>}</span>
    {words && <span id={`${id}-badge`} hidden>{words}</span>}
    {tooltip && !inTooltip && hasText(shown) && <span className="hw-tooltip hw-icon-button-tooltip" ref={bubble} aria-hidden="true" data-placement={tooltipPlacement} hidden>{shown}</span>}
  </ButtonRoot>;
}
