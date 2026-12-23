'use client';
import { useEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { hasText } from '@hawiyah/core/internal';
import { cx, text, useControlRef, useFragmentLink } from './shared.js';

export interface SkipLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'href'> {
  /** Id of the element that receives the focus, such as the main landmark. */
  targetId: string;
}
/** The anchor of SkipLink, for a component that asks for the text under its own name. */
export function SkipLinkAnchor({ targetId, className, ref, ...props }: SkipLinkProps) {
  const { ref: bind, href } = useFragmentLink(targetId);
  const [element, assign] = useControlRef(ref);
  // Bound by an effect and not through the ref: with each new ref of the application the link would be bound anew, and the
  // target would lose the focus it has just received.
  useEffect(() => bind(element.current), [bind, element]);
  return <a {...props} ref={assign} className={cx('hw-skip-link', className)} href={href} />;
}
/** A link that moves the focus to a part of the page, such as the main content or the search, and leaves the address as it is.
 * It shows only while it has the focus, so it stands first in the page; several follow each other and show one at a time. The
 * text is its children, else `skipLabel` of the provider. */
export function SkipLink({ children, ...props }: SkipLinkProps) {
  return <SkipLinkAnchor {...props}>{hasText(children) ? children : text('SkipLink', 'skipLabel', undefined, 'it has no text of its own')}</SkipLinkAnchor>;
}
