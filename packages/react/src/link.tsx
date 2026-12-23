'use client';
import type { ComponentPropsWithRef } from 'react';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';
import { HiddenWords } from './link-content.js';
import { cx, text, useLinkRef } from './shared.js';

export interface LinkProps extends ComponentPropsWithRef<'a'> {
  /** Opens in a new tab: writes the target, adds `noopener noreferrer` to `rel`, and the stylesheet draws an arrow after the text. */
  external?: boolean;
  /** Words for a screen reader after the text of an external link, such as "opens in a new tab". Needed with `external`. */
  externalLabel?: string;
  /** Decoration before the text: a packaged icon, or one of the application. An arrow turns with the direction of the page. */
  icon?: IconName;
  /** The same after the text. An external link has its own arrow there and does not draw this one. */
  iconEnd?: IconName;
  /** The link stands on the brand colour. A surface that holds more than one link carries `data-on-color="true"` itself. */
  onColor?: boolean;
  disabled?: boolean; variant?: 'default' | 'neutral' | 'standalone'; 'data-variant'?: string;
}
/** The anchor of Link, for a component that asks for `externalLabel` under its own name and passes the text it found. */
export function LinkAnchor({ external, externalLabel, icon, iconEnd, onColor, disabled=false, variant, 'data-variant': dataVariant, className, target, rel, href, tabIndex, onClick, onAuxClick, ref, children, ...props }: LinkProps) {
  const unavailable=disabled || props['aria-disabled']===true || props['aria-disabled']==='true';
  // React allows no children beside markup that the application writes with dangerouslySetInnerHTML.
  const content = props.dangerouslySetInnerHTML ? children : <>{icon && <Icon name={icon} size="sm" />}{children}{iconEnd && !external && <Icon name={iconEnd} size="sm" />}<HiddenWords>{external ? externalLabel : undefined}</HiddenWords></>;
  return <a {...props} ref={useLinkRef(ref)} {...(onColor && { 'data-on-color': 'true' })} className={cx('hw-link', className)} data-variant={variant ?? dataVariant} href={unavailable ? undefined : href} role={unavailable ? 'link' : props.role} aria-disabled={unavailable || undefined} tabIndex={unavailable ? -1 : tabIndex} target={external ? '_blank' : target} rel={external ? [rel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') : rel} onClick={event=>{if(unavailable){event.preventDefault();event.stopPropagation();}else onClick?.(event);}} onAuxClick={event=>{if(unavailable){event.preventDefault();event.stopPropagation();}else onAuxClick?.(event);}}>{content}</a>;
}
export function Link({ externalLabel, ...props }: LinkProps) {
  return <LinkAnchor {...props} externalLabel={props.external ? text('Link', 'externalLabel', externalLabel, 'external is set') : undefined} />;
}
