'use client';
import { createContext, isValidElement, use, useCallback, useContext, useEffect, useId, useReducer, useRef, useState } from 'react';
import { observeFieldValue, sameValue, type FieldValueElement, type FieldValueObserver, type HawiyahSettings, type HeadingLevel } from '@hawiyah/core';
import { bindFragmentLink, checkItemContent, findText, getFragmentHref, getGroupControl, hasText, isDisabled, needText, normalizeHeadingLevel, observeFailedSubmission, observeScriptFocus, replaceFocus, requireText, type FailedSubmissionObserver, type FoundText, type FragmentLinkOptions, type ScriptFocus, type TextReader } from '@hawiyah/core/internal';
import type { ComponentPropsWithRef, CSSProperties, Dispatch, HTMLAttributes, ReactNode, Ref, RefObject, SetStateAction } from 'react';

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
/** A form field that needs a name: its visible `label`, or an aria-label / aria-labelledby on the control. */
export type FieldName = { label: ReactNode } | { label?: ReactNode; 'aria-label': string } | { label?: ReactNode; 'aria-labelledby': string };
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
/** Whether a submission failed on the control or group in `element`: from its `invalid` event until it is valid
 * again or its form resets (CONTRACT.md "Validation state"). The check after each render sees a value or a
 * custom validity that the component or the application has just written. */
export function useFailedSubmission(element?: RefObject<Element | null>): boolean {
  const [failed, setFailed] = useState(false);
  const observer = useRef<FailedSubmissionObserver | undefined>(undefined);
  useEffect(() => {
    if (!element?.current) return;
    const current = observeFailedSubmission(element.current, setFailed); observer.current = current;
    return () => current.destroy();
  }, [element]);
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
export interface FieldDecoration {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}
/** Whether the application passes a label, a hint or an error, an empty one included. The control then has its wrapper from
 * the first render: a wrapper that came with the first message would replace the control and take its focus and its text. */
export const isDecorated = (props: FieldDecoration) => 'label' in props || 'hint' in props || 'error' in props;
/** Density and look of a text control, rendered as data-size and data-variant. The native `size` is not offered. */
export interface FieldAppearance { size?: 'sm' | 'md' | 'lg'; variant?: 'outline' | 'filled' }
interface FieldContextValue { id: string; labelId?: string; description?: string; invalid: boolean; required?: boolean }
const FieldContext = createContext<FieldContextValue | undefined>(undefined);
/** Space-separated id list in the given order, without duplicates; undefined when empty. */
export function descriptionIds(...values: (string | undefined)[]): string | undefined {
  const ids = values.flatMap(value => value?.trim().split(/\s+/) ?? []).filter(Boolean);
  return [...new Set(ids)].join(' ') || undefined;
}
export interface FieldProps extends ComponentPropsWithRef<'div'>, FieldDecoration {
  controlId?: string;
  required?: boolean;
}
/** The field of a component that reports a message of its own: that message is an alert, the application's `error` has no role. */
export interface ReportingFieldProps extends FieldProps { errorRole?: 'alert' }
/** The one required marker, last child of label.hw-label or legend.hw-label. */
export const requiredMarker = <span className="hw-required-marker" aria-hidden="true"> *</span>;
/** A label and description provider for a single Hawiyah form control. */
export function Field(props: FieldProps) {
  return <FieldLayout {...props} />;
}
/** A decorated native control can add its own helpers inside a surrounding Field. */
export function ControlField(props: ReportingFieldProps) {
  const parent = useContext(FieldContext);
  return <FieldLayout {...props} parent={parent} />;
}
/** The markup of a field, for the components of the package. An application writes Field. */
export function FieldLayout({ label, hint, error, errorRole, controlId, required, children, className, parent, ...props }: ReportingFieldProps & {parent?: FieldContextValue}) {
  const generatedId = useId();
  const id = controlId ?? parent?.id ?? `hw-field-${generatedId}`;
  const decorationId = parent ? `hw-field-${generatedId}` : id;
  const labelId = label != null ? `${decorationId}-label` : parent?.labelId;
  const description = descriptionIds(parent?.description, hint ? `${decorationId}-hint` : undefined, error ? `${decorationId}-error` : undefined);
  const isRequired = required ?? parent?.required;
  return <FieldContext.Provider value={{ id, labelId, description, invalid: Boolean(error || parent?.invalid), required: isRequired }}>
    <div {...props} className={cx('hw-field', className)}>
      {label != null && <label className="hw-label" htmlFor={id} id={labelId}>{label}{isRequired && requiredMarker}</label>}
      {children}
      {hint && <p className="hw-hint" id={`${decorationId}-hint`}>{hint}</p>}
      {error && <p className="hw-error" id={`${decorationId}-error`} role={errorRole}>{error}</p>}
    </div>
  </FieldContext.Provider>;
}
/** The control id of the surrounding Field, which then also owns the ids of the hint and the error; undefined without one. */
export function useFieldId(): string | undefined { return useContext(FieldContext)?.id; }
/** The native input of a field: id, name, description and invalid state from the surrounding Field, and value presence. */
export function InputControl(props: ComponentPropsWithRef<'input'>) {
  const [element, assign] = useControlRef(props.ref);
  const field = useFieldControl(props, element);
  const ref = useFieldValueRef(assign);
  return <input {...props} {...field} ref={ref} className={cx('hw-input', props.className)} />;
}
/** `element` is the native control, or the group of several: a failed submission on it is part of the returned aria-invalid.
 * A component that marks its own parts, such as DateFields, passes none. */
export function useFieldControl(props: { id?: string; required?: boolean; 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string; 'aria-invalid'?: HTMLAttributes<HTMLElement>['aria-invalid'] }, element?: RefObject<Element | null>) {
  const field = useContext(FieldContext);
  const generated = useId();
  const failed = useFailedSubmission(element);
  return {
    id: props.id ?? field?.id ?? `hw-input-${generated}`,
    required: props.required ?? field?.required,
    'aria-labelledby': props['aria-labelledby'] ?? (props['aria-label'] ? undefined : field?.labelId),
    'aria-describedby': descriptionIds(props['aria-describedby'], field?.description),
    'aria-invalid': failed || field?.invalid || props['aria-invalid'],
  };
}
