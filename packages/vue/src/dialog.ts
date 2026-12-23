import { defineComponent, h, mergeProps, onBeforeUnmount, ref, useId, watchEffect } from 'vue';
import type { PropType, Slot, SlotsType } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import { restoreFocusAfterClose } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { dialogOwner, headingTag, needText, useTextOwner, useValue } from './shared.js';
import type { ModalTrigger } from './shared.js';

export const Dialog = defineComponent({
  name: 'HwDialog', inheritAttrs: false,
  props: { open: { type: Boolean, default: undefined }, defaultOpen: Boolean, title: { type: String, required: true }, description: String, closeLabel: String, closeOnBackdrop: { type: Boolean, default: true },
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 } },
  emits: { 'update:open': (_open: boolean) => true },
  slots: Object as SlotsType<{ trigger?: Slot<ModalTrigger>; default?: Slot<{ close: () => void }>; footer?: Slot<{ close: () => void }> }>,
  setup(props, { attrs, slots, emit, expose }) {
    const id = `hw-${useId()}`, owner = useTextOwner(dialogOwner, 'Dialog');
    const element = ref<HTMLDialogElement>();
    const model = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
    let previousFocus: HTMLElement | null = null;
    // The activated trigger. Safari does not focus a button that is clicked, so the browser has nothing to return to.
    let opener: HTMLElement | null = null;
    let backdropStarted = false;
    const close = () => { backdropStarted = false; model.set(false); };
    const show = (trigger?: HTMLElement | Event) => { backdropStarted = false; opener = (trigger instanceof Event ? trigger.currentTarget as HTMLElement | null : trigger) ?? null; model.set(true); };
    const returnFocus = () => { if (element.value) restoreFocusAfterClose(element.value, opener ?? previousFocus, previousFocus); opener = null; };
    watchEffect(() => {
      const dialog = element.value;
      if (!dialog) return;
      if (model.value.value && !dialog.open) {
        backdropStarted = false;
        previousFocus = dialog.ownerDocument.activeElement as HTMLElement | null;
        dialog.showModal();
      } else if (!model.value.value && dialog.open) { backdropStarted = false; dialog.close(); returnFocus(); }
    }, { flush: 'post' });
    onBeforeUnmount(() => { if (element.value?.open) { element.value.close(); returnFocus(); } });
    expose({ element, show, close });
    // The shape of the Popover and Menu slot. A modal dialog hides its trigger, so nothing on it says whether the dialog is open.
    const triggerAttrs = { 'aria-haspopup': 'dialog' as const, onClick: (event: MouseEvent) => show(event) };
    return () => [slots.trigger?.({ attrs: triggerAttrs, open: model.value.value }), h('dialog', mergeProps(attrs, {
      ref: element, class: 'hw-dialog', 'aria-labelledby': attrs['aria-labelledby'] ?? `${id}-title`, 'aria-describedby': attrs['aria-describedby'] ?? (props.description ? `${id}-description` : undefined),
      onCancel: (event: Event) => { backdropStarted = false; if (!event.defaultPrevented) { event.preventDefault(); close(); } },
      // The event comes in a later task: a dialog that is open again by then has not closed.
      onClose: () => { if (element.value?.open) return; backdropStarted = false; if (model.value.value) close(); returnFocus(); },
      onPointerdown: (event: PointerEvent) => {
        const bounds = element.value!.getBoundingClientRect();
        backdropStarted = !event.defaultPrevented && event.button === 0 && event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      },
      onPointercancel: () => { backdropStarted = false; },
      onClick: (event: MouseEvent) => {
        const started = backdropStarted; backdropStarted = false;
        if (event.defaultPrevented || !props.closeOnBackdrop || !started || event.target !== event.currentTarget) return;
        const bounds = element.value!.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      },
    }), [
      h('header', { class: 'hw-dialog-header' }, [h(headingTag(props.headingLevel, 2), { id: `${id}-title` }, props.title), h(Button, { variant: 'ghost', 'aria-label': needText(owner, 'closeLabel', props.closeLabel), onClick: close }, () => h(Icon, { name: 'cancel-01', size: 'md' }))]),
      h('div', { class: 'hw-dialog-body' }, [props.description && h('p', { id: `${id}-description` }, props.description), slots.default?.({ close })]),
      slots.footer && h('footer', { class: 'hw-dialog-footer' }, slots.footer({ close })),
    ])];
  },
});
