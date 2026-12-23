'use client';
import { useId } from 'react';
import type { ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { Badge } from './badge.js';
import { CardAnchor, CardFrame, CardTitle } from './card.js';
import type { CardRootProps } from './card.js';
import { cx, text } from './shared.js';
import type { DescriptionItem } from './description-list.js';
import { DescriptionList } from './description-list.js';

interface ServiceCardBaseProps extends Omit<CardRootProps, 'title' | 'variant' | 'mediaPlacement'> {
  variant?: CardRootProps['variant'] | 'compact' | 'featured';
  title: ReactNode;
  description?: ReactNode;
  category?: ReactNode;
  metadata?: readonly DescriptionItem[];
  /** The icon in the tile. It is decoration: the title says what the service is. */
  icon?: ReactNode;
  /** Level of the title, 1 to 6 (default 3). */
  headingLevel?: HeadingLevel;
  target?: string;
  rel?: string;
}
/** With `href` and no `action` the card has its own link, named by `actionLabel` and the title, and the whole card is its
 * target. */
export type ServiceCardProps = ServiceCardBaseProps & ({ href?: undefined; action?: ReactNode; actionLabel?: string } | { href?: string; action: ReactNode; actionLabel?: string } | { href?: string; action?: ReactNode; actionLabel: string });
export function ServiceCard({ title, description, href, target, rel, action, actionLabel, category, metadata, icon, headingLevel, variant, children, className, ...props }: ServiceCardProps) {
  const generated = useId(), base = props.id ?? `hw-service-card-${generated}`, id = `${base}-action`, linked = (action === undefined || action === null) && Boolean(href);
  return <CardFrame {...props} base={base} action={linked} variant={variant as CardRootProps['variant']} className={cx('hw-service-card', className)}>
    <header className="hw-card-header">
      {icon && <div className="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true">{icon}</div>}
      <div>{category && <Badge>{category}</Badge>}<CardTitle headingLevel={headingLevel}>{title}</CardTitle></div>
    </header>
    <div className="hw-card-body">{description && <p>{description}</p>}{!!metadata?.length && <DescriptionList items={metadata} />}{children}</div>
    {(linked || action) && <footer className="hw-card-footer">{linked ? <CardAnchor className="hw-link hw-card-link" id={id} href={href} target={target} rel={rel} aria-labelledby={`${id} ${base}-title`}>{text('ServiceCard', 'actionLabel', actionLabel, 'href is given without action')}</CardAnchor> : action}</footer>}
  </CardFrame>;
}
