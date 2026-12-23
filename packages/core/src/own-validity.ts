const own = new WeakSet<Element>();

/** Sets the custom validity of a rule that the component checks itself. An empty message lifts that rule and nothing
 * else: a custom validity that the application has set stays until the application withdraws it (CONTRACT.md
 * "Validation state"). A DOM without constraint validation, as on a server, is left alone. */
export function setOwnValidity(input: HTMLInputElement | null | undefined, message: string): void {
  if (typeof input?.setCustomValidity !== 'function') return;
  if (message) own.add(input); else if (!own.delete(input)) return;
  input.setCustomValidity(message);
}
