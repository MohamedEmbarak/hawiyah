import {defineComponent,h,mergeProps,nextTick} from 'vue';
import type {PropType} from 'vue';
import type {HeadingLevel} from '@hawiyah/core';
import {Icon} from './icon.js';
import {headingTag,needText,useValue} from './shared.js';

export const SiteVerification=defineComponent({
  name:'HwSiteVerification',inheritAttrs:false,
  props:{label:{type:String,required:true},detailsLabel:{type:String,required:true},/** Required with domain. */domainLabel:String,domainDescription:String,httpsLabel:{type:String,required:true},httpsDescription:{type:String,required:true},registrationLabel:String,domain:String,registrationHref:String,registrationNumber:String,externalLabel:String,registrationExternal:{type:Boolean,default:true},open:{type:Boolean,default:undefined},defaultOpen:Boolean,/** Level of the two check headings, 1 to 6. */headingLevel:{type:Number as PropType<HeadingLevel>,default:2}},
  emits:{'update:open':(_open:boolean)=>true},
  setup(props,{attrs,slots,emit}) {
    const model=useValue(()=>props.open,props.defaultOpen,open=>emit('update:open',open));
    // The browser opens details by itself, for example when it finds text in it. When the application keeps its value then, the element is closed again.
    const toggled=(event:Event)=>{const details=event.currentTarget as HTMLDetailsElement;if(details.open===model.value.value)return;model.set(details.open);void nextTick(()=>{if(details.open!==model.value.value)details.open=model.value.value;});};
    const icon=(name:string)=>h(Icon,{name});
    return ()=>{
      const text=(name:'label'|'detailsLabel'|'domainLabel'|'domainDescription'|'httpsLabel'|'httpsDescription'|'registrationLabel'|'externalLabel',when?:string)=>needText('SiteVerification',name,props[name],when),label=text('label');
      const external=props.registrationHref && props.registrationExternal ? text('externalLabel','registrationHref is set and registrationExternal is on') : undefined;
      const check=(name:string,title:string|undefined,value:string|undefined,description:string|undefined)=>h('section',{},[icon(name),h('div',{},[h(headingTag(props.headingLevel,2),{},value?[title,' ',h('bdi',{},value)]:title),h('p',{},description)])]);
      // The actions slot holds secondary elements beside the stamp, at most two (a share link, a link to accessibility tools):
      // they follow the disclosure and stay visible while it is closed. The region is rendered only when the slot is given.
      return h('aside',mergeProps(attrs,{class:'hw-site-verification','aria-label':attrs['aria-label'] ?? label}),[h('details',{
        open:model.value.value,onToggle:toggled,
      },[
        h('summary',{onClick:(event:MouseEvent)=>{event.preventDefault();model.set(!model.asked());}},[slots.mark && h('span',{class:'hw-verification-mark'},slots.mark()),h('span',{},label),h('span',{class:'hw-verification-toggle'},[text('detailsLabel'),icon('arrow-down-01')])]),
        h('div',{class:'hw-verification-content'},[
          h('div',{class:'hw-verification-checks'},[
            props.domain && check('link-04',text('domainLabel','domain is set'),props.domain,text('domainDescription','domain is set')),
            check('lock-password',text('httpsLabel'),undefined,text('httpsDescription')),
          ]),
          props.registrationHref && h('p',{class:'hw-verification-registration'},h('a',{href:props.registrationHref,target:props.registrationExternal?'_blank':undefined,rel:props.registrationExternal?'noopener noreferrer':undefined},[text('registrationLabel','registrationHref is set'),props.registrationNumber && [' ',h('bdi',{},props.registrationNumber)],external && h('span',{class:'hw-sr-only'},' '+external)])),slots.default?.(),
        ]),
      ]),slots.actions && h('div',{class:'hw-verification-actions'},slots.actions())]);
    };
  },
});
