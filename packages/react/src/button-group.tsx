'use client';
import { useContext, useMemo } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { ButtonContext } from './button-context.js';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

export type ButtonGroupProps = ComponentPropsWithRef<'div'> & {
  /** "attached" joins the buttons. Below 40rem a joined row with text becomes a joined column. */
  variant?: 'default' | 'attached';
  orientation?: 'horizontal' | 'vertical';
  /** Below 40rem: "stack" puts the buttons below each other, each over the whole width. Default "wrap". */
  narrowLayout?: 'wrap' | 'stack';
  /** The size of the buttons that have none of their own. */
  size?: 'sm' | 'md' | 'lg';
  /** Every button in the group is unavailable, whatever it says itself. */
  disabled?: boolean;
  /** The group stands on a coloured or dark surface, and its buttons take their colours from it. */
  onColor?: boolean;
  'data-variant'?: string;
  'data-orientation'?: string;
  'data-narrow-layout'?: string;
  'data-on-color'?: string;
} & RootName;
export function ButtonGroup({ label, variant, orientation, narrowLayout, size, disabled = false, onColor, className, children, ...props }: ButtonGroupProps) {
  const around = useContext(ButtonContext), toolbar = around.toolbar ? around : undefined;
  const defaults = useMemo(() => ({ ...toolbar, size: size ?? toolbar?.size, disabled: disabled || toolbar?.disabled }), [toolbar, size, disabled]);
  return <div {...props} data-variant={variant ?? props['data-variant']} data-orientation={orientation ?? props['data-orientation']} data-narrow-layout={narrowLayout === 'stack' ? 'stack' : props['data-narrow-layout']} data-on-color={onColor ?? props['data-on-color']} role="group" aria-label={rootLabel('ButtonGroup', props, label)} className={cx('hw-button-group', className)}>
    <ButtonContext.Provider value={defaults}>{children}</ButtonContext.Provider>
  </div>;
}
