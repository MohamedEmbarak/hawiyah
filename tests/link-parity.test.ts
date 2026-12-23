import '@angular/compiler';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {HwLinkComponent,HwBreadcrumbComponent} from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import {act,createElement as r} from 'react';
import {createRoot} from 'react-dom/client';
import {createApp,h,nextTick,ref} from 'vue';
import {afterEach,beforeAll,expect,it} from 'vitest';
import { Link as ReactLink } from '../packages/react/src/link';
import { Breadcrumb as ReactBreadcrumb } from '../packages/react/src/breadcrumb';
import { Link as VueLink } from '../packages/vue/src/link';
import { Breadcrumb as VueBreadcrumb } from '../packages/vue/src/breadcrumb';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import { vi } from 'vitest';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
beforeAll(()=>TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting()));
const cleanups:Array<()=>void|Promise<void>>=[];
afterEach(async()=>{for(const cleanup of cleanups.splice(0))await cleanup();TestBed.resetTestingModule();document.body.replaceChildren();});
const items=[{label:'Home',href:'#home'},{label:'Unavailable',href:'#blocked',disabled:true},{label:'Current'}];
class Host { disabled=signal(false); calls=0; items=items; activate(event:Event){event.preventDefault();this.calls++;} }
Component({standalone:true,imports:[HwLinkComponent,HwBreadcrumbComponent],template:`<a hwLink href="#destination" variant="neutral" [disabled]="disabled()" (click)="activate($event)" (auxclick)="activate($event)">Destination</a><hw-breadcrumb label="Hierarchy" [items]="items" />`})(Host);
for(const adapter of ['react','vue','angular'])it(`${adapter}: disabled links suppress primary/auxiliary callbacks, restore href, and preserve breadcrumb semantics`,async()=>{
  const host=document.createElement('div');document.body.append(host);let calls=0;
  const activation=(event:Event)=>{event.preventDefault();calls++;};
  let setDisabled:(disabled:boolean)=>Promise<void>;
  if(adapter==='react'){
    const root=createRoot(host);setDisabled=async disabled=>{await act(()=>root.render(r('div',null,r(ReactLink,{href:'#destination',disabled,variant:'neutral',onClick:activation,onAuxClick:activation},'Destination'),r(ReactBreadcrumb,{items,label:'Hierarchy'}))));};
    cleanups.push(async()=>{await act(()=>root.unmount());});
  }else if(adapter==='vue'){
    const disabled=ref(false),app=createApp({render:()=>h('div',{},[h(VueLink,{href:'#destination',disabled:disabled.value,variant:'neutral',onClick:activation,onAuxclick:activation},()=> 'Destination'),h(VueBreadcrumb,{items,label:'Hierarchy'})])});app.mount(host);
    setDisabled=async value=>{disabled.value=value;await nextTick();};cleanups.push(()=>app.unmount());
  }else{
    const fixture=TestBed.createComponent(Host);host.append(fixture.nativeElement);
    setDisabled=async value=>{fixture.componentInstance.disabled.set(value);fixture.detectChanges();calls=fixture.componentInstance.calls;};
  }
  await setDisabled(false);const link=host.querySelector<HTMLAnchorElement>('.hw-link')!;
  expect(link.getAttribute('data-variant')).toBe('neutral');expect(link.getAttribute('href')).toBe('#destination');
  link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));link.dispatchEvent(new MouseEvent('auxclick',{bubbles:true,cancelable:true,button:1}));
  await setDisabled(true);expect(calls).toBe(2);expect(link.hasAttribute('href')).toBe(false);expect(link.getAttribute('aria-disabled')).toBe('true');expect(link.tabIndex).toBe(-1);
  for(const type of ['click','auxclick']){const event=new MouseEvent(type,{bubbles:true,cancelable:true});link.dispatchEvent(event);expect(event.defaultPrevented).toBe(true);}
  await setDisabled(false);expect(calls).toBe(2);expect(link.getAttribute('href')).toBe('#destination');expect(link.hasAttribute('aria-disabled')).toBe(false);
  const nav=host.querySelector('nav')!;expect(nav.getAttribute('aria-label')).toBe('Hierarchy');expect(nav.querySelectorAll('a[href]')).toHaveLength(1);
  expect(nav.querySelector('[aria-disabled="true"]')?.textContent).toBe('Unavailable');expect(nav.querySelector('[aria-disabled="true"]')?.hasAttribute('href')).toBe(false);expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe('Current');
});

// One link per adapter; the props of React are those of Vue and, bound on an anchor of the application, those of Angular.
type LinkProps = Record<string, string | boolean | undefined>;
async function renderLink(adapter: string, props: LinkProps, text = 'Guide') {
  const host = document.createElement('div'); document.body.append(host);
  if (adapter === 'react') { const root = createRoot(host); await act(() => root.render(r(ReactLink, props as never, text))); cleanups.push(async () => { await act(() => root.unmount()); }); }
  else if (adapter === 'vue') { const app = createApp({ render: () => h(VueLink, props as never, () => text) }); app.mount(host); cleanups.push(() => app.unmount()); }
  else {
    class Page { props = props; text = text; }
    const { href, ...inputs } = props;
    Component({ standalone: true, imports: [HwLinkComponent], template: `<a hwLink href="${String(href)}" ${Object.keys(inputs).map(name => `[${name}]="props['${name}']"`).join(' ')}>{{ text }}</a>` })(Page);
    const fixture = TestBed.createComponent(Page); host.append(fixture.nativeElement); fixture.detectChanges();
  }
  return host.querySelector<HTMLAnchorElement>('a.hw-link')!;
}
const elements = (link: Element) => [...link.childNodes].filter(node => node.nodeType !== Node.COMMENT_NODE && node.textContent);
for (const adapter of ['react', 'vue', 'angular']) {
  it(`[link-external-words] ${adapter}: the words for a new tab are hidden text at the end of the link, and the stylesheet alone draws the arrow`, async () => {
    const link = await renderLink(adapter, { href: 'https://example.org/', external: true, externalLabel: 'opens in a new tab' });
    const [text, words, ...rest] = elements(link);
    expect(rest).toEqual([]); expect(text!.nodeType).toBe(Node.TEXT_NODE); expect((words as Element).className).toBe('hw-sr-only');
    // The space stands inside the hidden element, so the two texts are read apart and the visible one does not end in a space.
    expect(text!.textContent).toBe('Guide'); expect(words!.textContent).toBe(' opens in a new tab');
    expect(link.target).toBe('_blank'); expect(link.rel).toBe('noopener noreferrer'); expect(link.querySelector('.hw-icon, svg')).toBeNull();
    // A target that the application writes itself adds nothing, and neither do words without `external`.
    const own = await renderLink(adapter, { href: '/guide', externalLabel: 'opens in a new tab' }); expect(own.textContent).toBe('Guide'); expect(own.hasAttribute('target')).toBe(false);
  });
  it(`[link-external-missing] ${adapter}: without the words the link stands as it is and one warning names them`, async () => {
    resetTextWarnings(); const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const link = await renderLink(adapter, { href: 'https://example.org/', external: true }); await renderLink(adapter, { href: 'https://example.com/', external: true });
    expect(link.textContent).toBe('Guide'); expect(link.target).toBe('_blank'); expect(link.querySelector('.hw-sr-only')).toBeNull();
    const messages = warnings.mock.calls.map(([message]) => String(message)); warnings.mockRestore();
    expect(messages).toHaveLength(1); expect(messages[0]).toContain(`Hawiyah: ${adapter === 'angular' ? 'hwLink' : 'Link'} requires "externalLabel"`); expect(messages[0]).toContain('external is set');
  });
  it(`[link-icons] ${adapter}: an icon stands before or after the text as decoration, and an external link keeps its own arrow at the end`, async () => {
    const parts = (link: Element) => elements(link.cloneNode(true)! as Element).length ? [...link.querySelectorAll('.hw-icon, .hw-sr-only')].map(part => part.classList.contains('hw-icon') ? [part.getAttribute('data-icon'), part.getAttribute('data-size'), part.getAttribute('aria-hidden'), part.compareDocumentPosition([...link.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent === 'Guide')!) & Node.DOCUMENT_POSITION_FOLLOWING ? 'before' : 'after'] : part.textContent) : [];
    const link = await renderLink(adapter, { href: '/guide', icon: 'arrow-left-01', iconEnd: 'file-01' });
    expect(parts(link)).toEqual([['arrow-left-01', 'sm', 'true', 'before'], ['file-01', 'sm', 'true', 'after']]); expect(link.textContent).toBe('Guide');
    const away = await renderLink(adapter, { href: 'https://example.org/', icon: 'book-open-01', iconEnd: 'file-01', external: true, externalLabel: 'opens in a new tab' });
    expect(parts(away)).toEqual([['book-open-01', 'sm', 'true', 'before'], ' opens in a new tab']); expect(away.textContent).toBe('Guide opens in a new tab');
    expect((await renderLink(adapter, { href: '/guide' })).querySelector('.hw-icon')).toBeNull();
  });
  it(`[link-on-color] ${adapter}: onColor marks the link, and without it nothing is written`, async () => {
    expect((await renderLink(adapter, { href: '/guide', onColor: true })).getAttribute('data-on-color')).toBe('true');
    for (const props of [{ href: '/guide' }, { href: '/guide', onColor: false }] as LinkProps[]) expect((await renderLink(adapter, props)).hasAttribute('data-on-color')).toBe(false);
  });
}
it('[link-external-markup] react: markup that the application writes with dangerouslySetInnerHTML stays as it is', async () => {
  const link = await renderLink('react', { href: 'https://example.org/', external: true, externalLabel: 'opens in a new tab', dangerouslySetInnerHTML: { __html: '<b>Guide</b>' } as never }, null as never);
  expect(link.innerHTML).toBe('<b>Guide</b>');
});
