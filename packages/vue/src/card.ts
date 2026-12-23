import { defineComponent, h, inject, isVNode, mergeProps, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, ref, useId } from 'vue';
import type { InjectionKey, PropType, VNode } from 'vue';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { checkCard, createCardDetails, getCardControl, hasText, isDisabled } from '@hawiyah/core/internal';
import type { CardDetails } from '@hawiyah/core/internal';
import { FeaturedIcon } from './featured-icon.js';
import { controlHandle, cssValue, hasContent, headingTag, needText, useValue } from './shared.js';

type Attributes = Record<string, unknown>;
const cardVariant = String as PropType<'default' | 'flat' | 'elevated' | 'outlined' | 'ghost'>;
const cardRootProps = {
  variant: cardVariant,
  /** Where the picture stands, `top` without it. With `start` the rest of the card stands in `div.hw-card-content`. */
  mediaPlacement: String as PropType<'top' | 'bottom' | 'start'>,
  /** Gives the card the look of one that cannot be used, and its CardLink that state. */
  disabled: Boolean,
} as const;

/** What the parts of a card know of the card around them. `base` starts the ids. */
interface CardOwner { base(): string; titleId(): string; disabled(): boolean; /** Id of the text that says why. */ reason(): string | undefined; nameTitle(id: string | undefined): void; link(present: boolean): void }
const cardKey: InjectionKey<CardOwner> = Symbol('hawiyah-card');
const cardTitleKey: InjectionKey<boolean> = Symbol('hawiyah-card-title');

/** The root of a card, for the components that write one. Called in setup. `root` renders it; `action` says that the card
 * writes its link itself. The exposed `focus()` goes to the link of the card or to its button. */
export function useCard(props: { readonly variant?: string; readonly mediaPlacement?: string; readonly disabled?: boolean; readonly disabledReason?: string }, attrs: Attributes, expose: (exposed: object) => void) {
  const element = ref<HTMLElement>(); expose(controlHandle(element, getCardControl));
  const generated = `hw-card-${useId()}`, named = ref<string>(), linked = ref(false);
  // The attributes are not reactive: the parts are told here when the id of the card changes.
  const base = ref(String(attrs.id ?? generated)); onBeforeUpdate(() => { base.value = String(attrs.id ?? generated); });
  const owner: CardOwner = {
    base: () => base.value, titleId: () => named.value ?? `${base.value}-title`, disabled: () => Boolean(props.disabled), reason: () => props.disabled && hasText(props.disabledReason) ? `${base.value}-reason` : undefined,
    nameTitle: id => { named.value = id; }, link: present => { linked.value = present; },
  };
  provide(cardKey, owner);
  const root = (children: unknown[], action = false, className?: string): VNode => {
    const { onClick, ...rest } = attrs;
    return h('article', mergeProps(rest, {
      ref: element,
      class: ['hw-card', (action || linked.value) && 'hw-card-action', className],
      'data-variant': props.variant ?? attrs['data-variant'], 'data-media-placement': props.mediaPlacement, 'data-disabled': props.disabled || undefined,
      onClick: (event: MouseEvent) => {
        if (props.disabled) { event.preventDefault(); event.stopPropagation(); return; }
        for (const handler of Array.isArray(onClick) ? onClick : [onClick]) if (typeof handler === 'function') handler(event);
      },
    }), children as VNode[]);
  };
  return { owner, root };
}
/** The bare card: it holds the parts that the application puts in it. Its title has the id `{id}-title`. */
export const CardRoot = defineComponent({
  name: 'HwCardRoot', inheritAttrs: false, props: cardRootProps,
  setup(props, { attrs, slots, expose }) { const card = useCard(props, attrs, expose); return () => card.root([slots.default?.()]); },
});
/** The picture of a card. It is content: its image has an alternative text, empty when it only decorates. */
export const CardMedia = defineComponent({
  name: 'HwCardMedia', inheritAttrs: false,
  props: { /** A CSS ratio, such as `16/9`. The picture or the video fills the place. */ ratio: String },
  setup(props, { attrs, slots }) { return () => h('div', mergeProps(props.ratio ? cssValue('--hw-card-media-ratio', props.ratio) : {}, attrs, { class: 'hw-card-media' }), slots.default?.()); },
});
/** `#actions` holds at most two icon buttons, or one menu, at the end of the title. */
export const CardHeader = defineComponent({
  name: 'HwCardHeader', inheritAttrs: false,
  setup(_, { attrs, slots }) { return () => {
    const actions = slots.actions?.(), present = hasContent(actions);
    return h('header', mergeProps(attrs, { class: 'hw-card-header', 'data-orientation': 'vertical', 'data-actions': present ? 'true' : undefined }), [slots.default?.(), present && h('div', { class: 'hw-card-actions' }, actions)]);
  }; },
});
/** The title of a card. Its id is the one that CardLink reads; an `id` given here wins. */
export const CardTitle = defineComponent({
  name: 'HwCardTitle', inheritAttrs: false,
  props: { /** Level of the title, 1 to 6. */ headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 } },
  setup(props, { attrs, slots }) {
    const card = inject(cardKey, undefined), name = () => { if (card) card.nameTitle(attrs.id === undefined ? undefined : String(attrs.id)); };
    provide(cardTitleKey, true); name(); onBeforeUpdate(name); onBeforeUnmount(() => card?.nameTitle(undefined));
    return () => h(headingTag(props.headingLevel, 3), mergeProps({ id: card?.titleId() }, attrs, { class: 'hw-card-title' }), slots.default?.());
  },
});
const part = (name: string, tag: string, className: string) => defineComponent({ name, inheritAttrs: false, setup(_, { attrs, slots }) { return () => h(tag, mergeProps(attrs, { class: className }), slots.default?.()); } });
export const CardDescription = part('HwCardDescription', 'div', 'hw-card-description');
export const CardBody = part('HwCardBody', 'div', 'hw-card-body');
export const CardFooter = part('HwCardFooter', 'footer', 'hw-card-footer');
/** The featured icon of a card, above its title. It is decoration: the title says what the card is. */
export const CardIcon = defineComponent({
  name: 'HwCardIcon', inheritAttrs: false,
  props: {
    icon: { type: String as PropType<IconName>, required: true },
    /** 40, 48 or 56px. */
    size: { type: String as PropType<'md' | 'lg' | 'xl'>, default: 'lg' },
    tone: { type: String as PropType<'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger'>, default: 'primary' },
    iconStyle: { type: String as PropType<'light' | 'outline' | 'dark'>, default: 'light' },
  },
  setup(props, { attrs }) { return () => h(FeaturedIcon, { ...attrs, ...props, class: ['hw-card-icon', attrs.class] }); },
});
/** The anchor of a card. While it is disabled it takes the focus only with a reason that can be read. */
export function cardAnchor(card: CardOwner | undefined, { href, disabled, ...attrs }: Attributes & { href?: string; disabled?: boolean }, content?: unknown): VNode {
  const unavailable = disabled || card?.disabled(), reason = unavailable ? card?.reason() : undefined;
  const activation = (name: string) => (event: MouseEvent) => {
    if (unavailable) { event.preventDefault(); event.stopPropagation(); return; }
    const handlers = attrs[name]; for (const handler of Array.isArray(handlers) ? handlers : [handlers]) if (typeof handler === 'function') handler(event);
  };
  return h('a', { 'aria-describedby': reason, ...attrs, href: unavailable ? undefined : href, role: unavailable ? 'link' : attrs.role, 'aria-disabled': unavailable || undefined, tabindex: unavailable ? reason ? 0 : -1 : attrs.tabindex, onClick: activation('onClick'), onAuxclick: activation('onAuxclick') }, content as VNode[]);
}
/** The one link of a card, whose area is the whole card. In CardTitle it is the title; elsewhere it is a button that is read
 * with the title. */
export const CardLink = defineComponent({
  name: 'HwCardLink', inheritAttrs: false,
  props: { href: String, /** A link is disabled with its card, too. */ disabled: Boolean },
  setup(props, { attrs, slots, expose }) {
    const card = inject(cardKey, undefined), title = inject(cardTitleKey, false), element = ref<HTMLElement>();
    // A disabled link takes the focus only with a reason that can be read.
    expose(controlHandle(element, link => isDisabled(link) && link.tabIndex < 0 ? undefined : link));
    onMounted(() => card?.link(true)); onBeforeUnmount(() => card?.link(false));
    return () => {
      const button = !title, id = attrs.id ?? (button && card ? `${card.base()}-action` : undefined);
      return cardAnchor(card, { ...mergeProps(button ? { 'data-variant': 'secondary', 'aria-labelledby': card && !hasText(attrs['aria-label']) ? `${String(id)} ${card.titleId()}` : undefined } : {}, attrs, { id, class: [button && 'hw-button', 'hw-card-link'] }), ...props, ref: element }, slots.default?.());
    };
  },
});

export const Card = defineComponent({
  name: 'HwCard', inheritAttrs: false,
  props: {
    ...cardRootProps,
    /** The name of a packaged icon, above the title. For another size, tone or style write a CardIcon in `#header`. */
    icon: String as PropType<IconName>,
    title: String,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
    description: String,
    /** Makes the card one link: a button in the foot with `actionLabel`, else the title. The whole card is its target; the
     * other controls in it stay usable. */
    href: String, target: String, rel: String,
    /** Text of the button that leads to `href`. It is read with the title. */
    actionLabel: String,
    /** Why the card is disabled. It stands below the description. */
    disabledReason: String,
    /** Text of the button that opens `#details`, while they are closed; required with them. A card with `href` does not open. */
    expandLabel: String,
    /** Text of the button while the details are open; required with `#details`. */
    collapseLabel: String,
    expanded: { type: Boolean, default: undefined }, defaultExpanded: Boolean,
  },
  emits: { 'update:expanded': (_expanded: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const { owner, root } = useCard(props, attrs, expose), model = useValue(() => props.expanded, props.defaultExpanded, expanded => emit('update:expanded', expanded));
    return () => {
      const id = owner.base(), linked = props.href !== undefined, titled = hasText(props.title), start = props.mediaPlacement === 'start', bottom = props.mediaPlacement === 'bottom';
      const media = slots.media?.(), details = slots.details?.(), actions = slots.actions?.(), children = slots.default?.();
      const moves = hasContent(details), opens = moves && !linked, acting = hasContent(actions), reason = owner.reason();
      const stacked = Boolean(titled || props.icon || hasText(props.description) || acting || reason), action = linked && hasText(props.actionLabel);
      checkCard('Card', { href: linked, named: titled || action || hasText(attrs['aria-label']) || hasText(attrs['aria-labelledby']), details: moves });
      // A link without a text of its own is named by what the card says.
      const speaking = linked && !titled && !action ? `${id}-${stacked || slots.header ? 'header' : 'body'}` : undefined;
      // Both texts are asked for at once. Without them there is no button, and the part is open.
      const more = opens ? needText('Card', 'expandLabel', props.expandLabel, 'details are given') : undefined, less = opens ? needText('Card', 'collapseLabel', props.collapseLabel, 'details are given') : undefined;
      const open = model.value.value, label = more && less ? open ? less : more : undefined;
      const link = { href: props.href, target: props.target, rel: props.rel };
      const picture = hasContent(media) && cardMedia(media!);
      const content = [
        (stacked || slots.header) && h('header', { class: 'hw-card-header', id: speaking, 'data-orientation': stacked ? 'vertical' : undefined, 'data-actions': acting ? 'true' : undefined }, [
          props.icon && h(CardIcon, { icon: props.icon }),
          titled && h(CardTitle, { headingLevel: props.headingLevel }, () => linked && !action ? cardAnchor(owner, { ...link, class: 'hw-card-link' }, props.title) : props.title),
          hasText(props.description) && h(CardDescription, null, () => props.description),
          reason && h('p', { class: 'hw-card-reason', id: reason }, props.disabledReason),
          slots.header?.(),
          acting && h('div', { class: 'hw-card-actions' }, actions),
        ]),
        (hasContent(children) || !(picture || stacked || opens || action)) && h('div', { class: 'hw-card-body', id: stacked || slots.header ? undefined : speaking }, children),
        label && h('div', { class: 'hw-card-expand' }, [h('button', { type: 'button', class: 'hw-button', id: `${id}-expand`, 'data-variant': 'link', 'data-size': 'sm', 'aria-expanded': open, 'aria-controls': `${id}-details`, 'aria-labelledby': titled ? `${id}-expand ${owner.titleId()}` : undefined, 'aria-describedby': reason, 'aria-disabled': props.disabled || undefined, onClick: () => { if (!props.disabled) model.set(!model.asked()); } }, label)]),
        opens && (label ? h(DetailsRegion, { id: `${id}-details`, open, disabled: props.disabled, held: () => model.value.value, onFound: () => model.set(true) }, () => details) : h('div', { class: 'hw-card-details', id: `${id}-details` }, details)),
        (action || slots.footer) && h('footer', { class: 'hw-card-footer' }, [action && cardAnchor(owner, { ...link, class: 'hw-button hw-card-link', id: `${id}-action`, 'data-variant': 'secondary', 'aria-labelledby': titled ? `${id}-action ${owner.titleId()}` : undefined }, props.actionLabel), slots.footer?.()]),
      ];
      return root([
        !bottom && picture,
        ...(picture && start ? [h('div', { class: 'hw-card-content' }, content)] : content),
        speaking && cardAnchor(owner, { ...link, class: 'hw-card-link', 'aria-label': attrs['aria-label'], 'aria-labelledby': attrs['aria-labelledby'] ?? (attrs['aria-label'] ? undefined : speaking) }),
        bottom && picture,
      ], linked);
    };
  },
});
/** A CardMedia that the application writes is the picture itself; anything else gets its place. */
function cardMedia(content: VNode[]): VNode {
  const written = content.filter(hasContent), [first] = written;
  return written.length === 1 && isVNode(first) && first.type === CardMedia ? first : h('div', { class: 'hw-card-media' }, content);
}
/** After mount the state of the region belongs to core, which keeps it on the page while it closes. */
const DetailsRegion = defineComponent({
  name: 'HwCardDetails', props: { id: String, open: Boolean, disabled: Boolean, held: { type: Function as PropType<() => boolean>, required: true } }, emits: ['found'],
  setup(props, { slots, emit }) {
    const element = ref<HTMLElement>(), closed = !props.open;
    let details: CardDetails | undefined;
    const show = () => details?.set(props.open, props.disabled);
    onMounted(() => {
      const region = element.value!;
      // An application can refuse what the search of the browser has opened. No render follows then.
      details = createCardDetails(region.previousElementSibling!.querySelector('button')!, region, () => { emit('found'); void nextTick(() => details?.set(props.held(), props.disabled)); });
      show();
    });
    onUpdated(show); onBeforeUnmount(() => details?.destroy());
    return () => h('div', { ref: element, class: 'hw-card-details', id: props.id, hidden: closed ? 'until-found' : undefined }, slots.default?.());
  },
});
