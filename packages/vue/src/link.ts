import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import { controlHandle, useItemContent } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const Link = defineComponent({
  name: 'HwLink', inheritAttrs: false,
  props: {href:String,disabled:Boolean,external:Boolean,variant:String as PropType<'default'|'neutral'|'standalone'>},
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props,{attrs,slots,expose}) {
    const element=ref<HTMLAnchorElement>();
    // A disabled link keeps tabindex="-1", so that it does not lose a focus it has.
    expose(controlHandle(element,link=>isDisabled(link)?undefined:link));
    useItemContent('Link',()=>[element.value]);
    return ()=>{
      const unavailable=props.disabled || attrs['aria-disabled']===true || attrs['aria-disabled']==='true';
      const activation=(name:string)=>(event:MouseEvent)=>{
        if(unavailable){event.preventDefault();event.stopPropagation();return;}
        const handlers=attrs[name];for(const handler of Array.isArray(handlers)?handlers:[handlers])if(typeof handler==='function')handler(event);
      };
      return h('a',{...mergeProps(attrs,{class:'hw-link',href:unavailable?undefined:props.href,role:unavailable?'link':attrs.role,'data-variant':props.variant ?? attrs['data-variant'],target:props.external?'_blank':attrs.target,rel:props.external?[attrs.rel,'noopener','noreferrer'].filter(Boolean).join(' '):attrs.rel,'aria-disabled':unavailable || undefined,tabindex:unavailable?-1:attrs.tabindex}),ref:element,onClick:activation('onClick'),onAuxclick:activation('onAuxclick')},slots.default?.());
    };
  },
});
