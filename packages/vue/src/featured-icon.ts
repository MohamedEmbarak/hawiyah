import { defineComponent, h, mergeProps, onMounted, onUpdated, ref } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { checkIcon, isDirectionalIcon } from '@hawiyah/core/internal';
import { iconRole } from './icon.js';

/** The Featured icon of the Platforms Code, for an icon that is larger than 24px. It is decoration: the text beside it says
 * what it means. */
export const FeaturedIcon = defineComponent({
  name: 'HwFeaturedIcon', inheritAttrs: false,
  props: {
    icon: { type: String as PropType<IconName>, required: true },
    /** 32, 40, 48 or 56px; `md` without it. */
    size: String as PropType<'sm' | 'md' | 'lg' | 'xl'>,
    /** `primary` without it. */
    tone: String as PropType<'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger'>,
    /** A light ground, an outline or a filled ground; `light` without it. */
    iconStyle: String as PropType<'light' | 'outline' | 'dark'>,
    /** `circle` without it. */
    shape: String as PropType<'circle' | 'square'>,
    /** Whether the icon turns in a right-to-left page. The arrows to the left, to the right and out of the page do so without
     * it; `false` is for a direction that is meant physically, `true` for an arrow of the application. */
    directional: { type: Boolean, default: undefined },
  },
  setup(props, { attrs }) {
    const element = ref<HTMLElement>(), check = () => checkIcon('FeaturedIcon', element.value);
    onMounted(check); onUpdated(check);
    return () => h('span', mergeProps(attrs, { class: 'hw-icon-background', 'data-variant': 'featured', 'data-size': props.size ?? attrs['data-size'], 'data-tone': props.tone ?? attrs['data-tone'], 'data-style': props.iconStyle ?? attrs['data-style'], 'data-shape': props.shape ?? attrs['data-shape'], ...iconRole(attrs) }),
      h('span', { ref: element, class: 'hw-icon', 'data-icon': props.icon, 'data-directional': isDirectionalIcon(props.icon, props.directional) ? 'true' : undefined }));
  },
});
