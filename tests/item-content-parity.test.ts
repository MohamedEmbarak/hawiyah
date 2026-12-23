// Own content of an entry (CONTRACT.md "Item content"): the same elements around it in the four adapters, the entry and
// its index in the template, and the report of a control inside an entry that is a control itself.
import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import * as angular from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { act, createElement as r, type ReactElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, h, nextTick, type VNode } from 'vue';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import * as react from '../packages/react/src/index';
import * as vue from '../packages/vue/src/index';
import * as vanilla from '../packages/vanilla/src/index';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const cleanups: (() => void | Promise<void>)[] = []; let host: HTMLElement;
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
beforeEach(() => { resetTextWarnings(); host = document.createElement('main'); document.body.append(host); });
afterEach(async () => { for (const cleanup of cleanups.splice(0)) await cleanup(); TestBed.resetTestingModule(); vi.restoreAllMocks(); document.body.replaceChildren(); });

const rows = [{ id: 'a', value: 'a', label: 'A', title: 'A', term: 'A', description: 'A', content: 'A', office: 'Riyadh' }], row = rows[0]!;
async function showReact(element: ReactElement) { const root = createRoot(host); cleanups.push(() => act(async () => root.unmount())); await act(async () => root.render(element)); }
async function showVue(render: () => VNode) { const app = createApp({ render }); app.mount(host); cleanups.push(() => app.unmount()); await nextTick(); }
const templates = angular as unknown as { HwItemDirective: never };
async function showAngular(template: string) {
  class Page { rows = rows; name = String; }
  Component({ standalone: true, imports: [templates.HwItemDirective, ...Object.values(angular).filter(value => typeof value === 'function' && ('ɵcmp' in value) && value !== (templates.HwItemDirective as unknown)) as never[], angular.HwLinkDirective], template })(Page);
  const fixture = TestBed.createComponent(Page); host.append(fixture.nativeElement); cleanups.push(() => fixture.destroy()); fixture.detectChanges(); await fixture.whenStable();
}

/** The elements of the component around the own content, from its root inward. The host element of Angular is no frame. */
function frame() {
  const path: string[] = [], own = host.querySelector('[data-own]')!; expect(own.textContent).toBe('Riyadh 0');
  for (let node = own.parentElement!; node !== host; node = node.parentElement!) if (!node.localName.includes('-') && node.classList.length + Number(node.localName !== 'div') > 0) path.unshift([node.localName, ...node.classList].join('.'));
  return path.join(' > ');
}
interface Case { name: string; frame: string; react: (own: ReactNode) => ReactElement; vue: () => VNode; angular: string; vanilla: string; create?: (root: HTMLElement) => { destroy(): void } }
const own = ({ item, index }: { item: { office: string }; index: number }) => h('b', { 'data-own': '' }, `${item.office} ${index}`);
const accordion = (title: string, content: string) => `<div class="hw-accordion"><details class="hw-accordion-item" data-hw-value="a"><summary class="hw-accordion-trigger">${title}</summary><div class="hw-accordion-content">${content}</div></details></div>`;
const carousel = { label: 'A', previousLabel: 'B', nextLabel: 'N', getSlideLabel: '{position}', indicatorsLabel: 'I', emptyLabel: 'E' };
const cases: Case[] = [
  { name: 'the title of an Accordion', frame: 'div.hw-accordion > details.hw-accordion-item > summary.hw-accordion-trigger',
    react: title => r(react.Accordion, { items: [{ ...row, title }] }), vue: () => h(vue.Accordion, { items: rows }, { title: own }),
    angular: '<hw-accordion [items]="rows" [titleTemplate]="own" />', vanilla: accordion('OWN', 'A'), create: root => vanilla.createAccordion(root) },
  { name: 'the content of an Accordion', frame: 'div.hw-accordion > details.hw-accordion-item > div.hw-accordion-content',
    react: content => r(react.Accordion, { items: [{ ...row, content }] }), vue: () => h(vue.Accordion, { items: rows }, { content: own }),
    angular: '<hw-accordion [items]="rows" [contentTemplate]="own" />', vanilla: accordion('A', 'OWN'), create: root => vanilla.createAccordion(root) },
  { name: 'a DescriptionList', frame: 'dl.hw-description-list > dd',
    react: description => r(react.DescriptionList, { items: [{ ...row, description }] }), vue: () => h(vue.DescriptionList, { items: rows }, { item: own }),
    angular: '<hw-description-list [items]="rows" [itemTemplate]="own" />', vanilla: '<dl class="hw-description-list"><div><dt>A</dt><dd>OWN</dd></div></dl>' },
  { name: 'the value of a SummaryList', frame: 'dl.hw-summary-list > div.hw-summary-row > dd.hw-summary-value',
    react: value => r(react.SummaryList, { items: [{ ...row, value }], missingMessage: 'M' }), vue: () => h(vue.SummaryList, { items: rows, missingMessage: 'M' }, { item: own }),
    angular: '<hw-summary-list [items]="rows" missingMessage="M" [itemTemplate]="own" />', vanilla: '<dl class="hw-summary-list"><div class="hw-summary-row"><dt class="hw-summary-term">A</dt><dd class="hw-summary-value">OWN</dd></div></dl>', create: root => vanilla.createSummaryList(root) },
  { name: 'a slide of a Carousel', frame: 'section.hw-carousel > div.hw-carousel-viewport.hw-carousel-slides > div.hw-carousel-track > div.hw-carousel-slide',
    react: slide => r(react.Carousel, { ...carousel, slides: [slide] }), vue: () => h(vue.Carousel, { ...carousel, slides: rows }, { slide: own }),
    angular: '<hw-carousel label="A" previousLabel="B" nextLabel="N" getSlideLabel="{position}" indicatorsLabel="I" emptyLabel="E" [slides]="rows" [slideTemplate]="own" />',
    vanilla: '<section class="hw-carousel" aria-label="A"><div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track"><div class="hw-carousel-slide" data-hw-slide>OWN</div></div></div><button type="button" data-hw-previous></button><button type="button" data-hw-next></button></section>', create: root => vanilla.createCarousel(root) },
  { name: 'a requirement of ServiceDetails', frame: 'article.hw-service-details > section > ul > li',
    react: requirement => r(react.ServiceDetails, { title: 'A', requirementsLabel: 'R', requirements: [requirement] }), vue: () => h(vue.ServiceDetails, { title: 'A', requirementsLabel: 'R', requirements: ['Riyadh'] }, { requirement: ({ item, index }: { item: string; index: number }) => own({ item: { office: item }, index }) }),
    angular: `<hw-service-details title="A" requirementsLabel="R" [requirements]="['Riyadh']" [requirementTemplate]="text" />`, vanilla: '<article class="hw-service-details"><header><h2>A</h2></header><section><h3>R</h3><ul><li>OWN</li></ul></section></article>' },
];

describe.each(cases)('own content in $name', item => {
  it('[ITEM-TEMPLATE-01] React: a field of the entry is a node', async () => { await showReact(item.react(r('b', { 'data-own': '' }, 'Riyadh 0'))); expect(frame()).toBe(item.frame); });
  it('[ITEM-TEMPLATE-01] Vue: a slot receives the entry and its index', async () => { await showVue(item.vue); expect(frame()).toBe(item.frame); });
  it('[ITEM-TEMPLATE-01] Angular: a template receives the entry and its index, and hwItem changes nothing', async () => {
    for (const typed of ['', ' [hwItem]="rows"']) {
      await showAngular(`${item.angular}<ng-template #own${typed} let-item let-index="index"><b data-own>{{ item.office }} {{ index }}</b></ng-template><ng-template #text let-item let-index="index"><b data-own>{{ item }} {{ index }}</b></ng-template>`);
      expect(frame()).toBe(item.frame); expect(host.querySelector('[hwItem], [ng-reflect-hw-item]')).toBeNull(); for (const cleanup of cleanups.splice(0)) await cleanup(); TestBed.resetTestingModule(); host.replaceChildren();
    }
  });
  it('[ITEM-TEMPLATE-01] vanilla: the authored content keeps its element and its place', () => {
    host.innerHTML = item.vanilla.replace('OWN', '<b data-own>Riyadh 0</b>'); const written = host.querySelector('[data-own]');
    const controller = item.create?.(host.firstElementChild as HTMLElement); expect(frame()).toBe(item.frame); expect(host.querySelector('[data-own]')).toBe(written);
    controller?.destroy(); expect(frame()).toBe(item.frame); expect(host.querySelector('[data-own]')).toBe(written);
  });
});

const press = '<button type="button">Map</button>', plain = '<span class="hw-icon" aria-hidden="true"></span><span>Riyadh</span>';
const vueContent = (html: string) => () => h('span', { innerHTML: html }), reactContent = (html: string) => r('span', { dangerouslySetInnerHTML: { __html: html } });
/** What stands inside the entry comes from the application, in the form of each adapter. */
const entries: [name: string, show: (html: string) => void | Promise<void>][] = [
  ['vanilla Combobox', html => { host.innerHTML = `<div><input data-hw-combobox-input aria-label="A"><ul data-hw-combobox-list><li data-hw-value="a">${html}</li></ul></div>`; const it = vanilla.createCombobox(host.firstElementChild as HTMLElement); cleanups.push(() => it.destroy()); }],
  ['vanilla Menu', html => { host.innerHTML = '<div><button data-hw-trigger>A</button><div data-hw-panel hidden><div role="menuitem" data-hw-value="a"></div></div></div>'; host.querySelector('[role=menuitem]')!.innerHTML = html; const it = vanilla.createMenu(host.firstElementChild as HTMLElement); cleanups.push(() => it.destroy()); }],
  ['vanilla Tabs', html => { host.innerHTML = '<div><div role="tablist" aria-label="A"><div role="tab" aria-controls="one"></div></div><div id="one">A</div></div>'; host.querySelector('[role=tab]')!.innerHTML = html; const it = vanilla.createTabs(host.firstElementChild as HTMLElement); cleanups.push(() => it.destroy()); }],
  ['React Menu', html => showReact(r(react.Menu, { label: 'A', trigger: r('button', { type: 'button' }, 'A'), items: [{ value: 'a', label: reactContent(html) }] }))],
  ['React Tabs', html => showReact(r(react.Tabs, { label: 'A', overflowLabel: 'M', items: [{ value: 'a', label: reactContent(html), content: 'A' }] }))],
  ['React Link', html => showReact(r(react.Link, { href: '#a' }, reactContent(html)))],
  ['React Card', html => showReact(r(react.Card, { href: '#a' }, reactContent(html)))],
  ['React Breadcrumb', html => showReact(r(react.Breadcrumb, { label: 'A', items: [{ label: reactContent(html), href: '#a' }, { label: 'B' }] }))],
  ['React SecondaryNav', html => showReact(r(react.SecondaryNav, { label: 'A', items: [{ label: reactContent(html), href: '#a' }] }))],
  ['Vue Tabs', html => showVue(() => h(vue.Tabs, { label: 'A', overflowLabel: 'M', items: [row] }, { tab: vueContent(html) }))],
  ['Vue Link', html => showVue(() => h(vue.Link, { href: '#a' }, { default: vueContent(html) }))],
  ['Vue Card', html => showVue(() => h(vue.Card, { href: '#a' }, { default: vueContent(html) }))],
  ['Angular hwLink', html => showAngular(`<a hwLink href="#a">${html}</a>`)],
  ['Angular hw-card', html => showAngular(`<hw-card href="#a">${html}</hw-card>`)],
];

describe('a control inside an entry that is a control itself', () => {
  const reports = () => { vi.spyOn(console, 'error').mockImplementation(() => {}); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); return () => warn.mock.calls.map(([text]) => String(text)).filter(text => text.includes('is one control')); };
  it.each(entries)('[ITEM-TEMPLATE-02] %s names it in development', async (name, show) => {
    const reported = reports(); await show(plain); expect(reported()).toEqual([]);
    for (const cleanup of cleanups.splice(0)) await cleanup(); TestBed.resetTestingModule(); host.replaceChildren();
    await show(plain + press); expect(reported()).toHaveLength(1); expect(reported()[0]).toContain(`${name.split(' ')[1]!} has a "button" inside "Riyadh`);
  });
  it('[ITEM-TEMPLATE-02] a card without an address is no control, so its content is free', async () => {
    const reported = reports(); await showReact(r(react.Card, {}, reactContent(press))); await cleanups.splice(0)[0]!(); await showVue(() => h(vue.Card, {}, { default: vueContent(press) })); cleanups.splice(0)[0]!(); host.replaceChildren();
    await showAngular(`<hw-card>${press}</hw-card>`); expect(host.querySelector('button')).not.toBeNull(); expect(reported()).toEqual([]);
  });
});
