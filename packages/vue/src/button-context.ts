import type { ComputedRef, InjectionKey } from 'vue';

/** What a ButtonGroup or a Toolbar decides for the buttons in it. */
export interface ButtonDefaults {
  /** The size of a button without one of its own. */
  size?: 'sm' | 'md' | 'lg';
  /** Every button in it is unavailable, whatever it says itself. */
  disabled?: boolean;
  /** An unavailable button stays in the tab order unless it says otherwise. */
  focusableWhenDisabled?: boolean;
  /** Set by a Toolbar: a ButtonGroup in it belongs to it, while a group in a group starts again. */
  toolbar?: boolean;
}
export const buttonDefaultsKey: InjectionKey<ComputedRef<ButtonDefaults>> = Symbol('hawiyah-button-defaults');
