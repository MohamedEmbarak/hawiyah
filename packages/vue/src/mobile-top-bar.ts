import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import { Icon } from './icon.js';
import { headingTag, listener, listens, needText } from './shared.js';

export const MobileTopBar = defineComponent({
  name: 'HwMobileTopBar', inheritAttrs: false,
  props: {
    title: { type: String, required: true }, subtitle: String,
    variant: String as PropType<'main' | 'internal'>,
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 1 },
    /** Where the back link leads. It works without a script, so it wins over a `back` listener; a router takes its click through `bindLinkNavigation`. */
    backHref: String,
    /** Name of the back link or button. Needed with `backHref` and with a `back` listener. */
    backLabel: String,
    /** Prints `backLabel` beside the arrow. */
    showBackLabel: Boolean,
    /** While `@back` is bound the bar has a back button, for a step that has no address of its own. What it does is the application's: the bar never moves the history. */
    onBack: listener<[]>(),
  },
  setup(props, { attrs, slots, emit }) {
    const back = () => {
      const name = needText('MobileTopBar', 'backLabel', props.backLabel, props.backHref ? 'backHref is set' : 'a back listener is bound');
      const control = { class: 'hw-mobile-top-bar-back', 'aria-label': props.showBackLabel ? undefined : name };
      const content = [h(Icon, { name: 'arrow-left-01' }), props.showBackLabel && name ? h('span', { class: 'hw-mobile-top-bar-back-label' }, name) : undefined];
      return props.backHref ? h('a', { ...control, href: props.backHref }, content) : h('button', { ...control, type: 'button', onClick: () => emit('back') }, content);
    };
    return () => h('header', mergeProps(attrs, { class: 'hw-mobile-top-bar', 'data-variant': props.variant ?? attrs['data-variant'] }), [
      (slots.leading || props.backHref || listens(props.onBack)) && h('div', { class: 'hw-mobile-top-bar-leading' }, slots.leading?.() ?? [back()]),
      h('div', { class: 'hw-mobile-top-bar-copy' }, [h(headingTag(props.headingLevel, 1), { class: 'hw-mobile-top-bar-title' }, slots.title?.() ?? props.title), (props.subtitle || slots.subtitle) && h('p', { class: 'hw-mobile-top-bar-subtitle' }, slots.subtitle?.() ?? props.subtitle)]),
      slots.actions && h('div', { class: 'hw-mobile-top-bar-actions' }, slots.actions()), slots.default?.(),
    ]);
  },
});
