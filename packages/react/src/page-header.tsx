'use client';
import { useId, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, text } from './shared.js';

/** `children` follow the row of the title and the actions: tabs, filters or a search. */
export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> {
  title: ReactNode;
  /** Level of the title, 1 to 6 (default 1). */
  headingLevel?: HeadingLevel;
  /** State and facts of the page between the title and the description: a badge, the date of the last change, a reference in `bdi`. */
  meta?: ReactNode;
  description?: ReactNode;
  breadcrumb?: ReactNode;
  /** Buttons and links at the end of the row of the title, the main action first. Below 40rem they stand under the description. */
  actions?: ReactNode;
  /** Below 40rem: "stack" puts the actions below each other, each over the whole width. Default "wrap". */
  narrowLayout?: 'wrap' | 'stack';
}
/** The head of a page. `focus()` of the `ref` focuses the title: call it after a change of the route, so that the new page is read
 * from its start. The component never takes the focus by itself. */
export function PageHeader({ title, headingLevel, meta, description, breadcrumb, actions, narrowLayout, children, className, ref, ...props }: PageHeaderProps) {
  const generated = useId();
  const root = useRef<HTMLElement>(null), titleNode = useRef<HTMLHeadingElement>(null);
  useImperativeHandle(ref, () => Object.assign(root.current!, { focus: (options?: FocusOptions) => titleNode.current?.focus(options) }), []);
  const heading = text('PageHeader', 'title', title);
  const Heading = headingTag(headingLevel, 1);
  return <header {...props} ref={root} data-narrow-layout={narrowLayout === 'stack' ? 'stack' : undefined} className={cx('hw-page-header', className)}>
    {breadcrumb}
    <div className="hw-page-header-main">
      <div>
        {heading && <Heading ref={titleNode} className="hw-page-header-title" id={`${props.id ?? generated}-title`} tabIndex={-1}>{heading}</Heading>}
        {meta && <div className="hw-page-header-meta">{meta}</div>}
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="hw-page-header-actions">{actions}</div>}
    </div>
    {children}
  </header>;
}
