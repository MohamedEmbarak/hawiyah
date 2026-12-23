import {defineComponent,h,mergeProps,ref} from 'vue';
import type {PropType, SlotsType} from 'vue';
import type {HeadingLevel} from '@hawiyah/core';
import {headingTag,needText} from './shared.js';
import type { PlainSlot } from './shared.js';

export const SiteVerification=defineComponent({
  name:'HwSiteVerification',inheritAttrs:false,
  props:{label:{type:String,required:true},detailsLabel:{type:String,required:true},domainLabel:{type:String,required:true},domainDescription:{type:String,required:true},httpsLabel:{type:String,required:true},httpsDescription:{type:String,required:true},registrationLabel:String,domain:String,registrationHref:String,registrationNumber:String,externalLabel:String,registrationExternal:{type:Boolean,default:true},open:{type:Boolean,default:undefined},defaultOpen:Boolean,/** Level of the two check headings, 1 to 6. */headingLevel:{type:Number as PropType<HeadingLevel>,default:2}},
  emits:{'update:open':(_open:boolean)=>true},
  slots: Object as SlotsType<{ mark?: PlainSlot; default?: PlainSlot; actions?: PlainSlot }>,
  setup(props,{attrs,slots,emit}) {
    const localOpen=ref(props.defaultOpen);
    const icon=(name:string)=>h('span',{class:'hw-icon','data-icon':name,'aria-hidden':'true'});
    return ()=>{
      const expanded=props.open ?? localOpen.value,text=(name:'label'|'detailsLabel'|'domainLabel'|'domainDescription'|'httpsLabel'|'httpsDescription'|'registrationLabel'|'externalLabel',when?:string)=>needText('SiteVerification',name,props[name],when),label=text('label');
      const external=props.registrationHref && props.registrationExternal ? text('externalLabel','registrationHref is set and registrationExternal is on') : undefined;
      const check=(name:string,title:string|undefined,value:string|undefined,description:string|undefined)=>h('section',{},[icon(name),h('div',{},[h(headingTag(props.headingLevel,2),{},value?[title,' ',h('bdi',{},value)]:title),h('p',{},description)])]);
      // The actions slot holds secondary elements beside the stamp, at most two (a share link, a link to accessibility tools):
      // they follow the disclosure and stay visible while it is closed. The region is rendered only when the slot is given.
      return h('aside',mergeProps(attrs,{class:'hw-site-verification','aria-label':attrs['aria-label'] ?? label}),[h('details',{
        open:expanded,onToggle:(event:Event)=>{const next=(event.currentTarget as HTMLDetailsElement).open;if(next!==expanded){localOpen.value=next;emit('update:open',next);}},
      },[
        h('summary',{onClick:(event:MouseEvent)=>{if(props.open!==undefined){event.preventDefault();emit('update:open',!props.open);}}},[slots.mark && h('span',{class:'hw-verification-mark'},slots.mark()),h('span',{},label),h('span',{class:'hw-verification-toggle'},[text('detailsLabel'),icon('arrow-down-01')])]),
        h('div',{class:'hw-verification-content'},[
          h('div',{class:'hw-verification-checks'},[
            props.domain && check('link-04',text('domainLabel'),props.domain,text('domainDescription')),
            check('lock-password',text('httpsLabel'),undefined,text('httpsDescription')),
          ]),
          props.registrationHref && h('p',{class:'hw-verification-registration'},h('a',{href:props.registrationHref,target:props.registrationExternal?'_blank':undefined,rel:props.registrationExternal?'noopener noreferrer':undefined},[text('registrationLabel','registrationHref is set'),props.registrationNumber && [' ',h('bdi',{},props.registrationNumber)],external && h('span',{class:'hw-sr-only'},' '+external)])),slots.default?.(),
        ]),
      ]),slots.actions && h('div',{class:'hw-verification-actions'},slots.actions())]);
    };
  },
});
