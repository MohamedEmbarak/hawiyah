'use client';
import { useEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { IconName } from '@hawiyah/core';
import { checkBadgeText } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { cx, useControlRef } from './shared.js';

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  /** What the badge says of its subject. `neutral` when not given; `primary` is the colour of the brand. */
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** `soft` when not given. For a kind take `neutral` or `outline`, for a state `soft` or `dot`; `inverted` is for the one thing
   * on a page that must be seen, and `ghost` for a place that has a fill of its own. */
  variant?: 'soft' | 'neutral' | 'outline' | 'inverted' | 'ghost' | 'dot';
  /** An icon before the text. It is decoration: the text says the same. */
  icon?: IconName;
  /** An icon after the text. */
  iconEnd?: IconName;
}
export function Badge({ tone = 'neutral', variant, icon, iconEnd, className, children, ref, ...props }: BadgeProps) {
  const [element, assign] = useControlRef(ref), hasIcon = !!(icon || iconEnd);
  useEffect(() => { if (hasIcon) checkBadgeText('Badge', element.current!); }, [element, hasIcon]);
  return <span {...props} ref={assign} className={cx('hw-badge', className)} data-tone={tone} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']}>{icon && <Icon name={icon} />}{children}{iconEnd && <Icon name={iconEnd} />}</span>;
}
