import { Comment, computed, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, useId } from 'vue';
import type { ComputedRef, InjectionKey, PropType, Ref, VNode } from 'vue';
import { observeFieldValue, observeFormReset, sameValue } from '@hawiyah/core';
import type { FieldValueObserver, HawiyahSettings, HeadingLevel } from '@hawiyah/core';
import { bindFragmentLink, checkItemContent, findText, hasText, needText as needSharedText, normalizeHeadingLevel, observeFailedSubmission, observeFieldFocus, observeScriptFocus, requireText } from '@hawiyah/core/internal';
import type { FailedSubmissionObserver, FieldFocusHandlers, FieldFocusObserver, FoundText, FragmentLink, FragmentLinkOptions, ScriptFocus, TextReader } from '@hawiyah/core/internal';

export interface FieldDecoration { label?: string; hint?: string; error?: string; required?: boolean }
export const decorationProps = { label: String, hint: String, error: String, required: { type: Boolean, default: undefined } } as const;
/** Density and look of a text control, rendered as data-size and data-variant. The native `size` is not offered. */
export const appearanceProps = { size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, variant: { type: String as PropType<'outline' | 'filled'>, default: 'outline' } } as const;
export interface FieldContext { id: string; labelId?: string; describedby?: string; invalid?: boolean; required?: boolean }
const fieldKey: InjectionKey<ComputedRef<FieldContext>> = Symbol('hawiyah-field');
/** The element of a printed heading: the level the application asked for, else the component's own; `nested` as in core normalizeHeadingLevel. */
export const headingTag = (level: HeadingLevel | undefined, fallback: HeadingLevel, nested = 0) => `h${normalizeHeadingLevel(level, fallback, nested)}`;
/** The properties of an element that hands CSS a value: the `style` that a server writes, and the same value once more after
 * mounting. A content policy may refuse the attribute, hydration leaves it as it is, and the style object is always allowed. */
export const cssValue = (name: `--hw-${string}`, value: string | number) => ({ style: { [name]: value }, onVnodeMounted: ({ el }: VNode) => { (el as HTMLElement).style.setProperty(name, String(value)); } });
export function provideField(value: ComputedRef<FieldContext>) { provide(fieldKey, value); }
export function joinIds(...values: unknown[]): string | undefined {
  const ids = values.filter(Boolean).flatMap(value => String(value).trim().split(/\s+/)).filter(Boolean);
  return [...new Set(ids)].join(' ') || undefined;
}
export function useField(props: FieldDecoration, attrs: Record<string, unknown>, separateNestedHelpers = false) {
  const generated = `hw-${useId()}`;
  const parent = inject(fieldKey, undefined);
  const id = computed(() => String(attrs.id ?? parent?.value.id ?? generated));
  const decorationId = computed(() => separateNestedHelpers && parent ? generated : id.value);
  const labelId = computed(() => props.label ? `${decorationId.value}-label` : parent?.value.labelId);
  const describedby = computed(() => joinIds(attrs['aria-describedby'], parent?.value.describedby,
    props.hint && `${decorationId.value}-hint`, props.error && `${decorationId.value}-error`));
  // Written by useFailedSubmission; a component that marks its own parts, such as DateFields, leaves it false.
  const failed = ref(false);
  const controlAttrs = computed(() => ({ id: id.value, 'aria-labelledby': attrs['aria-labelledby'] ?? (attrs['aria-label'] ? undefined : labelId.value),
    'aria-describedby': describedby.value, 'aria-invalid': props.error || parent?.value.invalid || failed.value ? true : attrs['aria-invalid'],
    required: props.required ?? parent?.value.required }));
  return { id, decorationId, controlAttrs, failed };
}
/** Whether the application passes a label, a hint or an error, an empty one included. The control then has its wrapper from
 * the first render: a wrapper that came with the first message would replace the control and take its focus. Called in render. */
export function isDecorated(): boolean {
  const given = getCurrentInstance()?.vnode.props;
  return Boolean(given && ('label' in given || 'hint' in given || 'error' in given));
}
/** Runs `attach` for the element in `element` after mount, and again after a render that replaced it, as the first step
 * button of a NumberField does. `attach` returns the function that ends it. */
function followElement(element: Ref<Element | undefined>, attach: (current: Element) => () => void) {
  let current: Element | undefined, detach: (() => void) | undefined;
  const sync = () => {
    if (element.value === current) return;
    detach?.(); current = element.value; detach = current && attach(current);
  };
  onMounted(sync);
  onUpdated(sync);
  onBeforeUnmount(() => detach?.());
}
/** What a component with a control exposes (CONTRACT.md "Refs and focus"): `element`, the native control or the root around
 * it, and `focus()`, which goes to that element unless `control` finds another one. */
export function controlHandle<Element extends HTMLElement>(element: Ref<Element | null | undefined>, control: (element: Element) => HTMLElement | null | undefined = element => element) {
  return { element, focus: (options?: FocusOptions) => { if (element.value) control(element.value)?.focus(options); } };
}
/** Tells whether a script moves the focus to the control in `element` at this moment. Such a focus opens no list. */
export function useScriptFocus(element: Ref<HTMLElement | undefined>): () => boolean {
  let script: ScriptFocus | undefined;
  followElement(element, control => { const next = script = observeScriptFocus(control as HTMLElement); return () => next.destroy(); });
  return () => Boolean(script?.active);
}
/** Reports in development another control inside an entry that is a control itself, such as a button in a tab. */
export function useItemContent(component: string, entries: () => Iterable<Element | null | undefined>) {
  const check = () => checkItemContent(component, entries());
  onMounted(check); onUpdated(check);
}
/** Keeps `failed` true from the `invalid` event of the control or group in `element` until it is valid again or its
 * form resets (CONTRACT.md "Validation state"). The check after each render sees a value the application wrote. The check of
 * a value change waits for the render, which applies the rule of the component or takes a refused value back. */
export function useFailedSubmission(element: Ref<Element | undefined>, failed: Ref<boolean>) {
  let observer: FailedSubmissionObserver | undefined;
  followElement(element, current => { const next = observer = observeFailedSubmission(current, value => { failed.value = value; }, check => { void nextTick(check); }); return () => next.destroy(); });
  onUpdated(() => { if (failed.value) observer?.refresh(); });
}
export function useValue<T>(read: () => T | undefined, initial: T, emit: (value: T) => void) {
  const local = ref(initial) as Ref<T>;
  const value = computed(() => read() === undefined ? local.value : read() as T);
  // A bound value follows a change in the next render, or not at all when the application does not accept it.
  let pending: { value: T } | undefined;
  /** The value asked for last: a second change in the same task builds on it instead of the value that is still shown. */
  const asked = () => pending ? pending.value : value.value;
  const sync = (next: T) => { pending = undefined; local.value = next; };
  // Notifies only for a change: arrays and tuples are compared by content (core sameValue).
  const set = (next: T) => {
    const changed = !sameValue(next, asked()); local.value = next;
    if (!changed) return;
    pending = { value: next }; emit(next);
    void nextTick(() => { pending = undefined; });
  };
  return { value, asked, set, sync };
}
/** The toggle listener of a details element. The browser opens one by itself, for example when it finds text in it. When the
 * application keeps its value then, no render follows, so the element is given the value again. */
export function nativeToggle({ value, set }: Pick<ReturnType<typeof useValue<boolean>>, 'value' | 'set'>) {
  return (event: Event) => {
    const details = event.currentTarget as HTMLDetailsElement;
    if (details.open === value.value) return;
    set(details.open);
    void nextTick(() => { if (details.open !== value.value) details.open = value.value; });
  };
}
/** The listeners that write the held text back when the application refuses what the reader typed: the bound value then
 * stays as it was, so no render does it. Text in composition waits for its end, because a write would break it off. */
export function showHeldText(element: Ref<HTMLInputElement | HTMLTextAreaElement | undefined>, held: () => string) {
  const show = (event: Event) => {
    if ((event as InputEvent).isComposing) return;
    void nextTick(() => { if (element.value && element.value.value !== held()) element.value.value = held(); });
  };
  return { onInput: show, onCompositionend: show };
}
/** Native form reset (CONTRACT.md "Native form reset"): `reset` sets the reset target after the browser has
 * reset the form's controls, and `show` writes the held value back to the native controls on the next tick,
 * so that a bound modelValue whose update was ignored is shown and submitted again. Nothing runs on the server. */
export function useFormReset(element: Ref<Element | undefined>, reset: () => void, show?: () => void) {
  let presence: FieldValueObserver | undefined;
  followElement(element, control => {
    const resets = observeFormReset(control, () => { reset(); void nextTick(() => show?.()); });
    presence = control.matches('input, textarea, select') ? observeFieldValue(control as HTMLInputElement) : undefined;
    return () => { resets.destroy(); presence?.destroy(); };
  });
  onUpdated(() => presence?.refresh());
}
/** Calls the handlers when focus came into the element or left it (core `observeFieldFocus`). Nothing runs on the server. */
export function useFieldFocus(element: Ref<HTMLElement | undefined>, handlers: FieldFocusHandlers) {
  let observer: FieldFocusObserver | undefined;
  onMounted(() => { if (element.value) observer = observeFieldFocus(element.value, handlers); });
  onBeforeUnmount(() => observer?.destroy());
}
/** The one required marker of a label.hw-label or legend.hw-label (convention required-marker). */
export function requiredMarker(): VNode { return h('span', { class: 'hw-required-marker', 'aria-hidden': 'true' }, ' *'); }
// Hawiyah ships no built-in strings: every text below comes from the application.
/** What the nearest HawiyahProvider holds, else createHawiyah of the application. */
export const settingsKey: InjectionKey<ComputedRef<HawiyahSettings>> = Symbol('hawiyah-settings');
export type SettingsSource = ComputedRef<HawiyahSettings> | undefined;
/** The provider for a text that is read outside render, as in a watcher or a handler. Called in setup and handed to needText. */
export function useSettings(): SettingsSource { return inject(settingsKey, undefined); }
// Without a source the provider is injected, which Vue allows in setup, while rendering and in lifecycle hooks.
const reader = (source: SettingsSource): TextReader => ({ settings: (source ?? (getCurrentInstance() ? useSettings() : undefined))?.value, provider: 'HawiyahProvider or createHawiyah' });
/** Required text, at the component or once in the provider: undefined after a one-time development warning when it is missing.
 * Of a text with a value it returns the function. */
export function needText<T>(component: string, name: string, value: T, when?: string, source?: SettingsSource): FoundText<T> | undefined { return needSharedText(reader(source), component, name, value, when); }
/** needText for a text that is optional: no warning. */
export function sharedText<T>(component: string, name: string, value: T, source?: SettingsSource): FoundText<T> | undefined { return findText(reader(source), component, name, value); }
/** A text that adds a part to the component. It is read from the component alone, so that a provider never adds one. */
export function ownText<T>(component: string, name: string, value: T): FoundText<T> | undefined { return findText({ provider: '' }, component, name, value); }
/** The name under which a component reads its texts: that of the component which is made of it, as Drawer is of Dialog, else its
 * own. What the application puts inside the component starts again with the own name. Called in setup. */
export function useTextOwner(key: InjectionKey<string>, own: string): string { const owner = inject(key, own); provide(key, own); return owner; }
export const calendarOwner: InjectionKey<string> = Symbol('hawiyah-calendar-owner');
export const dialogOwner: InjectionKey<string> = Symbol('hawiyah-dialog-owner');
export const drawerOwner: InjectionKey<string> = Symbol('hawiyah-drawer-owner');
/** The component that reports a text missing from Stepper: StepProgress, when it renders the Stepper, so that the application reads one report under the name it uses. */
export const stepperOwner: InjectionKey<string> = Symbol('hawiyah-stepper-owner');
/** Optional text: the value when it is usable, otherwise undefined, with no warning. */
export function optionalText<T>(value: T): T | undefined { return hasText(value) ? value : undefined; }
/** Required text with a value: the string filled, or what the application's function returns for the documented arguments; nothing when the text or its result is missing. */
export function textOf<A extends unknown[]>(component: string, name: string, get: string | ((...args: A) => string) | undefined, args: A, when?: string): string | undefined { const fn = needText(component, name, get as ((...args: A) => string) | undefined, when) as ((...args: A) => string) | undefined; return fn ? optionalText(fn(...args)) : undefined; }
/** Custom validity for a failed constraint. A missing message warns once and still blocks submission (a single-space validity). */
export function validity(component: string, name: string, invalid: boolean, message: string | undefined, when?: string, source?: SettingsSource): string { return invalid ? needText(component, name, message, when, source) ?? ' ' : ''; }
/** A listener declared as a prop, so that binding or removing it re-renders the action it switches on. */
export function listener<A extends unknown[]>() { return [Function, Array] as PropType<((...args: A) => void) | ((...args: A) => void)[]>; }
/** Whether a listener declared with listener() is bound. */
export function listens(handler: unknown): boolean { return typeof handler === 'function' || (Array.isArray(handler) && handler.length > 0); }
/** Whether slot content renders anything. A v-if that is false leaves a comment in the slot. */
export function hasContent(content: unknown): boolean {
  if (Array.isArray(content)) return content.some(hasContent);
  if (!isVNode(content)) return content != null && typeof content !== 'boolean' && content !== '';
  return content.type === Fragment ? hasContent(content.children) : content.type !== Comment;
}
/** Accessible name of a component root. An aria-label or aria-labelledby from the application satisfies the requirement. */
export function rootLabel(component: string, value: string | undefined, attrs: Record<string, unknown>, name = 'label'): string | undefined {
  if (hasText(attrs['aria-label'])) return String(attrs['aria-label']);
  if (hasText(attrs['aria-labelledby'])) return optionalText(value);
  return needText(component, name, value);
}
/** The attributes of a component root without aria-label and aria-labelledby, which name an inner element instead. */
export function withoutName(attrs: Record<string, unknown>): Record<string, unknown> {
  const { 'aria-label': _label, 'aria-labelledby': _labelledby, ...rest } = attrs;
  return rest;
}
/** Binds packaged in-page links with core bindFragmentLink once mounted. The rendered "#id" is left as written
 * (identical on the server and on hydration) until the reader interacts with the link. */
export function useFragmentLinks(links: () => readonly (HTMLAnchorElement | null | undefined)[], options: () => FragmentLinkOptions = () => ({})) {
  const bound = new Map<HTMLAnchorElement, FragmentLink>();
  let mounted = false;
  const sync = () => {
    if (!mounted) return;
    const current = new Set(links().filter((link): link is HTMLAnchorElement => Boolean(link)));
    for (const [link, binding] of bound) if (!current.has(link)) { binding.destroy(); bound.delete(link); }
    for (const link of current) if (!bound.has(link)) bound.set(link, bindFragmentLink(link, options()));
  };
  onMounted(() => { mounted = true; sync(); });
  onUpdated(sync);
  onBeforeUnmount(() => { mounted = false; for (const binding of bound.values()) binding.destroy(); bound.clear(); });
}
/** Development check after mount: a brand made of artwork alone needs brandLabel as its accessible name. */
export function useBrandName(component: string, element: () => Element | null | undefined) {
  onMounted(() => {
    const brand = element();
    if (!brand || hasText(brand.textContent) || hasText(brand.getAttribute('aria-label')) || hasText(brand.getAttribute('aria-labelledby'))) return;
    if ([...brand.querySelectorAll('img[alt], [role="img"][aria-label], svg[aria-label]')].some(node => hasText(node.getAttribute('alt') ?? node.getAttribute('aria-label')))) return;
    requireText(component, 'brandLabel', undefined, 'the brand has no text');
  });
}

/** A slot that hands nothing over. One with values is `name?: Slot<{ … }>` in the `slots` option: the shorter `name?: { … }`
 * hands over `undefined` as well, which a strict template refuses. */
export type PlainSlot = () => VNode[];
/** What a modal dialog hands to its `trigger` slot: the attributes of the control that opens it, and whether it is open. */
export interface ModalTrigger { attrs: { 'aria-haspopup': 'dialog'; onClick: (event: MouseEvent) => void }; open: boolean }
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
