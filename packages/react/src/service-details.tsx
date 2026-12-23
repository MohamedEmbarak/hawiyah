'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, text } from './shared.js';
import type { DescriptionItem } from './description-list.js';
import { DescriptionList } from './description-list.js';

interface ServiceDetailsBaseProps extends Omit<ComponentPropsWithRef<'article'>, 'title'> { title: ReactNode; description?: ReactNode; metadata?: readonly DescriptionItem[]; action?: ReactNode; /** Level of the title, 1 to 6 (default 2); the requirements heading is one level below it. */ headingLevel?: HeadingLevel }
/** `requirementsLabel` is the heading of the `requirements` list. */
export type ServiceDetailsProps = ServiceDetailsBaseProps & ({ requirements?: undefined; requirementsLabel?: string } | { requirements?: readonly ReactNode[]; requirementsLabel: string });
export function ServiceDetails({ title, description, metadata, requirements, requirementsLabel, action, headingLevel, children, className, ...props }: ServiceDetailsProps) { const Heading = headingTag(headingLevel, 2), Inner = headingTag(headingLevel, 2, 1); return <article {...props} className={cx('hw-service-details', className)}><header><Heading>{title}</Heading>{description && <p>{description}</p>}</header>{!!metadata?.length && <DescriptionList items={metadata} />}{!!requirements?.length && <section>{text('ServiceDetails', 'requirementsLabel', requirementsLabel, 'requirements are given') && <Inner>{requirementsLabel}</Inner>}<ul>{requirements.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}{children}{action && <footer>{action}</footer>}</article>; }
