// The native dialog of every component that opens one: the packaged ones, the roots for the parts, the navigation drawer and
// the calendar of DatePicker. Core `createModal` holds the behaviour. Internal: not exported from the package entry.
import { inject, onBeforeUnmount, onUpdated, provide, ref, watch } from 'vue';
import type { ExtractPropTypes, InjectionKey, PropType, Ref } from 'vue';
import type { CloseRequest, ContentMount, FocusTarget } from '@hawiyah/core';
import { createModal, type Modal, type ModalSettings } from '@hawiyah/core/internal';
import { useContentMount } from './content-mount.js';
import { listener, listens, useValue } from './shared.js';
import type { Tone } from './shared.js';

/** What every dialog takes. */
export const modalProps = {
  open: { type: Boolean, default: undefined }, defaultOpen: Boolean,
  /** Whether a press beside the dialog closes it. */
  closeOnBackdrop: { type: Boolean, default: true },
  /** Whether Escape and the Back gesture close it. */
  closeOnEscape: { type: Boolean, default: true },
  /** What takes the focus on every opening: `'title'`, an element, or a function that returns one. Without it the browser
   * follows an `autofocus` attribute of the content, else it takes the first control. */
  initialFocus: [String, Object, Function] as PropType<'title' | FocusTarget>,
  /** What takes the focus after closing, in place of the element that opened the dialog. A function is called when the state
   * has changed, so it can return the button of the next row. */
  finalFocus: [Object, Function] as PropType<FocusTarget>,
  /** Called before Escape, a press beside the dialog, a close button or a swipe closes it. `request.preventDefault()` keeps it open. */
  onCloseRequest: listener<[request: CloseRequest]>(),
} as const;
/** The look that every dialog can have: the style sheet reads it from attributes, so the server writes the same page. */
export const modalLook = {
  /** Width of a dialog or of a drawer at the side, and height of a drawer at the lower edge; `md` without it. `full` is the
   * whole window. The properties `--hw-dialog-inline-size` and `--hw-drawer-inline-size` set a width of your own. */
  size: String as PropType<'sm' | 'md' | 'lg' | 'full'>,
  /** Kind of message: the header shows its icon in its colour. Say the kind in the title or the text as well. */
  tone: String as PropType<Tone>,
} as const;
/** The look of a dialog in the middle of the window. */
export const dialogLook = {
  ...modalLook,
  /** `notification` is the look of a short message. */
  variant: String as PropType<'default' | 'notification'>,
  /** `top` keeps the upper edge where it is, however much the dialog holds; `center` without it. */
  placement: String as PropType<'center' | 'top'>,
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `center` without it. */
  narrowLayout: String as PropType<'center' | 'sheet' | 'full'>,
} as const;
/** The look of a dialog at an edge of the window. */
export const drawerLook = {
  ...modalLook,
  /** Ground of the drawer: white, which suits a dark or busy page, or grey for a light one; `default` without it. */
  surface: String as PropType<'default' | 'muted'>,
  /** Edge of the window at which the drawer stands. */
  side: { type: String as PropType<'start' | 'end' | 'bottom'>, default: 'end' },
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `side` without it. */
  narrowLayout: String as PropType<'side' | 'sheet' | 'full'>,
} as const;
interface Look { side?: string; size?: string; variant?: string; tone?: Tone; placement?: string; narrowLayout?: string; surface?: string; mount?: ContentMount }
export const modalEmits = {
  'update:open': (_open: boolean) => true,
  /** The movement of opening or closing has ended, with the state that was reached. */
  openChangeComplete: (_open: boolean) => true,
};

type Reference = 'aria-labelledby' | 'aria-describedby';
interface DialogParts {
  /** Lets the dialog refer to a part by its id until the returned function is called. */
  refer(attribute: Reference, id: string): () => void;
  requestClose(event: Event): void;
  /** For the render of the header: `handle` is whether a finger can push the dialog over the lower edge, so that a bar says so. */
  look(): { tone: Tone | undefined; handle: boolean };
}
const dialogKey: InjectionKey<DialogParts> = Symbol('hawiyah-dialog');
/** The dialog around a part. Outside of one a part has nothing to name and nothing to close. */
export function useDialogPart(part: string): DialogParts {
  const dialog = inject(dialogKey, undefined);
  if (!dialog) throw new Error(`Hawiyah: ${part} has to stand inside DialogRoot or DrawerRoot.`);
  return dialog;
}
/** Refers to a part from its creation on, because the dialog can open in the same update in which the part comes. */
export function useReference(part: string, attribute: Reference, id: () => string): void {
  const { refer } = useDialogPart(part); let end = refer(attribute, id());
  watch(id, next => { end(); end = refer(attribute, next); }, { flush: 'post' });
  onBeforeUnmount(() => end());
}

interface ModalContext { attrs: Record<string, unknown>; emit: (event: never, ...args: never[]) => void; expose: (exposed: Record<string, unknown>) => void }
/** The state and the behaviour of a dialog, for its setup. `component` is the name in warnings, and `defaultFocus` what takes the
 * first focus when the application names nothing. */
export function useModal(component: string, props: Readonly<ExtractPropTypes<typeof modalProps>> & Look, { attrs, expose, ...context }: ModalContext, defaultFocus?: ModalSettings['defaultFocus']) {
  // closeRequest is a listener that was declared as a prop, so it is in no list of events.
  const emit = context.emit as (event: 'update:open' | 'openChangeComplete' | 'closeRequest', value: boolean | CloseRequest) => void;
  const element = ref<HTMLDialogElement>() as Ref<HTMLDialogElement | undefined>; const closings = ref(0);
  const model = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
  const { present, ended } = useContentMount(() => props.mount ?? 'all', model.value);
  let modal: Modal | undefined;
  /** The control of an opening that comes before the dialog is there. */
  let opener: HTMLElement | null = null;
  const parts: Record<Reference, string[]> = { 'aria-labelledby': [], 'aria-describedby': [] };
  // The parts come and go without a render of the dialog, so their ids are written here and not in the markup. A name that
  // the application gives the dialog itself stays.
  const writeReferences = () => {
    for (const name of ['aria-labelledby', 'aria-describedby'] as const) {
      if (!element.value || attrs[name] !== undefined) continue;
      if (parts[name].length) element.value.setAttribute(name, parts[name].join(' ')); else element.value.removeAttribute(name);
    }
  };
  const requestClose = (event: Event) => { modal?.requestClose('close-button', event); };
  provide(dialogKey, {
    refer(attribute, id) {
      parts[attribute].push(id); writeReferences();
      return () => { const ids = parts[attribute]; ids.splice(ids.indexOf(id), 1); writeReferences(); };
    },
    requestClose,
    look: () => ({ tone: props.tone, handle: props.closeOnBackdrop && (props.side === 'bottom' || props.narrowLayout === 'sheet') }),
  });
  const close = () => model.set(false);
  const show = (trigger?: HTMLElement | Event) => {
    const control = (trigger instanceof Event ? trigger.currentTarget as HTMLElement | null : trigger) ?? null;
    if (modal) modal.opener = control; else opener = control;
    model.set(true);
  };
  const settings = (): ModalSettings => ({
    component, closeOnBackdrop: props.closeOnBackdrop, closeOnEscape: props.closeOnEscape, initialFocus: props.initialFocus, defaultFocus, finalFocus: props.finalFocus,
    onCloseRequest: listens(props.onCloseRequest) ? request => emit('closeRequest', request) : undefined,
    onClose: close, onOpenChangeComplete: open => { ended(open); emit('openChangeComplete', open); },
  });
  watch([model.value, element, closings], ([open, dialog]) => {
    if (!dialog) return;
    if (!modal) { modal = createModal(dialog, settings); modal.opener = opener; opener = null; }
    writeReferences(); modal.sync(open);
  }, { flush: 'post' });
  onUpdated(() => { writeReferences(); modal?.refresh(); });
  onBeforeUnmount(() => { modal?.destroy(); modal = undefined; });
  expose({ element, show, close });
  /** What the native dialog carries beside the attributes of the application, whose handlers come first. */
  const bindings = () => {
    const closedby = props.closeOnEscape ? attrs.closedby : 'none';
    // What is not given is not written: an attribute of the application stays then.
    const look = Object.entries({ 'data-side': props.side, 'data-size': props.size, 'data-variant': props.variant, 'data-tone': props.tone, 'data-placement': props.placement, 'data-narrow-layout': props.narrowLayout, 'data-surface': props.surface }).filter(([, value]) => value !== undefined);
    return {
      ...Object.fromEntries(look), ref: element, class: ['hw-dialog', props.side && 'hw-drawer'], closedby,
      onCancel: (event: Event) => { if (modal?.cancel(event)) { event.preventDefault(); close(); } },
      // The state can stay open, when the application binds it and does not accept the change: the dialog then opens again.
      onClose: (event: Event) => { if (modal?.closed(event)) { close(); closings.value += 1; } },
      onPointerdown: (event: PointerEvent) => modal?.pointerDown(event), onPointercancel: () => modal?.pointerCancel(), onClick: (event: MouseEvent) => modal?.click(event),
    };
  };
  // The shape of the Popover and Menu slot. A modal dialog hides its trigger, so nothing on it says whether the dialog is open.
  const triggerAttrs = { 'aria-haspopup': 'dialog' as const, onClick: (event: MouseEvent) => show(event) };
  return { open: model.value, present, close, requestClose, bindings, trigger: () => ({ attrs: triggerAttrs, open: model.value.value }) };
}
