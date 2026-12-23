import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, useId } from "vue";
import type { PropType } from "vue";
import type { ToastMessage } from "@hawiyah/core";
import { getToastDuration, getToastIcon, observeToastRegion } from "@hawiyah/core/internal";
import type { ToastRegionObserver } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { listener, listens, ownText, rootLabel, textOf } from "./shared.js";
import { Spinner } from "./spinner.js";

export type { ToastAction, ToastMessage } from "@hawiyah/core";

export const ToastRegion = defineComponent({
  name: 'HwToastRegion', inheritAttrs: false,
  props: {
    messages: {type: Array as PropType<readonly ToastMessage[]>, required: true},
    label: String,
    getDismissLabel: [String, Function] as PropType<string | ((message: ToastMessage) => string)>,
    variant: String as PropType<'default' | 'inline' | 'banner'>,
    /** A word for the tone, such as "Error:", which a screen reader hears before the message. Give it when the titles and messages do not say it
     * themselves. */
    getToneLabel: Function as PropType<(tone: NonNullable<ToastMessage['tone']>) => string>,
    /** Where the messages stand in the window: `top-end` without it. `inline` leaves them in the flow of the page, as the variant `inline` does. A page with a header that stays at the top sets `--hw-toast-header-offset`. */
    position: String as PropType<'inline' | 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end'>,
    /** Milliseconds after which a message leaves by itself, 5000 or more. A message can have a time of its own. Without one it stays, and so does
     * every message that is urgent, that has the tone `danger` or an action, or that cannot be dismissed. The time stops while the reader is
     * at the messages or away from the page. At the end @expire hears of it, and without a listener for it @dismiss. */
    duration: Number,
    /** Keys that move the focus to the messages, and back from there, in the format of `aria-keyshortcuts`: "F8", "Alt+T". They work while a
     * message is shown. Escape leads back as well. Tell people the keys, for example in the label: "Notifications, F8". */
    shortcut: String,
    // A listener is also a rendering input: adding/removing it must update the action.
    onDismiss: listener<[id: string]>(),
    onDismissOnce: listener<[id: string]>(),
    onExpire: listener<[id: string]>(),
    // An action without href is a button that is rendered only while @action is bound. When the application takes the message away in response,
    // the focus goes on to the next one.
    onAction: listener<[id: string]>(),
  },
  setup(props, {attrs, emit}) {
    const generated = `hw-${useId()}`;
    const region = ref<HTMLElement>();
    const onceUsed = ref(false);
    /** What stays while a modal dialog is in front of the region. */
    const held = shallowRef<readonly ToastMessage[] | null>(null);
    let observer: ToastRegionObserver<ToastMessage> | undefined;
    const dismisses = () => listens(props.onDismiss) || (!onceUsed.value && listens(props.onDismissOnce));
    const dismiss = (id: string) => { try { emit('dismiss', id); } finally { if (listens(props.onDismissOnce)) onceUsed.value = true; } };
    onMounted(() => {
      observer = observeToastRegion<ToastMessage>(region.value!, {
        getDuration: id => { const message = props.messages.find(item => item.id === id); return message && (dismisses() || listens(props.onExpire)) ? getToastDuration(message, props.duration) : null; },
        onExpire: id => { if (listens(props.onExpire)) emit('expire', id); else dismiss(id); },
        onHold: messages => { held.value = messages; },
        getShortcut: () => props.shortcut,
      });
      observer.sync(props.messages);
    });
    onUpdated(() => observer?.sync(props.messages));
    onBeforeUnmount(() => observer?.destroy());
    const render = (urgent: boolean) => (held.value ?? props.messages)
      .filter(message => Boolean(message.urgent) === urgent)
      .map(message => {
        const tone = message.tone ?? 'info', icon = getToastIcon(message), word = ownText('ToastRegion', 'getToneLabel', props.getToneLabel)?.(tone);
        const action = message.action && (message.action.href != null || listens(props.onAction)) ? message.action : undefined;
        // Two messages can have the same action, so each action is described by its message.
        const contentId = action && `${attrs.id ?? generated}-${encodeURIComponent(message.id)}`;
        const actionProps = {'data-hw-toast-action': '', 'aria-describedby': contentId};
        return h('article', {key: message.id, class: 'hw-toast', 'data-hw-toast': message.id, 'data-tone': tone}, [
        message.loading ? h(Spinner, {'aria-hidden': 'true', class: 'hw-toast-icon'}) : icon && h(Icon, {name: icon, class: 'hw-toast-icon'}),
        h('div', {class: 'hw-toast-content', id: contentId, 'aria-atomic': 'true'}, [word && h('span', {class: 'hw-sr-only'}, `${word} `), message.title && h('strong', message.title), h('p', message.message)]),
        action && h('div', {class: 'hw-toast-actions'}, [action.href != null
          ? h('a', {class: 'hw-link', href: action.href, ...actionProps}, action.label)
          : h(Button, {type: 'button', variant: 'outline', size: 'sm', ...actionProps, onClick: (event: MouseEvent) => { observer?.prepareFocus(event.currentTarget as HTMLElement); emit('action', message.id); }}, () => action.label)]),
        message.dismissible !== false && dismisses() && h(Button, {
          type: 'button', variant: 'ghost', class: 'hw-toast-dismiss', 'data-hw-dismiss': '', 'aria-label': textOf('ToastRegion', 'getDismissLabel', props.getDismissLabel, [message], 'a message can be dismissed'),
          onClick: (event: MouseEvent) => { observer?.prepareFocus(event.currentTarget as HTMLElement); dismiss(message.id); },
        }, () => h(Icon, { name: 'cancel-01', size: 'md' })),
      ]); });
    return () => {
      const variant = props.variant ?? attrs['data-variant'];
      return h('section', mergeProps(attrs, {ref: region, class: 'hw-toast-region', tabindex: attrs.tabindex ?? -1, 'aria-label': rootLabel('ToastRegion', props.label, attrs), 'aria-keyshortcuts': props.shortcut || attrs['aria-keyshortcuts'], 'data-variant': variant, 'data-position': props.position ?? attrs['data-position']}), [
        h('div', {role: 'alert', 'aria-live': 'assertive', 'aria-atomic': 'false', 'aria-relevant': 'additions text', 'data-hw-live': 'assertive'}, render(true)),
        h('div', {role: 'status', 'aria-live': 'polite', 'aria-atomic': 'false', 'aria-relevant': 'additions text', 'data-hw-live': 'polite'}, render(false)),
      ]);
    };
  },
});
