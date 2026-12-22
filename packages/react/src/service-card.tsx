'use client';
import type { ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { Badge } from './badge.js';
import { Card } from './card.js';
import type { CardProps } from './card.js';
import { cx, headingTag, text } from './shared.js';
import type { DescriptionItem } from './description-list.js';
import { Link } from './link.js';
import { DescriptionList } from './description-list.js';

interface ServiceCardBaseProps extends Omit<CardProps, 'header' | 'footer' | 'title'> { title: ReactNode; description?: ReactNode; category?: ReactNode; metadata?: readonly DescriptionItem[]; icon?: ReactNode; /** Level of the title, 1 to 6 (default 3). */ headingLevel?: HeadingLevel }
/** With `href` and no `action`, the card renders its own action link named by `actionLabel`. */
export type ServiceCardProps = ServiceCardBaseProps & ({ href?: undefined; action?: ReactNode; actionLabel?: string } | { href?: string; action: ReactNode; actionLabel?: string } | { href?: string; action?: ReactNode; actionLabel: string });
export function ServiceCard({ title, description, href, action, actionLabel, category, metadata, icon, headingLevel, children, className, ...props }: ServiceCardProps) { const Heading = headingTag(headingLevel, 3); return <Card {...props} className={cx('hw-service-card', className)} header={<>{icon && <div className="hw-service-card-icon" aria-hidden="true">{icon}</div>}<div>{category && <Badge>{category}</Badge>}<Heading>{title}</Heading></div></>} footer={action ?? (href && <Link href={href}>{text('ServiceCard', 'actionLabel', actionLabel, 'href is given without action')}</Link>)}>{description && <p>{description}</p>}{!!metadata?.length && <DescriptionList items={metadata} />}{children}</Card>; }
