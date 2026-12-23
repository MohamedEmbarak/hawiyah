'use client';
import { useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { focusContent } from '@hawiyah/core/internal';
import { cx, headingTag, useRootRef } from './shared.js';

/** `headingLevel` is the level of the title, 1 to 6 (default 1). `children` follow the row of the title and the actions. */
export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> { title: ReactNode; description?: ReactNode; breadcrumb?: ReactNode; actions?: ReactNode; headingLevel?: HeadingLevel }
export function PageHeader({ title, description, breadcrumb, actions, headingLevel, children, className, ref, ...props }: PageHeaderProps) { const Heading = headingTag(headingLevel, 1); const heading = useRef<HTMLHeadingElement>(null); const [, assign] = useRootRef(ref, (_root, options) => { if (heading.current) focusContent(heading.current, options); }); return <header {...props} ref={assign} className={cx('hw-page-header', className)}>{breadcrumb}<div className="hw-page-header-main"><div><Heading ref={heading}>{title}</Heading>{description && <p>{description}</p>}</div>{actions && <div className="hw-page-header-actions">{actions}</div>}</div>{children}</header>; }
