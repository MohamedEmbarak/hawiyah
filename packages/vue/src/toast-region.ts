import { defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { PropType } from "vue";
import { bindToastSwipe, prepareToastDismissFocus } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { rootLabel, textOf } from "./shared.js";

export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  urgent?: boolean;
  dismissible?: boolean;
}
type ToastDismissHandler = (id: string) => void;
const dismissListener = [Function, Array] as PropType<ToastDismissHandler | ToastDismissHandler[]>;
function listens(handler: ToastDismissHandler | ToastDismissHandler[] | undefined) {
  return typeof handler === 'function' || !!handler?.length;
}
export const ToastRegion = defineComponent({
  name: 'HwToastRegion', inheritAttrs: false,
  props: {
    messages: {type: Array as PropType<readonly ToastMessage[]>, required: true},
    label: String,
    getDismissLabel: [String, Function] as PropType<string | ((message: ToastMessage) => string)>,
    variant: String as PropType<'default' | 'inline' | 'banner'>,
    position: String as PropType<'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'>,
    // A listener is also a rendering input: adding/removing it must update the action.
    onDismiss: dismissListener,
    onDismissOnce: dismissListener,
  },
  setup(props, {attrs, emit}) {
    const region = ref<HTMLElement>();
    const onceUsed = ref(false);
    const dismiss = (notice: HTMLElement | null, id: string) => {
      const recover = region.value && notice ? prepareToastDismissFocus(region.value, notice) : undefined;
      try { emit('dismiss', id); } finally {
        if (listens(props.onDismissOnce)) onceUsed.value = true;
        if (recover) void nextTick(recover);
      }
    };
    let endSwipe: (() => void) | undefined;
    onMounted(() => { endSwipe = bindToastSwipe(region.value!, notice => dismiss(notice, notice.dataset.hwToast!)); });
    onBeforeUnmount(() => endSwipe?.());
    const render = (urgent: boolean, banner: boolean) => props.messages
      .filter(message => Boolean(message.urgent) === urgent)
      .map(message => h('article', {key: message.id, class: 'hw-toast', 'data-hw-toast': message.id, 'data-tone': message.tone ?? 'info'}, [
        banner && h('span', {class: 'hw-toast-icon', 'aria-hidden': 'true'}),
        h('div', {class: 'hw-toast-content'}, [message.title && h('strong', message.title), h('p', message.message)]),
        message.dismissible !== false && (listens(props.onDismiss) || (!onceUsed.value && listens(props.onDismissOnce))) && h(Button, {
          type: 'button', variant: 'ghost', class: 'hw-toast-dismiss', 'data-hw-dismiss': '', 'aria-label': textOf('ToastRegion', 'getDismissLabel', props.getDismissLabel, [message], 'a message can be dismissed'),
          onClick: (event: MouseEvent) => dismiss((event.currentTarget as HTMLElement).closest('article'), message.id),
        }, () => h(Icon, { name: 'cancel-01', size: 'md' })),
      ]));
    return () => {
      const variant = props.variant ?? attrs['data-variant'];
      return h('section', mergeProps(attrs, {ref: region, class: 'hw-toast-region', tabindex: attrs.tabindex ?? -1, 'aria-label': rootLabel('ToastRegion', props.label, attrs), 'data-variant': variant, 'data-position': props.position ?? attrs['data-position']}), [
        h('div', {role: 'status', 'aria-live': 'polite', 'aria-relevant': 'additions text', 'data-hw-live': 'polite'}, render(false, variant === 'banner')),
        h('div', {role: 'alert', 'aria-live': 'assertive', 'aria-relevant': 'additions text', 'data-hw-live': 'assertive'}, render(true, variant === 'banner')),
      ]);
    };
  },
});
