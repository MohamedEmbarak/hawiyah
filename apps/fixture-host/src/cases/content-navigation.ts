// The list of the sections of an article: beside it on a wide page, where it stays in view, and folded behind a button
// above it on a small one. The address follows the reader.
import { Component } from '@angular/core';
import { HwContentNavigationComponent } from '@hawiyah/angular';
import type { ContentNavigationItem } from '@hawiyah/core';
import { ContentNavigation } from '@hawiyah/react';
import { createContentNavigation } from '@hawiyah/vanilla';
import { ContentNavigation as VueContentNavigation } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const content = ({ adapter, t }: FixtureContext) => {
  const item = (id: string, label: string, children?: ContentNavigationItem[]): ContentNavigationItem => ({ id: `${adapter}-${id}`, label, ...(children && { children }) });
  return {
    label: t('On this page', 'في هذه الصفحة'),
    items: [
      item('conditions', t('Conditions', 'الشروط')), item('documents', t('Documents', 'المستندات'), [item('identity', t('Proof of identity', 'إثبات الهوية'))]),
      item('steps', t('Steps', 'الخطوات')), item('fees', t('Fees', 'الرسوم')), item('support', t('Support', 'الدعم')),
    ],
  };
};
type Entry = ReturnType<typeof content>['items'][number];
/** The place of the list, and the article beside it, which every adapter gets from the page. */
function layPage(root: HTMLElement, context: FixtureContext): HTMLElement {
  const sections = (items: readonly Entry[]): string => items.map(({ id, label, children }) => `<section id="${id}" style="min-block-size: 24rem"><h3>${label}</h3><p>${context.t('What a person has to know before the request.', 'ما ينبغي معرفته قبل تقديم الطلب.')}</p></section>${children ? sections(children) : ''}`).join('');
  html(root, `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 34rem), 1fr)); gap: 1rem"><div data-place></div><div>${sections(content(context).items)}</div></div>`);
  return root.querySelector<HTMLElement>('[data-place]')!;
}

export default {
  vanilla(root, context) {
    const { label, items } = content(context), place = layPage(root, context);
    const list = (entries: readonly Entry[], nested = false): string => `<ul class="${nested ? 'hw-content-nav-sublist' : 'hw-content-nav-list'}">${entries.map(({ id, label, children }) => `<li><a class="hw-content-nav-link" href="#${id}" data-hw-section="${id}"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">${label}</span></a>${children ? list(children, true) : ''}</li>`).join('')}</ul>`;
    html(place, `<nav class="hw-content-nav" data-hw="content-navigation" aria-label="${label}" data-sticky="true"><h2 class="hw-content-nav-heading"><span class="hw-content-nav-title">${label}</span><button type="button" class="hw-content-nav-toggle">${label}<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></button></h2>${list(items)}</nav>`);
    const controller = createContentNavigation(place.querySelector<HTMLElement>('nav')!, { updateHash: true }); return () => controller.destroy();
  },
  react(root, context) { return mountReact(layPage(root, context), h(ContentNavigation, { ...content(context), collapsible: true, sticky: true, updateHash: true })); },
  vue(root, context) { return mountVue(layPage(root, context), { render: () => vh(VueContentNavigation, { ...content(context), collapsible: true, sticky: true, updateHash: true }) }); },
  angular(root, context) {
    const { label, items } = content(context);
    // The element of the application gives its place to the list, which could not stay in view inside a box of its own height.
    @Component({ selector: 'fixture-content-navigation', standalone: true, imports: [HwContentNavigationComponent], host: { style: 'display: contents' }, template: '<hw-content-navigation [label]="label" [items]="items" collapsible sticky updateHash />' })
    class FixtureContentNavigation { label = label; items = items; }
    return mountAngular(layPage(root, context), FixtureContentNavigation);
  },
} satisfies FixtureCase;
