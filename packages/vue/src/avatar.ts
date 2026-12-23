import { defineComponent, h, mergeProps, ref, watch } from 'vue';
import type { PropType } from 'vue';

export const Avatar = defineComponent({
  name: 'HwAvatar', inheritAttrs: false, props: { name: { type: String, required: true }, src: String, initials: String, size: String as PropType<'sm' | 'md' | 'lg' | 'xl' | '40' | '64' | '80' | '120'>, variant: String as PropType<'circle' | 'square'> },
  setup(props, { attrs }) {
    const imageFailed = ref(false); watch(() => props.src, () => {imageFailed.value = false;}, {flush: 'sync'});
    return () => {const visible = !!props.src && !imageFailed.value; const src = props.src;
      return h('span', mergeProps(attrs, { class: 'hw-avatar', 'data-size': props.size ?? attrs['data-size'], 'data-variant': props.variant ?? attrs['data-variant'], role: visible ? undefined : 'img', 'aria-label': visible ? undefined : props.name }), visible ? [h('img', { key: src, src, alt: props.name, onError: () => {if(props.src === src) imageFailed.value = true;} })] : h('span', {'aria-hidden': 'true'}, props.initials ?? props.name.trim().split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('')));
    };
  },
});
