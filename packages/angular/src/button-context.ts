import { InjectionToken } from '@angular/core';

/** What hw-button-group or hw-toolbar decides for the buttons in it. The functions read signals, so a button in a view that
 * is checked only on a change follows too. */
export interface HwButtonDefaults {
  /** The size of a button without one of its own. */
  size(): 'sm' | 'md' | 'lg' | undefined;
  /** Every button in it is unavailable, whatever it says itself. */
  disabled(): boolean;
  /** An unavailable button stays in the tab order unless it says otherwise. */
  focusableWhenDisabled(): boolean;
  /** Set by hw-toolbar: a group in it belongs to it, while a group in a group starts again. */
  readonly toolbar?: true;
}
export const HW_BUTTON_DEFAULTS = new InjectionToken<HwButtonDefaults>('HW_BUTTON_DEFAULTS');
