import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import type { IconName } from "@hawiyah/core";
import { Icon } from "./icon.js";
import { hiddenWords } from "./link-content.js";
import { controlHandle, needText } from "./shared.js";

export const Link = defineComponent({
  name: 'HwLink', inheritAttrs: false,
  props: {
    href:String,disabled:Boolean,
    /** Opens in a new tab: writes the target, adds `noopener noreferrer` to `rel`, and the stylesheet draws an arrow after the text. */
    external:Boolean,
    /** Words for a screen reader after the text of an external link, such as "opens in a new tab". Needed with `external`. */
    externalLabel:String,
    /** Decoration before the text: a packaged icon, or one of the application. An arrow turns with the direction of the page. */
    icon:String as PropType<IconName>,
    /** The same after the text. An external link has its own arrow there and does not draw this one. */
    iconEnd:String as PropType<IconName>,
    /** The link stands on the brand colour. A surface that holds more than one link carries `data-on-color="true"` itself. */
    onColor:Boolean,
    variant:String as PropType<'default'|'neutral'|'standalone'>,
  },
  setup(props,{attrs,slots,expose}) {
    const element=ref<HTMLAnchorElement>();
    // A disabled link keeps tabindex="-1", so that it does not lose a focus it has.
    expose(controlHandle(element,link=>isDisabled(link)?undefined:link));
    return ()=>{
      const unavailable=props.disabled || attrs['aria-disabled']===true || attrs['aria-disabled']==='true';
      const activation=(name:string)=>(event:MouseEvent)=>{
        if(unavailable){event.preventDefault();event.stopPropagation();return;}
        const handlers=attrs[name];for(const handler of Array.isArray(handlers)?handlers:[handlers])if(typeof handler==='function')handler(event);
      };
      const words=props.external?hiddenWords(needText('Link','externalLabel',props.externalLabel,'external is set')):undefined;
      const symbol=(name?:IconName)=>name?h(Icon,{name,size:'sm'}):undefined,before=symbol(props.icon),after=props.external?words:symbol(props.iconEnd);
      const content=[before,...slots.default?.() ?? [],after].filter(part=>part!==undefined);
      return h('a',{...mergeProps(attrs,{class:'hw-link',href:unavailable?undefined:props.href,role:unavailable?'link':attrs.role,'data-variant':props.variant ?? attrs['data-variant'],'data-on-color':props.onColor?'true':attrs['data-on-color'],target:props.external?'_blank':attrs.target,rel:props.external?[attrs.rel,'noopener','noreferrer'].filter(Boolean).join(' '):attrs.rel,'aria-disabled':unavailable || undefined,tabindex:unavailable?-1:attrs.tabindex}),ref:element,onClick:activation('onClick'),onAuxclick:activation('onAuxclick')},content);
    };
  },
});
