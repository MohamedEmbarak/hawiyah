/** A controller whose root is not the control itself. */
export interface FocusableController {
  /** Moves the focus to the control. A disabled control does not take it, and a list does not open. */
  focus(options?: FocusOptions): void;
}
export interface ValueController<T> extends FocusableController { readonly value: T; destroy(): void }
