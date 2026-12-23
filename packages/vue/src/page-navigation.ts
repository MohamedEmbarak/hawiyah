import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { Icon } from './icon.js';
import { rootLabel } from './shared.js';

export interface PageNavigationLink {
  href: string;
  /** Which page it is, such as "Previous page". */
  label: string;
  /** The title of that page. It follows `label` in the name of the link. */
  title?: string;
}
/** What a link shows after its icon. The space parts the two words of its name. */
const words = ({ label, title }: PageNavigationLink) => [h('span', { class: 'hw-page-navigation-direction' }, label), ...(title ? [' ', h('span', { class: 'hw-page-navigation-title' }, title)] : [])];
/** Plain links to the page before and the page after this one. Without either of them there is nothing. */
export const PageNavigation = defineComponent({
  name: 'HwPageNavigation', inheritAttrs: false,
  props: {
    label: String,
    /** The page before this one. The first page has none. */
    previous: Object as PropType<PageNavigationLink>,
    /** The page after this one. The last page has none. */
    next: Object as PropType<PageNavigationLink>,
  },
  setup(props, { attrs }) {
    return () => {
      const { previous, next } = props;
      return previous || next ? h('nav', mergeProps({ 'aria-label': rootLabel('PageNavigation', props.label, attrs) }, attrs, { class: 'hw-page-navigation' }), [
        previous && h('a', { class: 'hw-page-navigation-link', 'data-hw-previous': '', rel: 'prev', href: previous.href }, [h(Icon, { name: 'arrow-left-01' }), ...words(previous)]),
        next && h('a', { class: 'hw-page-navigation-link', 'data-hw-next': '', rel: 'next', href: next.href }, [h(Icon, { name: 'arrow-right-01' }), ...words(next)]),
      ]) : null;
    };
  },
});
