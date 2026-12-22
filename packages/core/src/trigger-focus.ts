/** Safari does not focus a button that is clicked, so an Escape or a Tab that follows never reaches what the button has
 * opened. The click handler of a trigger calls this before it changes the state. Focus already in the trigger stays. */
export function focusClickedTrigger(trigger: HTMLElement | null | undefined): void {
  if (!trigger) return;
  const { activeElement } = trigger.getRootNode() as Document | ShadowRoot;
  if (!activeElement || !trigger.contains(activeElement)) trigger.focus({ preventScroll: true });
}
