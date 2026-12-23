'use client';
import { useContext } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { ButtonContext } from './button-context.js';
import { Icon } from './icon.js';
import { guardPress, useLoadingMessage } from './press.js';
import { cx, text, useControllable } from './shared.js';

export type ButtonVariant = 'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'outline-danger' | 'ghost-danger' | 'ghost' | 'soft' | 'link';
/** What Button and IconButton have as a button and as a link. */
interface ButtonLook {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  /** The button stands on a coloured or dark surface and takes its colours from it. A hero or a bar sets it once for
   * everything in it, with `data-on-color="true"`; `false` takes it back for one button. */
  onColor?: boolean;
  disabled?: boolean;
  /** With `disabled`: the button keeps its place in the tab order, so that a reader finds it and hears why it is
   * unavailable. Say the reason beside it and name that text in `aria-describedby`. */
  focusableWhenDisabled?: boolean;
  'data-on-color'?: string;
}
/** The props without which a button is a link. */
interface NoLink { href?: undefined; external?: undefined; externalLabel?: undefined }
/** The states that a link does not have. */
interface NoAction { type?: undefined; form?: undefined; name?: undefined; value?: undefined; loading?: undefined; loadingMessage?: undefined; pressed?: undefined; defaultPressed?: undefined; onPressedChange?: undefined }
/** A button that changes something: the native `button`. */
export interface ButtonActionProps extends ComponentPropsWithRef<'button'>, ButtonLook, NoLink {
  disabled?: boolean;
  /** The operation of the button is running: it keeps its focus, its label and its colours, shows a ring, and a press does
   * nothing. Say how it ended with a Toast, an Alert or a new heading. */
  loading?: boolean;
  /** What a screen reader hears once when `loading` starts, such as "Sending your request". Required with `loading`. */
  loadingMessage?: string;
  /** The button stays pressed. The label is the same in both states. */
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}
/** A button that leads to an address: the native `a`. */
export interface ButtonLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'type'>, ButtonLook, NoAction {
  href: string;
  /** Opens a new tab. */
  external?: boolean;
  /** What a screen reader hears after the label, such as "opens in a new tab". Required with `external`. */
  externalLabel?: string;
}
export type ButtonProps = (ButtonActionProps | ButtonLinkProps) & {
  /** An icon before the label: what the action is. It is decoration, so the label says everything. */
  icon?: IconName;
  /** An icon after the label: where the action leads, or "arrow-down-01" on a button that opens a menu. */
  iconEnd?: IconName;
  /** As wide as its container; "narrow" below 40rem only. */
  fullWidth?: boolean | 'narrow';
  'data-full-width'?: string;
};
export function Button({ icon, iconEnd, fullWidth, children, ...props }: ButtonProps) {
  return <ButtonRoot component="Button" {...props} data-full-width={fullWidth || props['data-full-width']}>{icon && <Icon name={icon} />}{children}{iconEnd && <Icon name={iconEnd} />}</ButtonRoot>;
}

/** The element and the behaviour of Button and of the components that are one button, such as IconButton. `component` is the
 * name under which a missing text is reported; `external` is what follows the content of a link that opens a new tab. */
export type ButtonRootProps = (ButtonActionProps | ButtonLinkProps) & { component: string; 'data-full-width'?: string | boolean; 'data-shape'?: string; newTab?: (label: string) => ReactNode };
export function ButtonRoot(props: ButtonRootProps) { return props.href === undefined ? <ActionRoot {...props} /> : <LinkRoot {...props} />; }

/** The size and the unavailable state of a button: its own, and what the group or the toolbar around it decides. */
function useButtonState({ size, disabled, focusableWhenDisabled }: ButtonLook) {
  const around = useContext(ButtonContext), unavailable = Boolean(around.disabled || disabled);
  return { size: size ?? around.size ?? 'md', unavailable, reachable: unavailable && (focusableWhenDisabled ?? around.focusableWhenDisabled ?? false) };
}
function ActionRoot({ component, newTab: _newTab, variant = 'primary', size, onColor, disabled, focusableWhenDisabled, loading = false, loadingMessage, pressed, defaultPressed, onPressedChange, href: _href, external: _external, externalLabel: _externalLabel, type = 'button', className, children, onClick, onClickCapture, ...props }: Extract<ButtonRootProps, NoLink>) {
  const state = useButtonState({ size, disabled, focusableWhenDisabled });
  useLoadingMessage(component, loading, loadingMessage);
  const toggles = pressed !== undefined || defaultPressed !== undefined || onPressedChange !== undefined;
  const [held, setHeld] = useControllable(pressed, defaultPressed ?? false, onPressedChange);
  // Unavailable for the reader but not for the browser: the press is stopped here.
  const guarded = state.reachable || loading && !state.unavailable;
  return <button {...props} type={type} disabled={state.unavailable && !state.reachable} aria-disabled={guarded || props['aria-disabled']} aria-busy={loading || props['aria-busy']} aria-pressed={toggles ? held : props['aria-pressed']} className={cx('hw-button', className)} data-variant={variant} data-size={state.size} data-on-color={onColor ?? props['data-on-color']} onClick={toggles ? event => { onClick?.(event); if (!event.defaultPrevented) setHeld(on => !on); } : onClick} onClickCapture={guardPress(guarded, onClickCapture)}>{children}</button>;
}
function LinkRoot({ component, newTab = label => <span className="hw-sr-only"> {label}</span>, variant = 'primary', size, onColor, disabled, focusableWhenDisabled, external, externalLabel, loading: _loading, loadingMessage: _loadingMessage, pressed: _pressed, defaultPressed: _defaultPressed, onPressedChange: _onPressedChange, form: _form, name: _name, value: _value, className, children, href, role, target, rel, tabIndex, onClickCapture, onAuxClickCapture, ...props }: Extract<ButtonRootProps, NoAction>) {
  const { size: shownSize, unavailable, reachable } = useButtonState({ size, disabled, focusableWhenDisabled });
  const message = external ? text(component, 'externalLabel', externalLabel, 'external is set') : undefined;
  return <a {...props} href={unavailable ? undefined : href} role={unavailable ? 'link' : role} aria-disabled={unavailable || undefined} tabIndex={unavailable ? reachable ? 0 : -1 : tabIndex} target={external ? '_blank' : target} rel={external ? [rel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') : rel} className={cx('hw-button', className)} data-variant={variant} data-size={shownSize} data-on-color={onColor ?? props['data-on-color']} onClickCapture={guardPress(unavailable, onClickCapture)} onAuxClickCapture={guardPress(unavailable, onAuxClickCapture)}>{children}{message && newTab(message)}</a>;
}
