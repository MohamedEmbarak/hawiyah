'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { FeaturedIcon } from './featured-icon.js';
import { Icon } from './icon.js';
import { cx, ownText, text } from './shared.js';

/** `value` and `trend` accept rich content, such as the riyal pattern of docs/saudi-riyal.md. */
export interface StatProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  label: ReactNode;
  /** Help beside the label. It is not read as part of the label. */
  labelEnd?: ReactNode;
  /** An icon before the label. It is decoration. */
  icon?: IconName;
  value: ReactNode;
  /** The unit of the value, such as "days", with a real space between the two. */
  unit?: ReactNode;
  /** Whether the unit stands before or after the value; `end` when not given. */
  unitPlacement?: 'start' | 'end';
  description?: ReactNode;
  trend?: ReactNode;
  /** The arrow before the trend. What is good and what is bad says `trendTone`: fewer complaints are `down` and `success`. */
  trendDirection?: 'up' | 'down' | 'none';
  /** The direction in words, such as "Up:". It is read before the trend, because the arrow is hidden from a screen reader. */
  trendLabel?: string;
  trendTone?: 'success' | 'danger';
  /** A chart that the application draws. A screen reader finds one picture with the name `chartLabel`. */
  chart?: ReactNode;
  /** What the chart shows, as a result: "Requests rose from 200 in January to 1,240 in June". */
  chartLabel?: string;
  /** `end` is a small chart beside the value, and below it where there is little room; `bottom` has the whole width. */
  chartPlacement?: 'end' | 'bottom';
  /** One link or one quiet button at the end. */
  actions?: ReactNode;
  tone?: 'neutral' | 'success' | 'danger';
  variant?: 'plain';
}
export function Stat({ label, labelEnd, icon, value, unit, unitPlacement, description, trend, trendDirection, trendLabel, trendTone, chart, chartLabel, chartPlacement, actions, tone, variant, children, className, ...props }: StatProps) {
  const data = props as Record<string, unknown>;
  const arrow = trendDirection === 'up' ? 'arrow-up-02' : trendDirection === 'down' ? 'arrow-down-02' : undefined;
  const direction = trend && (arrow ? text('Stat', 'trendLabel', trendLabel, `trendDirection is "${trendDirection}"`) : ownText('Stat', 'trendLabel', trendLabel));
  const picture = chart && text('Stat', 'chartLabel', chartLabel, 'chart is given');
  const measure = unit && <span className="hw-stat-unit">{unit}</span>;
  return <div {...props} data-tone={tone ?? data['data-tone']} data-variant={variant ?? data['data-variant']} className={cx('hw-stat', className)}>
    {icon && <FeaturedIcon icon={icon} size="sm" tone="primary" />}
    <span className="hw-stat-label">{label}</span>
    {labelEnd && <span className="hw-stat-label-end">{labelEnd}</span>}
    <strong className="hw-stat-value">{!measure ? value : unitPlacement === 'start' ? <>{measure} <bdi>{value}</bdi></> : <><bdi>{value}</bdi> {measure}</>}</strong>
    {description && <p className="hw-stat-description">{description}</p>}
    {trend && <span className="hw-stat-trend" data-tone={trendTone} data-direction={trendDirection}>{arrow && <Icon name={arrow} />}{direction && <span className="hw-sr-only">{direction} </span>}{trend}</span>}
    {chart && <div className="hw-stat-chart" role={picture ? 'img' : undefined} aria-label={picture || undefined} data-placement={chartPlacement}>{chart}</div>}
    {children}
    {actions && <div className="hw-stat-actions">{actions}</div>}
  </div>;
}
