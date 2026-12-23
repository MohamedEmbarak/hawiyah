'use client';
import { useEffect } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { IconName } from '@hawiyah/core';
import { checkIcon, isDirectionalIcon } from '@hawiyah/core/internal';
import { iconRole } from './icon.js';
import { cx, useControlRef } from './shared.js';

export interface FeaturedIconProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  icon: IconName;
  /** 32, 40, 48 or 56px; `md` without it. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** `primary` without it. */
  tone?: 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';
  /** A light ground, an outline or a filled ground; `light` without it. */
  iconStyle?: 'light' | 'outline' | 'dark';
  /** `circle` without it. */
  shape?: 'circle' | 'square';
  /** Whether the icon turns in a right-to-left page. The arrows to the left, to the right and out of the page do so without
   * it; `false` is for a direction that is meant physically, `true` for an arrow of the application. */
  directional?: boolean;
}
/** The Featured icon of the Platforms Code, for an icon that is larger than 24px. It is decoration: the text beside it says
 * what it means. */
export function FeaturedIcon({ icon, size, tone, iconStyle, shape, directional, className, ref, ...props }: FeaturedIconProps) {
  const [element, assign] = useControlRef(ref), given = props as Record<string, unknown>;
  useEffect(() => { checkIcon('FeaturedIcon', element.current?.firstElementChild); }, [element, icon]);
  return <span {...props} ref={assign} className={cx('hw-icon-background', className)} data-variant="featured" data-size={size ?? given['data-size']} data-tone={tone ?? given['data-tone']} data-style={iconStyle ?? given['data-style']} data-shape={shape ?? given['data-shape']} {...iconRole(props)}><span className="hw-icon" data-icon={icon} data-directional={isDirectionalIcon(icon, directional) ? 'true' : undefined} /></span>;
}
