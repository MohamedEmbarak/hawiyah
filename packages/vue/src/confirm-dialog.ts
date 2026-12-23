import { computed, defineComponent, h, mergeProps, onScopeDispose, ref, shallowRef, useId, watch } from 'vue';
import type { ComputedRef, PropType } from 'vue';
import { announce } from '@hawiyah/core';
import type { ConfirmOptions, HeadingLevel } from '@hawiyah/core';
import { createConfirmQuestion, getConfirmFocus, hasText, holdFields } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { modalEmits, modalProps, useModal } from './dialog-frame.js';
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog-root.js';
import { iconProp } from './dialog.js';
import { hasContent, needText, useSettings } from './shared.js';
import type { Tone } from './shared.js';

/** Asks before something that cannot be taken back, or lets the reader take note of a message. An answer has to be given: a press
 * beside the dialog does not close it, and there is no close button in its header. */
export const ConfirmDialog = defineComponent({
  name: 'HwConfirmDialog', inheritAttrs: false,
  props: {
    open: modalProps.open, defaultOpen: modalProps.defaultOpen, initialFocus: modalProps.initialFocus, finalFocus: modalProps.finalFocus,
    /** The question, which names the dialog. */
    title: { type: String, required: true },
    /** What follows from the answer. A screen reader says it after the title. */
    description: { type: String, required: true },
    /** Says what the button does: "Delete the request", not "Yes". */
    confirmLabel: { type: String, required: true },
    /** Without it the dialog has one button, with which the reader takes note. */
    cancelLabel: String,
    /** Kind of message. With `danger` the first focus goes to the cancel button. */
    tone: { type: String as PropType<Tone>, default: 'info' },
    /** Icon before the title in place of the one of the tone; `false` leaves it out. */
    icon: iconProp,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    /** The application works on the answer: the button stays where it is and keeps the focus, and nothing closes the dialog. */
    loading: Boolean,
    /** Said to screen readers when the work begins. Required while `loading` is true. */
    loadingMessage: String,
  },
  emits: {
    ...modalEmits,
    /** The reader confirmed. The dialog stays open until the application closes it. `data` holds the fields of the default slot. */
    confirm: (_data: FormData) => true,
  },
  setup(props, context) {
    const { attrs, slots, emit } = context, id = `hw-${useId()}`, form = ref<HTMLFormElement>(), settings = useSettings();
    const modal = useModal('ConfirmDialog', {
      get open() { return props.open; }, defaultOpen: props.defaultOpen, closeOnBackdrop: false, get closeOnEscape() { return !props.loading; }, onCloseRequest: undefined,
      get initialFocus() { return props.initialFocus; }, get finalFocus() { return props.finalFocus; }, variant: 'notification', get tone() { return props.tone; },
    }, context, dialog => getConfirmFocus(dialog, props.tone));
    // A closed dialog can wait for its first question, so its texts are asked for when it opens.
    const need = (name: 'title' | 'description' | 'confirmLabel') => modal.open.value ? needText('ConfirmDialog', name, props[name]) : props[name];
    const working = computed(() => modal.open.value && props.loading);
    watch(() => working.value ? needText('ConfirmDialog', 'loadingMessage', props.loadingMessage, 'loading is true', settings) : undefined, message => { if (message) announce(message); }, { immediate: true, flush: 'post' });
    watch([working, form], ([busy, element], _, onCleanup) => { if (busy && element) onCleanup(holdFields(element)); }, { flush: 'post' });
    const confirm = (data: FormData) => { if (!props.loading) emit('confirm', data); };
    const submit = (event: Event) => {
      // The content can have a form of its own in a dialog in front of this one.
      if (event.target !== event.currentTarget) return;
      event.preventDefault(); confirm(new FormData(event.currentTarget as HTMLFormElement));
    };
    return () => {
      const content = slots.default?.(), filled = hasContent(content), busy = props.loading ? 'true' : undefined;
      const parts = () => [
        h(DialogBody, () => [h(DialogDescription, { id: `${id}-description` }, () => need('description')), filled && content]),
        h(DialogFooter, () => [
          hasText(props.cancelLabel) && h(Button, { variant: 'secondary', 'aria-disabled': busy, onClick: () => { if (!props.loading) modal.close(); } }, () => props.cancelLabel),
          h(Button, { type: filled ? 'submit' : 'button', variant: props.tone === 'danger' ? 'danger' : 'primary', 'aria-busy': busy, 'aria-disabled': busy, onClick: filled ? undefined : () => confirm(new FormData()) }, () => need('confirmLabel')),
        ]),
      ];
      return [slots.trigger?.(modal.trigger()), h('dialog', mergeProps(attrs, modal.bindings(), { class: 'hw-confirm-dialog', role: 'alertdialog', 'aria-labelledby': attrs['aria-labelledby'] ?? `${id}-title`, 'aria-describedby': attrs['aria-describedby'] ?? `${id}-description` }), [
        h(DialogHeader, { icon: props.icon }, () => h(DialogTitle, { id: `${id}-title`, headingLevel: props.headingLevel }, () => need('title'))),
        filled ? h('form', { ref: form, onSubmit: submit }, parts()) : parts(),
      ])];
    };
  },
});

export interface ConfirmDialogBindings extends ConfirmOptions { open: boolean; 'onUpdate:open': (open: boolean) => void; onConfirm: () => void }
/** Asks from code. The dialog closes with the answer, so work that takes time and shows `loading` uses ConfirmDialog itself. */
export function useConfirm(): {
  /** Asks and waits: `true` after the confirm button, `false` after Cancel or Escape, when the component goes away, and when
   * another question comes before the answer. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** For the one ConfirmDialog that shows the questions: `<ConfirmDialog v-bind="dialogProps" />`. */
  dialogProps: ComputedRef<ConfirmDialogBindings>;
} {
  const question = createConfirmQuestion(), open = ref(false), next = shallowRef<ConfirmOptions>();
  const asked = shallowRef<ConfirmOptions>({ title: '', description: '', confirmLabel: '' });
  const show = (options: ConfirmOptions) => { asked.value = options; open.value = true; };
  // The dialog closes between two questions: a screen reader says a dialog when it opens, not when its text changes.
  watch(next, options => { if (options) { next.value = undefined; show(options); } }, { flush: 'post' });
  onScopeDispose(() => question.answer(false));
  const answer = (confirmed: boolean) => { next.value = undefined; open.value = false; question.answer(confirmed); };
  return {
    confirm: options => question.ask(() => { if (open.value || next.value) { open.value = false; next.value = options; } else show(options); }),
    dialogProps: computed(() => ({ ...asked.value, open: open.value, 'onUpdate:open': (value: boolean) => { if (!value) answer(false); }, onConfirm: () => answer(true) })),
  };
}
