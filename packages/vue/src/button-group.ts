import { computed, defineComponent, h, inject, mergeProps, provide } from 'vue';
import type { PropType } from 'vue';
import { buttonDefaultsKey } from './button-context.js';
import { rootLabel } from './shared.js';

export const ButtonGroup = defineComponent({
  name: 'HwButtonGroup', inheritAttrs: false,
  props: {
    label: String,
    /** "attached" joins the buttons. Below 40rem a joined row with text becomes a joined column. */
    variant: String as PropType<'default' | 'attached'>,
    orientation: String as PropType<'horizontal' | 'vertical'>,
    /** Below 40rem: "stack" puts the buttons below each other, each over the whole width; "wrap" unless it is given. */
    narrowLayout: String as PropType<'wrap' | 'stack'>,
    /** The size of the buttons that have none of their own. */
    size: String as PropType<'sm' | 'md' | 'lg'>,
    /** Every button in the group is unavailable, whatever it says itself. */
    disabled: Boolean,
    /** The group stands on a coloured or dark surface, and its buttons take their colours from it. */
    onColor: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const around = inject(buttonDefaultsKey, undefined);
    provide(buttonDefaultsKey, computed(() => {
      const toolbar = around?.value.toolbar ? around.value : undefined;
      return { ...toolbar, size: props.size ?? toolbar?.size, disabled: props.disabled || toolbar?.disabled };
    }));
    return () => h('div', mergeProps(attrs, {
      class: 'hw-button-group', 'data-variant': props.variant ?? attrs['data-variant'], 'data-orientation': props.orientation ?? attrs['data-orientation'],
      'data-narrow-layout': props.narrowLayout === 'stack' ? 'stack' : attrs['data-narrow-layout'], 'data-on-color': props.onColor ?? attrs['data-on-color'],
      role: 'group', 'aria-label': rootLabel('ButtonGroup', props.label, attrs),
    }), slots.default?.());
  },
});
