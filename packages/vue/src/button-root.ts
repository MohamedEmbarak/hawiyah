import { getCurrentInstance, h, inject, mergeProps, ref } from 'vue';
import type { ExtractPropTypes, PropType, VNode, VNodeArrayChildren } from 'vue';
import { warnIgnored } from '@hawiyah/core/internal';
import { buttonDefaultsKey } from './button-context.js';
import { guardPress, useLoadingMessage } from './press.js';
import { needText, useValue } from './shared.js';

/** The look of a Button, also used by the packaged triggers of Menu and Popover. */
export type ButtonVariant = 'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'outline-danger' | 'ghost-danger' | 'ghost' | 'soft' | 'link';
/** The props of Button and of the components that are one button, such as IconButton. */
export const buttonProps = {
  variant: { type: String as PropType<ButtonVariant>, default: 'primary' },
  /** "md" unless the ButtonGroup or the Toolbar around the button says otherwise. */
  size: String as PropType<'sm' | 'md' | 'lg'>,
  /** The button stands on a coloured or dark surface and takes its colours from it. A hero or a bar sets it once for
   * everything in it, with `data-on-color="true"`; `false` takes it back for one button. */
  onColor: { type: Boolean, default: undefined },
  disabled: Boolean,
  /** With `disabled`: the button keeps its place in the tab order, so that a reader finds it and hears why it is
   * unavailable. Say the reason beside it and name that text in `aria-describedby`. */
  focusableWhenDisabled: { type: Boolean, default: undefined },
  type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  /** The operation of the button is running: it keeps its focus, its label and its colours, shows a ring, and a press does
   * nothing. Say how it ended with a Toast, an Alert or a new heading. */
  loading: Boolean,
  /** What a screen reader hears once when `loading` starts, such as "Sending your request". Required with `loading`. */
  loadingMessage: String,
  /** The button stays pressed (v-model:pressed). The label is the same in both states. */
  pressed: { type: Boolean, default: undefined },
  defaultPressed: { type: Boolean, default: undefined },
  /** The button leads to this address: a native link, without `type`, `loading` and `pressed`. */
  href: String,
  /** With `href`: opens a new tab. */
  external: Boolean,
  /** What a screen reader hears after the label, such as "opens in a new tab". Required with `external`. */
  externalLabel: String,
} as const;
export const buttonEmits = { 'update:pressed': (_pressed: boolean) => true };

/** The element and the behaviour that these components share. `component` is the name under which a missing text is reported.
 * Called in setup; `render` takes the attributes that the component adds, its content, and what follows the content of a
 * link that opens a new tab. */
export function useButtonRoot(component: string, props: ExtractPropTypes<typeof buttonProps>, { attrs, emit, expose }: { attrs: Record<string, unknown>; emit: (event: 'update:pressed', pressed: boolean) => void; expose: (exposed: Record<string, unknown>) => void }) {
  const element = ref<HTMLElement>(), instance = getCurrentInstance()!, around = inject(buttonDefaultsKey, undefined);
  const leads = () => props.href !== undefined;
  const unavailable = () => Boolean(around?.value.disabled || props.disabled);
  const reachable = () => unavailable() && (props.focusableWhenDisabled ?? around?.value.focusableWhenDisabled ?? false);
  // Unavailable for the reader but not for the browser: the press is stopped here.
  const guarded = () => leads() ? unavailable() : reachable() || props.loading && !unavailable();
  const guard = guardPress(guarded);
  useLoadingMessage(component, () => props.loading && !leads(), () => props.loadingMessage);
  const held = useValue(() => props.pressed, props.defaultPressed ?? false, pressed => emit('update:pressed', pressed));
  const toggles = () => props.pressed !== undefined || props.defaultPressed !== undefined || Boolean(instance.vnode.props?.['onUpdate:pressed']);
  const toggle = (event: MouseEvent) => { if (!event.defaultPrevented) held.set(!held.asked()); };
  expose({ element, focus: () => element.value?.focus() });
  const render = (own: Record<string, unknown>, content: VNodeArrayChildren, newTab: (message: string) => VNode = message => h('span', { class: 'hw-sr-only' }, ` ${message}`)): VNode => {
    const look = { class: 'hw-button', ref: element, 'data-variant': props.variant, 'data-size': props.size ?? around?.value.size ?? 'md', 'data-on-color': props.onColor ?? attrs['data-on-color'] };
    if (!leads()) {
      return h('button', mergeProps({ onClickCapture: guard }, attrs, look, { type: props.type, disabled: unavailable() && !reachable(), 'aria-disabled': guarded() || attrs['aria-disabled'], 'aria-busy': props.loading || attrs['aria-busy'], 'aria-pressed': toggles() ? held.value.value : attrs['aria-pressed'] }, toggles() ? { onClick: toggle } : {}, own), content);
    }
    if (props.loading) warnIgnored(component, 'loading', 'on a link');
    if (toggles()) warnIgnored(component, 'pressed', 'on a link');
    const message = props.external ? needText(component, 'externalLabel', props.externalLabel, 'external is set') : undefined;
    return h('a', mergeProps({ onClickCapture: guard, onAuxclickCapture: guard }, attrs, look, unavailable()
      ? { href: undefined, role: 'link', 'aria-disabled': true, tabindex: reachable() ? 0 : -1 } : { href: props.href },
      props.external ? { target: '_blank', rel: [attrs.rel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') } : {}, own), message ? [...content, newTab(message)] : content);
  };
  return render;
}
