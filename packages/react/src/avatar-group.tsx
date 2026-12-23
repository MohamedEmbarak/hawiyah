'use client';
import type { ComponentPropsWithRef } from 'react';
import { Avatar } from './avatar.js';
import type { AvatarProps } from './avatar.js';
import { cx, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

/** `getOverflowLabel(count)` names the "+N" marker for the hidden avatars. */
export type AvatarGroupProps = ComponentPropsWithRef<'div'> & { items: readonly AvatarProps[]; max?: number; getOverflowLabel?: string | ((count: number) => string) } & RootName;
export function AvatarGroup({ items, label, max = 5, getOverflowLabel, className, ...props }: AvatarGroupProps) {
  const overflowLabel = text('AvatarGroup', 'getOverflowLabel', getOverflowLabel);
  const rounded = Math.floor(max);
  const visible = items.slice(0, Number.isNaN(rounded) ? 5 : Math.max(0, rounded));
  const remaining = items.length - visible.length;
  return <div {...props} className={cx('hw-avatar-group', className)} role="group" aria-label={rootLabel('AvatarGroup', props, label)}>
    {visible.map((item, index) => <Avatar key={index} {...item} />)}
    {remaining > 0 && <span className="hw-avatar" role="img" aria-label={overflowLabel?.(remaining) || undefined}>+{remaining}</span>}
  </div>;
}
