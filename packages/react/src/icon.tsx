'use client';
import { useEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { IconName } from '@hawiyah/core';
import { checkIcon, hasText, isDirectionalIcon } from '@hawiyah/core/internal';
import { cx, useControlRef } from './shared.js';

export interface IconProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** A packaged icon, or an icon of the application: a class or an attribute rule that sets `--hw-icon-image`. */
  name: IconName;
  /** 14, 20 or 24px. Without it the icon takes the size that the component around it gives, and 24px on its own. */
  size?: 'sm' | 'md' | 'lg';
  /** What the icon says to assistive technology. Beside a text that says the same leave it out: the icon is then hidden. */
  label?: string;
  /** Whether the icon turns in a right-to-left page. The arrows to the left, to the right and out of the page do so without
   * it; `false` is for a direction that is meant physically, `true` for an arrow of the application. */
  directional?: boolean;
}
/** An icon with a name is an image. Without one it is decoration, and hidden from assistive technology. */
export function iconRole(props: { 'aria-label'?: string; 'aria-labelledby'?: string }, label?: string) {
  const name = hasText(props['aria-label']) ? props['aria-label'] : hasText(label) ? label : undefined;
  return name || hasText(props['aria-labelledby']) ? { role: 'img', 'aria-label': name } as const : { 'aria-hidden': 'true' } as const;
}
export function Icon({ name, size, label, directional, className, ref, ...props }: IconProps) {
  const [element, assign] = useControlRef(ref);
  useEffect(() => { checkIcon('Icon', element.current); }, [element, name]);
  return <span {...props} ref={assign} className={cx('hw-icon', className)} data-icon={name} data-directional={isDirectionalIcon(name, directional) ? 'true' : undefined} data-size={size ?? (props as Record<string, unknown>)['data-size']} {...iconRole(props, label)} />;
}
