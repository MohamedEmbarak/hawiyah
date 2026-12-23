import { computed, defineComponent, h, mergeProps, ref } from 'vue';
import { getFragmentHref } from '@hawiyah/core/internal';
import { controlHandle, hasContent, needText, useFragmentLinks } from './shared.js';

const target = {
  /** Id of the element that receives the focus, such as the main landmark. */
  targetId: { type: String, required: true },
} as const;
/** The anchor of SkipLink, for a component that asks for the text under its own name. */
export const SkipLinkAnchor = defineComponent({
  name: 'HwSkipLinkAnchor', inheritAttrs: false, props: target,
  setup(props, { attrs, slots, expose }) {
    const link = ref<HTMLAnchorElement>();
    expose({ element: link });
    useFragmentLinks(() => [link.value]);
    return () => h('a', mergeProps(attrs, { ref: link, class: 'hw-skip-link', href: props.targetId ? getFragmentHref(props.targetId) : undefined }), slots.default?.());
  },
});
/** A link that moves the focus to a part of the page, such as the main content or the search, and leaves the address as it is.
 * It shows only while it has the focus, so it stands first in the page; several follow each other and show one at a time. The
 * text is its default slot, else `skipLabel` of the provider. */
export const SkipLink = defineComponent({
  name: 'HwSkipLink', props: target,
  setup(props, { slots, expose }) {
    const anchor = ref<{ element?: HTMLAnchorElement }>();
    expose(controlHandle(computed(() => anchor.value?.element)));
    return () => {
      const drawn = slots.default?.(), content = hasContent(drawn) ? drawn : needText('SkipLink', 'skipLabel', undefined, 'it has no text of its own');
      return h(SkipLinkAnchor, { ref: anchor, targetId: props.targetId }, () => content);
    };
  },
});
