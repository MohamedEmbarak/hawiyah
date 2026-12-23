'use client';
import { useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { cx } from './shared.js';

export interface AvatarProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  src?: string; name: string; initials?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '40' | '64' | '80' | '120'; variant?: 'circle' | 'square';
  imageProps?: Omit<ComponentPropsWithRef<'img'>, 'src' | 'alt'>;
}
export function Avatar({ src, name, initials, size, variant, imageProps, className, ...props }: AvatarProps) {
  const [image, setImage] = useState({src, failed: false});
  // Reset during the prop transition so a newly supplied source renders immediately.
  if (image.src !== src) setImage({src, failed: false});
  const visible = !!src && !(image.src === src && image.failed);
  return <span {...props} className={cx('hw-avatar', className)} data-size={size ?? (props as Record<string, unknown>)['data-size']} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} role={visible ? undefined : 'img'} aria-label={visible ? undefined : name}>{visible ? <img {...imageProps} key={src} src={src} alt={name} onError={event => {setImage(current => current.src === src ? {src, failed: true} : current); imageProps?.onError?.(event);}} /> : <span aria-hidden="true">{initials ?? name.trim().split(/\s+/u).slice(0, 2).map(part => Array.from(part)[0]).join('')}</span>}</span>;
}
