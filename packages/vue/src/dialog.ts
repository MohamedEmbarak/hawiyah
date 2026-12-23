import { defineComponent, h, mergeProps, useId } from 'vue';
import type { ExtractPropTypes, PropType, Slots, VNodeChild } from 'vue';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { mountProp } from './content-mount.js';
import { dialogLook, modalEmits, modalProps, useModal } from './dialog-frame.js';
import { closeButton, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog-root.js';
import { dialogOwner, needText, useTextOwner } from './shared.js';

/** What the packaged dialogs take, whatever their look. */
export const dialogProps = {
  ...modalProps, title: { type: String, required: true }, description: String,
  /** Whether the header has a close button. Without it the content needs an action that closes the dialog. */
  showCloseButton: { type: Boolean, default: true },
  /** Name of the header close button, required while the button is there. */
  closeLabel: String,
  /** Level of the title, 1 to 6. */
  headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
} as const;
/** Icon before the title, in the colour of `tone`. A tone brings its own icon; `false` leaves it out. */
export const iconProp = { type: [String, Boolean] as PropType<IconName | false>, default: undefined };
/** The packaged dialog: the parts in their usual places. Dialog and Drawer are made of it. `owner` is the component whose
 * texts it reads. Internal: not exported from the package entry. */
export function useDialogPanel(owner: string, props: Readonly<ExtractPropTypes<typeof dialogProps>> & Parameters<typeof useModal>[1] & { icon?: IconName | false }, context: Parameters<typeof useModal>[2] & { slots: Slots }): () => VNodeChild {
  const { attrs, slots } = context; const id = `hw-${useId()}`, modal = useModal(owner, props, context), { close, present } = modal;
  return () => [slots.trigger?.(modal.trigger()), h('dialog', mergeProps(attrs, modal.bindings(), { 'aria-labelledby': attrs['aria-labelledby'] ?? `${id}-title`, 'aria-describedby': attrs['aria-describedby'] ?? (props.description ? `${id}-description` : undefined) }), [
    h(DialogHeader, { icon: props.icon }, () => [h(DialogTitle, { id: `${id}-title`, headingLevel: props.headingLevel }, () => props.title), props.showCloseButton && closeButton(modal.requestClose, { variant: 'ghost', 'aria-label': needText(owner, 'closeLabel', props.closeLabel) })]),
    h(DialogBody, () => [props.description && h(DialogDescription, { id: `${id}-description` }, () => props.description), present() && slots.default?.({ close })]),
    present() && slots.footer && h(DialogFooter, () => slots.footer!({ close })),
  ])];
}
export const Dialog = defineComponent({
  name: 'HwDialog', inheritAttrs: false,
  props: { ...dialogProps, ...dialogLook, icon: iconProp, mount: mountProp }, emits: modalEmits,
  setup: (props, context) => useDialogPanel(useTextOwner(dialogOwner, 'Dialog'), props, context),
});
