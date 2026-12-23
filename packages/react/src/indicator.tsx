'use client';
import { useEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { checkIndicatorLabel, getIndicatorText, hasText } from '@hawiyah/core/internal';
import { cx, useControlRef } from './shared.js';

export interface IndicatorProps extends Omit<ComponentPropsWithRef<'span'>, 'content'> {
  /** The number to show. Zero shows nothing. */
  count?: number;
  /** The highest number that is written out (99). Above it the mark says `99+`. */
  max?: number;
  showZero?: boolean;
  /** A word in place of the number, or the number in other digits. */
  content?: string;
  /** A dot in place of the number. Its meaning in words is `label`. */
  dot?: boolean;
  /** `danger` when not given. */
  tone?: 'danger' | 'primary' | 'neutral' | 'success' | 'warning' | 'info';
  /** The corner of the element that it stands on; `top-end` when not given. */
  placement?: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start';
  /** `circle` moves it from the corner of the box onto the edge of a round element, such as an avatar. */
  anchor?: 'square' | 'circle';
  /** The meaning in words, read in place of the mark. On a button or a link leave it out and put the words into the name of
   * the control. */
  label?: string;
}
/** A count or a dot on the corner of the element it wraps, or alone in a line of text. It is no live region: the application
 * says once and in words what is new. */
export function Indicator({ count, max, showZero, content, dot, tone = 'danger', placement = 'top-end', anchor, label, className, children, ref, ...props }: IndicatorProps) {
  const [element, assign] = useControlRef(ref);
  const text = getIndicatorText({ count, max, showZero, content, dot }), alone = children == null || typeof children === 'boolean' || children === '';
  const words = text !== undefined && hasText(label) && label, silent = text === '' && !words;
  useEffect(() => { if (silent) checkIndicatorLabel('Indicator', element.current!); }, [element, silent]);
  return <span {...props} ref={assign} className={cx('hw-indicator', className)} data-inline={alone ? '' : undefined} data-placement={alone ? undefined : placement} data-anchor={alone ? undefined : anchor}>
    {children}
    {text !== undefined && <span className={cx('hw-indicator-mark', text && 'hw-badge')} data-dot={text ? undefined : ''} data-tone={tone} data-size={text ? 'sm' : undefined} aria-hidden={alone && text && !words ? undefined : true}>{text}</span>}
    {words && <span className="hw-sr-only">{words}</span>}
  </span>;
}
