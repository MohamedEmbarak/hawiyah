'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag } from './shared.js';

/** `headingLevel` is the level of the title, 1 to 6 (default 1). `children` follow the row of the title and the actions. */
export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> { title: ReactNode; description?: ReactNode; breadcrumb?: ReactNode; actions?: ReactNode; headingLevel?: HeadingLevel }
export function PageHeader({ title, description, breadcrumb, actions, headingLevel, children, className, ...props }: PageHeaderProps) { const Heading = headingTag(headingLevel, 1); return <header {...props} className={cx('hw-page-header', className)}>{breadcrumb}<div className="hw-page-header-main"><div><Heading>{title}</Heading>{description && <p>{description}</p>}</div>{actions && <div className="hw-page-header-actions">{actions}</div>}</div>{children}</header>; }
