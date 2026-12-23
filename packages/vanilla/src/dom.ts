import type { CalendarSystem } from '@hawiyah/core';
import { createCleanup, findText, hasText, isDisabled, needText, setOwnValidity } from '@hawiyah/core/internal';
import type { CleanupScope, FoundText, TextReader } from '@hawiyah/core/internal';
import type { ChangeDetails } from './change-details.js';
import { componentOf, settingsOf } from './provider.js';

let nextId = 0;

export function remember(scope: CleanupScope, element: Element, names: string[]): void {
  const attributes = names.map(name => [name, element.getAttribute(name)] as const);
  const putStyleBack = names.includes('style') ? rememberStyle((element as HTMLElement).style) : undefined;
  scope.add(() => {
    putStyleBack?.();
    for (const [name, value] of attributes) {
      if (value === null) element.removeAttribute(name);
      else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
    }
  });
}
/** Returns what puts the values of a style object back one by one, because a content policy may refuse them in the attribute. */
function rememberStyle(values: CSSStyleDeclaration): () => void {
  const read = () => new Map(Array.from(values, name => [name, [values.getPropertyValue(name), values.getPropertyPriority(name)] as const]));
  const before = read();
  return () => {
    for (const name of read().keys()) if (!before.has(name)) values.removeProperty(name);
    for (const [name, [value, priority]] of before) if (values.getPropertyValue(name) !== value) values.setProperty(name, value, priority);
  };
}

/** Gives the input back the custom validity it had before the component, which sets its own with `setOwnValidity`. */
export function rememberValidity(scope: CleanupScope, input: HTMLInputElement): void {
  const original = input.validity?.customError ? input.validationMessage : '';
  scope.add(() => { setOwnValidity(input, ''); input.setCustomValidity(original); });
}

export function ensureId(scope: CleanupScope, element: HTMLElement, prefix: string): string {
  if (element.id) return element.id;
  remember(scope, element, ['id']);
  let id: string;
  do { id = `hw-${prefix}-${++nextId}`; } while (element.ownerDocument.getElementById(id));
  element.id = id;
  return id;
}

export function required<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Hawiyah: required element ${selector} was not found.`);
  return element;
}

/** Sends `hw:change` from the root of a controller. The component in the type, `emit<'Tabs'>(root, { value })`, says what
 * the options of its controller can report; without it no detail is accepted. A detail that asks for something is
 * `cancelable`, and the event is returned to see the answer. */
export function emit<Component extends keyof ChangeDetails = never>(element: HTMLElement, detail: ChangeDetails[Component], { cancelable = false } = {}): CustomEvent | undefined {
  const CustomEventConstructor = element.ownerDocument.defaultView?.CustomEvent; if (!CustomEventConstructor) return undefined;
  const event = new CustomEventConstructor('hw:change', { bubbles: true, cancelable, detail });
  element.dispatchEvent(event);
  return event;
}

export function eventElement(event: Event): Element | null {
  const target = event.target as Node | null;
  return target?.nodeType === 1 ? target as Element : target?.parentElement ?? null;
}

export function nativeChange(input: HTMLInputElement): void {
  const EventConstructor = input.ownerDocument.defaultView?.Event;
  if (EventConstructor) input.dispatchEvent(new EventConstructor('change', { bubbles: true }));
}

// Text is supplied by the application. Sources, in order: authored markup (read by each
// controller), `data-hw-<name>` on the controller root, then the controller option, which wins. A common
// text that the component has in none of them comes from the nearest `enhance`.
const dataName = (name: string) => `data-hw-${name.replace(/^get(.)/u, (_, letter: string) => letter.toLowerCase()).replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
/** The component's own text for the input `name`: the option, else `data-hw-<kebab-name>` on the root. A function input has
 * its template there, under its name without "get" (`getPageLabel` -> `data-hw-page-label="… {page}"`). */
export function ownText<T>(root: Element, name: string, value?: T | null): T | string | undefined {
  return hasText(value) ? value! : root.getAttribute(dataName(name)) ?? undefined;
}
/** Application text for the input `name`: the component's own, else that of the nearest `enhance`. Never a default. Of a
 * function input it tells whether there is one; `templated` fills it. */
export function text<T extends string | ((...args: never[]) => string) = string>(root: Element, name: string, value?: T | null, values?: TextReader['values']): FoundText<T> | undefined {
  return findText({ settings: settingsOf(root), provider: 'enhance', values }, componentOf(root), name, ownText(root, name, value)) as FoundText<T> | undefined;
}
/** Templated application text for the function input `name`, looked up as `text` does. `values` are what a string has names in
 * braces for; a function of `enhance` receives them in this order. */
export function templated<A extends unknown[]>(root: Element, name: string, value: string | ((...args: A) => string) | undefined, values: (...args: A) => Readonly<Record<string, string | number>>): (...args: A) => string | undefined {
  return (...args) => (text(root, name, value as string | ((...args: never[]) => string) | undefined, () => values(...args)) as ((...args: A) => string) | undefined)?.(...args);
}
/** The option, else data-hw-calendar, else the calendar of the nearest `enhance`, else the Gregorian one. */
export function calendarSystem(root: Element, value?: CalendarSystem): CalendarSystem {
  return text(root, 'calendar', value) === 'islamic-umalqura' ? 'islamic-umalqura' : 'gregory';
}
/** Whether a text that was looked up is there. A missing one is reported once in development, with `enhance` where that could give it. */
export function requireText(component: string, name: string, value: unknown, when?: string): boolean {
  return needText({ provider: 'enhance' }, component, name, value, when) !== undefined;
}
/** Writes required text to an attribute; when it is missing, removes the attribute and warns once in development. */
export function writeText(element: Element, attribute: string, component: string, name: string, value: string | undefined, when?: string): boolean {
  const present = requireText(component, name, value, when);
  if (present) element.setAttribute(attribute, value!); else element.removeAttribute(attribute);
  return present;
}
/** Writes optional text ("when wanted") to an attribute, or removes it. No warning. */
export function writeOptional(element: Element, attribute: string, value: string | undefined): void {
  if (hasText(value)) element.setAttribute(attribute, value!); else element.removeAttribute(attribute);
}
/** Required text content; nothing is rendered when it is missing. */
export function writeContent(element: Node, component: string, name: string, value: string | undefined, when?: string): boolean {
  const present = requireText(component, name, value, when);
  element.textContent = present ? value! : '';
  return present;
}
/** True when the application already named the element in markup. */
export function named(element: Element): boolean {
  return hasText(element.getAttribute('aria-label')) || hasText(element.getAttribute('aria-labelledby'));
}
/** Names a root from `label` unless the markup already names it. The caller remembers aria-label. */
export function nameRoot(element: Element, component: string, value: string | undefined): void {
  if (!named(element)) writeText(element, 'aria-label', component, 'label', value);
}
/** A custom validity message. A missing message still blocks submission with a single space. */
export function validityMessage(component: string, name: string, value: string | undefined, when?: string): string {
  return requireText(component, name, value, when) ? value! : ' ';
}
export function readOnly(root: HTMLElement, input?: HTMLInputElement): boolean {
  return root.dataset.hwReadonly === 'true' || root.getAttribute('aria-readonly') === 'true' || !!input?.readOnly;
}
/** The extra search terms of an option, `data-hw-keywords`, separated by spaces or by Latin or Arabic commas. */
export function keywords(element: HTMLElement): string[] {
  return (element.dataset.hwKeywords ?? '').split(/[\s,\u060C]+/u).filter(Boolean);
}

/** The `focus()` of a controller whose root is not the control (CONTRACT.md "Refs and focus"). */
export function focusOn(scope: ReturnType<typeof createCleanup>, target: () => HTMLElement | null | undefined): (options?: FocusOptions) => void {
  return options => { if (!scope.destroyed) target()?.focus(options); };
}
export function blocked(root: HTMLElement): boolean { return isDisabled(root) || root.dataset.hwDisabled === 'true'; }
export function buttonType(scope: ReturnType<typeof createCleanup>, element: HTMLElement): void {
  if (element.tagName === 'BUTTON') { remember(scope, element, ['type']); (element as HTMLButtonElement).type = 'button'; }
}
export function watchDisabled(scope: ReturnType<typeof createCleanup>, root: HTMLElement, render: () => void): void {
  const Observer = root.ownerDocument.defaultView?.MutationObserver; if (!Observer) return;
  const observer = new Observer(render); observer.observe(root, {attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'data-hw-disabled']}); scope.add(() => observer.disconnect());
}
export function ownItems<T extends HTMLElement>(root: HTMLElement, selector: string): T[] {
  return [...root.querySelectorAll<T>(selector)].filter(item => { const owner = item.closest('[data-hw]'); return !owner || owner === root || !root.contains(owner); });
}
