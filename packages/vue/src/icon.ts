import { defineComponent, h, mergeProps, onMounted, onUpdated, ref } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { checkIcon, isDirectionalIcon } from '@hawiyah/core/internal';
import { optionalText } from './shared.js';

/** An icon with a name is an image. Without one it is decoration, and hidden from assistive technology. */
export function iconRole(attrs: Record<string, unknown>, label?: string) {
  const name = optionalText(attrs['aria-label']) ?? optionalText(label);
  return name || optionalText(attrs['aria-labelledby']) ? { role: 'img', 'aria-label': name } : { 'aria-hidden': 'true' };
}
export const Icon = defineComponent({
  name: 'HwIcon', inheritAttrs: false,
  props: {
    /** A packaged icon, or an icon of the application: a class or an attribute rule that sets `--hw-icon-image`. */
    name: { type: String as PropType<IconName>, required: true },
    /** 14, 20 or 24px. Without it the icon takes the size that the component around it gives, and 24px on its own. */
    size: String as PropType<'sm' | 'md' | 'lg'>,
    /** What the icon says to assistive technology. Beside a text that says the same leave it out: the icon is then hidden. */
    label: String,
    /** Whether the icon turns in a right-to-left page. The arrows to the left, to the right and out of the page do so without
     * it; `false` is for a direction that is meant physically, `true` for an arrow of the application. */
    directional: { type: Boolean, default: undefined },
  },
  setup(props, { attrs }) {
    const element = ref<HTMLElement>(), check = () => checkIcon('Icon', element.value);
    onMounted(check); onUpdated(check);
    return () => h('span', mergeProps(attrs, { ref: element, class: 'hw-icon', 'data-icon': props.name, 'data-directional': isDirectionalIcon(props.name, props.directional) ? 'true' : undefined, 'data-size': props.size ?? attrs['data-size'], ...iconRole(attrs, props.label) }));
  },
});
