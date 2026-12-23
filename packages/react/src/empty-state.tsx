'use client';
import type { HeadingLevel } from '@hawiyah/core';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, headingTag } from './shared.js';

export interface EmptyStateProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> { title: ReactNode; description?: ReactNode; icon?: ReactNode; action?: ReactNode; /** Level of the title, 1 to 6 (default 3). */ headingLevel?: HeadingLevel }
export function EmptyState({ title, description, icon, action, headingLevel, children, className, ...props }: EmptyStateProps) { const Heading = headingTag(headingLevel, 3); return <div {...props} className={cx('hw-empty', className)}>{icon && <span className="hw-empty-icon" aria-hidden="true">{icon}</span>}<Heading>{title}</Heading>{description && <p>{description}</p>}{children}{action}</div>; }
