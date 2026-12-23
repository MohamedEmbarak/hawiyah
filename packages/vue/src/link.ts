import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import { hiddenWords } from "./link-content.js";
import { needText } from "./shared.js";

export const Link = defineComponent({
  name: 'HwLink', inheritAttrs: false,
  props: {
    href:String,disabled:Boolean,
    /** Opens in a new tab: writes the target, adds `noopener noreferrer` to `rel`, and the stylesheet draws an arrow after the text. */
    external:Boolean,
    /** Words for a screen reader after the text of an external link, such as "opens in a new tab". Needed with `external`. */
    externalLabel:String,
    variant:String as PropType<'default'|'neutral'|'standalone'>,
  },
  setup(props,{attrs,slots}) {
    return ()=>{
      const unavailable=props.disabled || attrs['aria-disabled']===true || attrs['aria-disabled']==='true';
      const activation=(name:string)=>(event:MouseEvent)=>{
        if(unavailable){event.preventDefault();event.stopPropagation();return;}
        const handlers=attrs[name];for(const handler of Array.isArray(handlers)?handlers:[handlers])if(typeof handler==='function')handler(event);
      };
      const content=slots.default?.() ?? [],words=props.external?hiddenWords(needText('Link','externalLabel',props.externalLabel,'external is set')):undefined;
      return h('a',{...mergeProps(attrs,{class:'hw-link',href:unavailable?undefined:props.href,role:unavailable?'link':attrs.role,'data-variant':props.variant ?? attrs['data-variant'],target:props.external?'_blank':attrs.target,rel:props.external?[attrs.rel,'noopener','noreferrer'].filter(Boolean).join(' '):attrs.rel,'aria-disabled':unavailable || undefined,tabindex:unavailable?-1:attrs.tabindex}),onClick:activation('onClick'),onAuxclick:activation('onAuxclick')},words?[...content,words]:content);
    };
  },
});
