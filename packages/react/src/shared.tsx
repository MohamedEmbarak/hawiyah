'use client';
import { createContext, isValidElement, use, useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { observeFieldValue, sameValue, type FieldValueElement, type FieldValueObserver, type HawiyahSettings, type HeadingLevel } from '@hawiyah/core';
import { bindFragmentLink, checkItemContent, findText, getFragmentHref, getGroupControl, hasText, isDisabled, needText, normalizeHeadingLevel, observeFailedSubmission, observeScriptFocus, replaceFocus, requireText, type FoundText, type FragmentLinkOptions, type ScriptFocus, type TextReader } from '@hawiyah/core/internal';
import type { CSSProperties, Dispatch, ReactNode, Ref, RefObject, SetStateAction } from 'react';

export const cx = (...classes: (string | undefined | false)[]) => classes.filter(Boolean).join(' ');
/** What the nearest HawiyahProvider holds. */
export const HawiyahContext = createContext<HawiyahSettings | undefined>(undefined);
/** The words of rendered content, for a text with names in braces: an element has those of its children. */
function words(content: unknown): string {
  if (Array.isArray(content)) return content.map(words).join('');
  if (isValidElement<{ children?: ReactNode }>(content)) return words(content.props.children);
  return typeof content === 'string' || typeof content === 'number' ? String(content) : '';
}
const reader = (settings?: HawiyahSettings): TextReader => ({ settings, provider: 'HawiyahProvider', words });
/** Text the application must supply: at the component, or once in HawiyahProvider. Missing text warns once in development
 * and renders nothing. Of a text with a value it returns the function. It reads the provider with `use`, so it is called
 * while rendering, also inside a condition or a loop, and never in an effect or a handler. */
export function text<T>(component: string, name: string, value: T, when?: string): FoundText<T> | undefined {
  return needText(reader(use(HawiyahContext)), component, name, value, when);
}
/** `text` for a text that is optional: no warning. */
export function sharedText<T>(component: string, name: string, value: T): FoundText<T> | undefined {
  return findText(reader(use(HawiyahContext)), component, name, value);
}
/** A text that adds a part to the component. It is read from the component alone, so that a provider never adds one. */
export function ownText<T>(component: string, name: string, value: T): FoundText<T> | undefined {
  return findText(reader(), component, name, value);
}
/** The element of a printed heading: the level the application asked for, else the component's own; `nested` as in core normalizeHeadingLevel. */
export const headingTag = (level: HeadingLevel | undefined, fallback: HeadingLevel, nested = 0) => `h${normalizeHeadingLevel(level, fallback, nested)}` as 'h2';
/** The component that reports a text missing from Stepper: StepProgress, when it renders the Stepper, so that the application reads one report under the name it uses. */
export const StepperOwner = createContext('Stepper');
/** A root that needs an accessible name: `label`, or an aria-label / aria-labelledby the application passes. */
export type RootName = { label: string } | { label?: string; 'aria-label': string } | { label?: string; 'aria-labelledby': string };
/** The aria-label of a root: the application's aria-label, else `label`. An aria-labelledby satisfies the requirement. */
export function rootLabel(component: string, props: { 'aria-label'?: string; 'aria-labelledby'?: string }, label: string | undefined, name = 'label'): string | undefined {
  if (hasText(props['aria-label'])) return props['aria-label'];
  if (hasText(props['aria-labelledby'])) return hasText(label) ? label : undefined;
  return text(component, name, label);
}
/** Binds a packaged in-page link once mounted. The rendered href stays the bare "#id". */
export function useFragmentLink(id: string | undefined, options: Omit<FragmentLinkOptions, 'id'> = {}) {
  const latest = useRef({ id, options }); latest.current = { id, options };
  const { updateHash } = options; const custom = Boolean(options.navigate);
  const callback = useCallback((link: HTMLAnchorElement | null) => {
    if (!link) return;
    const binding = bindFragmentLink(link, { id: () => latest.current.id ?? '', updateHash, navigate: custom ? (target, element) => latest.current.options.navigate?.(target, element) : undefined });
    return () => binding.destroy();
  }, [updateHash, custom]);
  return { ref: callback, href: id ? getFragmentHref(id) : undefined };
}
/** Warns in development, after mount, when an application brand has no accessible text. */
export function useBrandCheck(component: string, brandLabel: string | undefined) {
  const brand = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = brand.current;
    if (!node || hasText(brandLabel)) return;
    const named = (element: Element) => hasText(element.getAttribute('aria-label')) || hasText(element.getAttribute('aria-labelledby'));
    const image = Array.from(node.querySelectorAll('img')).some(img => hasText(img.getAttribute('alt')));
    if (hasText(node.textContent) || named(node) || Array.from(node.querySelectorAll('[aria-label], [aria-labelledby]')).some(named) || image) return;
    requireText(component, 'brandLabel', undefined, 'the brand has no text');
  });
  return brand;
}
export function useFieldValueRef<T extends FieldValueElement>(ref: Ref<T> | undefined) {
  const observer = useRef<FieldValueObserver | undefined>(undefined);
  useEffect(() => { observer.current?.refresh(); });
  return useCallback((element: T | null) => {
    observer.current?.destroy(); observer.current = undefined;
    if (!element) { assignRef(ref, null); return; }
    const current = observeFieldValue(element); observer.current = current;
    const cleanup = typeof ref === 'function' ? ref(element) : (assignRef(ref, element), undefined);
    return () => {
      current.destroy(); if (observer.current === current) observer.current = undefined;
      if (typeof cleanup === 'function') cleanup(); else assignRef(ref, null);
    };
  }, [ref]);
}
/** What `attach` returned for the element in `node`: called after mount, and again after a render that replaced the element, as
 * the first hint or step button of a bare field does. What it returned before is destroyed. Nothing runs on the server. */
export function useAttached<T extends { destroy(): void }>(node: RefObject<Element | null> | undefined, attach: (element: Element) => T): RefObject<T | undefined> {
  const held = useRef<T | undefined>(undefined), element = useRef<Element | null>(null);
  useEffect(() => {
    const current = node?.current ?? null;
    if (current === element.current) return;
    held.current?.destroy();
    element.current = current; held.current = current ? attach(current) : undefined;
  });
  useEffect(() => () => { held.current?.destroy(); held.current = undefined; element.current = null; }, []);
  return held;
}
/** Whether a submission failed on the control or group in `element`: from its `invalid` event until it is valid
 * again or its form resets (CONTRACT.md "Validation state"). The check after each render sees a value or a
 * custom validity that the component or the application has just written. */
export function useFailedSubmission(element?: RefObject<Element | null>): boolean {
  const [failed, setFailed] = useState(false);
  const observer = useAttached(element, current => observeFailedSubmission(current, setFailed));
  useEffect(() => { if (failed) observer.current?.refresh(); });
  return failed;
}
/** The component's own ref to its native control, and the callback that fills it and the application's `ref`. */
export function useControlRef<T extends Element>(ref: Ref<T> | undefined) {
  const element = useRef<T | null>(null);
  return [element, useCallback((node: T | null): void | (() => void) => { element.current = node; if (typeof ref === 'function') return ref(node); assignRef(ref, node); }, [ref])] as const;
}
const focusGroup = (group: Element, options?: FocusOptions) => getGroupControl(group)?.focus(options);
/** As useControlRef, for a root that is not the control: the application receives the root, and its `focus()` goes where
 * `focus` moves it, to the control of the group unless the component says otherwise. */
export function useRootRef<T extends HTMLElement>(ref: Ref<T> | undefined, focus: (root: T, options?: FocusOptions) => void = focusGroup) {
  const latest = useRef(focus); latest.current = focus;
  const [root, assign] = useControlRef(ref);
  return [root, useCallback((node: T | null): void | (() => void) => { if (node) Object.assign(node, { focus: (options?: FocusOptions) => latest.current(node, options) }); return assign(node); }, [assign])] as const;
}
/** The `focus()` of a native disclosure. */
export const focusSummary = (details: HTMLElement, options?: FocusOptions) => details.querySelector<HTMLElement>(':scope > summary')?.focus(options);
/** Gives `node` to the application's ref. React calls the result when it takes the element away; `end` runs first. */
function attachRef<T>(ref: Ref<T> | undefined, node: T, end: () => void): () => void {
  const cleanup = typeof ref === 'function' ? ref(node) : (assignRef(ref, node), undefined);
  return () => { end(); if (typeof cleanup === 'function') cleanup(); else assignRef(ref, null); };
}
/** The ref of a link. A disabled link keeps tabindex="-1", so that it does not lose a focus it has; `focus()` passes over
 * it, as over a disabled button. Another control inside the link is reported in development. */
export function useLinkRef<T extends HTMLElement>(component: string, ref: Ref<T> | undefined): Ref<T> {
  return useCallback((node: T | null): void | (() => void) => {
    if (node?.localName === 'a') checkItemContent(component, [node]);
    if (ref) return node ? attachRef(ref, node, replaceFocus(node, (native, options) => { if (!isDisabled(node)) native(options); })) : assignRef(ref, null);
  }, [component, ref]);
}
/** The ref of a control that opens a list when the reader reaches it. `active` of the first value is true while a script
 * moves the focus there, which opens nothing. */
export function useScriptFocus<T extends HTMLElement>(ref: Ref<T> | undefined) {
  const script = useRef<ScriptFocus | undefined>(undefined);
  return [script, useCallback((node: T | null): void | (() => void) => {
    if (!node) { assignRef(ref, null); return; }
    const current = script.current = observeScriptFocus(node);
    return attachRef(ref, node, () => current.destroy());
  }, [ref])] as const;
}
/** The attributes of an element that hands CSS a value: the `style` that a server writes, and a ref that sets the value once
 * more. A content policy may refuse the attribute, hydration leaves it as it is, and the style object is always allowed. */
export function cssValue(name: `--hw-${string}`, value: string | number) {
  return { style: { [name]: value } as CSSProperties, ref: (element: HTMLElement | null): void => { element?.style.setProperty(name, String(value)); } };
}
export function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}
/** State that the application controls (`value`) or the component holds. A change is reported once. The setter takes the next
 * value, or a function of the value asked for last: a second change before the next render builds on the first one. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void): [T, (next: T | ((current: T) => T)) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const current = value === undefined ? internal : value;
  // Each render brings what the application decided, so a change that it did not accept is not the base of the next one.
  const asked = useRef(current); asked.current = current;
  const [, render] = useReducer((count: number) => count + 1, 0);
  return [current, next => {
    const held = asked.current, wanted = typeof next === 'function' ? (next as (current: T) => T)(held) : next;
    asked.current = wanted;
    if (value === undefined) setInternal(wanted);
    if (sameValue(wanted, held)) return;
    if (value !== undefined) render();
    onChange?.(wanted);
  }];
}
/** The toggle listener of a details element. The browser opens one by itself, for example when it finds text in it. When the
 * application keeps its value then, the attribute does not change, so the element is given the value again after the render. */
export function useNativeToggle(open: boolean, setOpen: (open: boolean) => void) {
  const held = useRef(open); held.current = open;
  const [toggled, setToggled] = useState<{ details: HTMLDetailsElement } | undefined>(undefined);
  useEffect(() => { if (toggled && toggled.details.open !== held.current) toggled.details.open = held.current; }, [toggled]);
  return ({ currentTarget: details }: { currentTarget: HTMLDetailsElement }) => { if (details.open !== open) { setOpen(details.open); setToggled({ details }); } };
}
export type { Dispatch, SetStateAction };
