// Several helpers hand a measurement to the stylesheet as a custom property of an element. A value is written only when it
// changes, and taking it back leaves no empty style attribute behind, so the markup is as it was before.

/** A length for a custom property, in pixels with at most two decimals. */
export function pixels(value: number): string {
  return `${Math.round(value * 100) / 100}px`;
}

export function writeProperty(element: HTMLElement, name: string, value: string): void {
  if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
}

export function removeProperties(element: HTMLElement, ...names: string[]): void {
  for (const name of names) element.style.removeProperty(name);
  if (!element.getAttribute('style')) element.removeAttribute('style');
}
