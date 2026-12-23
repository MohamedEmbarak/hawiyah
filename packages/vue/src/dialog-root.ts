import { computed, defineComponent, h, mergeProps, ref, useId } from 'vue';
import type { PropType, VNode, VNodeChild } from 'vue';
import { toneIcons } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import { Button } from './button.js';
import type { ButtonVariant } from './button.js';
import { mountProp } from './content-mount.js';
import { dialogLook, drawerLook, modalEmits, modalProps, useDialogPart, useModal, useReference } from './dialog-frame.js';
import { FeaturedIcon } from './featured-icon.js';
import { Icon } from './icon.js';
import { controlHandle, hasContent, headingTag, needText, sharedText } from './shared.js';

/** A dialog that the application puts together: this is the native dialog with its behaviour, and the parts go inside. */
export const DialogRoot = defineComponent({
  name: 'HwDialogRoot', inheritAttrs: false,
  props: { ...modalProps, ...dialogLook, mount: mountProp }, emits: modalEmits,
  setup(props, context) {
    const { attrs, slots } = context; const modal = useModal('DialogRoot', props, context);
    return () => [slots.trigger?.(modal.trigger()), h('dialog', mergeProps(attrs, modal.bindings()), modal.present() ? slots.default?.({ close: modal.close }) : undefined)];
  },
});
/** DialogRoot at an edge of the window. */
export const DrawerRoot = defineComponent({
  name: 'HwDrawerRoot', inheritAttrs: false,
  props: { ...modalProps, ...drawerLook, mount: mountProp }, emits: modalEmits,
  setup(props, context) {
    const { attrs, slots } = context; const modal = useModal('DrawerRoot', props, context);
    return () => [slots.trigger?.(modal.trigger()), h('dialog', mergeProps(attrs, modal.bindings()), modal.present() ? slots.default?.({ close: modal.close }) : undefined)];
  },
});
/** Holds the title and, beside it, a DialogClose. It stays in view while the body scrolls. */
export const DialogHeader = defineComponent({
  name: 'HwDialogHeader', inheritAttrs: false,
  props: {
    /** Icon before the title, in the colour of the `tone` of the dialog. A tone brings its own icon; `false` leaves it out. */
    icon: { type: [String, Boolean] as PropType<IconName | false>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const dialog = useDialogPart('DialogHeader');
    return () => {
      const { tone, handle } = dialog.look(), glyph = props.icon ?? (tone && toneIcons[tone]);
      return h('header', mergeProps(attrs, { class: 'hw-dialog-header', 'data-icon': props.icon === false ? 'none' : undefined }), [
        handle && h('span', { class: 'hw-drawer-handle', 'aria-hidden': 'true' }),
        glyph && h(FeaturedIcon, { class: 'hw-dialog-icon', icon: glyph, size: 'lg', tone: tone ?? 'primary' }),
        slots.default?.(),
      ]);
    };
  },
});
/** Names the dialog around it for as long as it is there. */
export const DialogTitle = defineComponent({
  name: 'HwDialogTitle', inheritAttrs: false,
  props: { id: String, /** Level of the heading, 1 to 6. */ headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 } },
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`, id = () => props.id ?? generated; useReference('DialogTitle', 'aria-labelledby', id);
    return () => h(headingTag(props.headingLevel, 2), mergeProps(attrs, { id: id() }), slots.default?.());
  },
});
/** Describes the dialog around it for as long as it is there: a screen reader says it after the title. */
export const DialogDescription = defineComponent({
  name: 'HwDialogDescription', inheritAttrs: false,
  props: { id: String },
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`, id = () => props.id ?? generated; useReference('DialogDescription', 'aria-describedby', id);
    return () => h('p', mergeProps(attrs, { id: id() }), slots.default?.());
  },
});
/** The part of a dialog that scrolls. */
export const DialogBody = defineComponent({
  name: 'HwDialogBody', inheritAttrs: false,
  setup(_, { attrs, slots }) { useDialogPart('DialogBody'); return () => h('div', mergeProps(attrs, { class: 'hw-dialog-body' }), slots.default?.()); },
});
/** Holds the actions, and stays in view while the body scrolls. */
export const DialogFooter = defineComponent({
  name: 'HwDialogFooter', inheritAttrs: false,
  setup(_, { attrs, slots }) { useDialogPart('DialogFooter'); return () => h('footer', mergeProps(attrs, { class: 'hw-dialog-footer' }), slots.default?.()); },
});
/** The button of DialogClose and of the packaged header, which knows its name. Internal: not exported from the package entry. */
export function closeButton(requestClose: (event: Event) => void, given: Record<string, unknown>, content?: VNodeChild): VNode {
  return h(Button, mergeProps(given, { type: 'button', onClick: (event: MouseEvent) => { if (!event.defaultPrevented) requestClose(event); } }), () => content ?? h(Icon, { name: 'cancel-01', size: 'md' }));
}
/** A button that closes the dialog around it, unless a listener of `closeRequest` refuses. Without content it is the button of
 * the header. */
export const DialogClose = defineComponent({
  name: 'HwDialogClose', inheritAttrs: false,
  props: {
    /** Name of the button when it has no content of its own. It then shows the icon. */
    label: String,
    variant: String as PropType<ButtonVariant>, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
  },
  setup(props, { attrs, slots, expose }) {
    const { requestClose } = useDialogPart('DialogClose'), button = ref<{ element: HTMLButtonElement | undefined }>();
    expose(controlHandle(computed(() => button.value?.element)));
    return () => {
      const content = slots.default?.(), filled = hasContent(content), named = filled || hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']);
      const name = named ? attrs['aria-label'] : sharedText('DialogClose', 'closeLabel', props.label) ?? needText('DialogClose', 'label', undefined, 'it has no content');
      return closeButton(requestClose, mergeProps(attrs, { ref: button, variant: props.variant ?? (filled ? 'secondary' : 'ghost'), size: props.size, 'aria-label': name }), filled ? content : undefined);
    };
  },
});
