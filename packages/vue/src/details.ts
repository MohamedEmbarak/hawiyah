import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createAccordionMotion } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';

interface DetailsState {
  open: boolean; disabled?: boolean;
  /** The native group, of which one element is open. */
  name?: string;
}
/** The `details` element of Accordion and Collapsible: the motion of core and the events that ask for a change. `request` hears
 * what the reader or the browser asks for: this state, or without one the other state. The two functions return the
 * properties of the element and of its summary while it renders; `element` and `content` are the refs of the root and of the part that folds. */
export function useDetails(state: () => DetailsState, request: (open?: boolean) => void) {
  const element = ref<HTMLDetailsElement>(), content = ref<HTMLElement>();
  const initialOpen = state().open;
  let motion: AccordionMotion | undefined;
  const start = () => {
    motion?.destroy();
    const { name, open } = state();
    if (name) element.value!.setAttribute('name', name); else element.value!.removeAttribute('name');
    motion = createAccordionMotion(element.value!, content.value!, request, { disabled: () => Boolean(state().disabled) });
    motion.setOpen(open, true);
  };
  onMounted(() => {
    // The reader, or a link to what is inside, may have opened the element of the server before this script ran.
    const details = element.value!, opened = details.open && !state().open;
    start(); if (opened) { details.open = true; motion!.nativeToggle(); }
  });
  watch(() => state().name, () => { if (element.value) start(); }, { flush: 'post' });
  watch(() => state().open, next => motion?.setOpen(next), { flush: 'post' });
  watch(() => state().disabled, () => motion?.refresh(), { flush: 'post' });
  onBeforeUnmount(() => motion?.destroy());
  // A link, button or form control inside a rich title acts on its own and does not toggle.
  const press = (event: MouseEvent) => {
    if ((event.target as Element).closest('a,button,input,select,textarea')) return;
    event.preventDefault(); if (!state().disabled) request();
  };
  return {
    element,
    details: () => ({ ref: element, name: state().name, open: initialOpen, onToggle: () => motion?.nativeToggle() }),
    summary: () => ({ 'aria-disabled': state().disabled || undefined, onClick: press }),
    content,
  };
}
