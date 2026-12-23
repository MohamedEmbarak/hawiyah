'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, useLinkRef } from './shared.js';

export interface LinkProps extends ComponentPropsWithRef<'a'> { external?: boolean; disabled?: boolean; variant?: 'default' | 'neutral' | 'standalone'; 'data-variant'?: string }
export function Link({ external, disabled=false, variant, 'data-variant': dataVariant, className, target, rel, href, tabIndex, onClick, onAuxClick, ref, ...props }: LinkProps) {
  const unavailable=disabled || props['aria-disabled']===true || props['aria-disabled']==='true';
  return <a {...props} ref={useLinkRef('Link', ref)} className={cx('hw-link', className)} data-variant={variant ?? dataVariant} href={unavailable ? undefined : href} role={unavailable ? 'link' : props.role} aria-disabled={unavailable || undefined} tabIndex={unavailable ? -1 : tabIndex} target={external ? '_blank' : target} rel={external ? [rel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') : rel} onClick={event=>{if(unavailable){event.preventDefault();event.stopPropagation();}else onClick?.(event);}} onAuxClick={event=>{if(unavailable){event.preventDefault();event.stopPropagation();}else onAuxClick?.(event);}} />;
}
