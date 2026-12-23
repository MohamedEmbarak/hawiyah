// The links at the end of four pages: one in the middle of a guide, the first page, the last page with a long title, and
// a page on the primary colour whose links have no titles. `data-page` names them.
import { Component } from '@angular/core';
import { HwPageNavigationComponent } from '@hawiyah/angular';
import { PageNavigation, type PageNavigationLink } from '@hawiyah/react';
import { PageNavigation as VuePageNavigation } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Page { id: string; label: string; previous?: PageNavigationLink; next?: PageNavigationLink; onColor?: boolean }
const content = (t: FixtureContext['t']): Page[] => {
  const label = { previous: t('Previous page', 'الصفحة السابقة'), next: t('Next page', 'الصفحة التالية') };
  return [
    { id: 'middle', label: t('Pages of the guide', 'صفحات الدليل'), previous: { href: '#conditions', label: label.previous, title: t('Conditions', 'الشروط') }, next: { href: '#fees', label: label.next, title: t('Fees and ways to pay', 'الرسوم وطرق الدفع') } },
    { id: 'first', label: t('Pages of the start', 'صفحات البداية'), next: { href: '#conditions', label: label.next, title: t('Conditions', 'الشروط') } },
    { id: 'last', label: t('Pages of the end', 'صفحات النهاية'), previous: { href: '#appeal', label: label.previous, title: t('Objections to a decision of the committee, and the documents that belong to them', 'الاعتراض على قرار اللجنة والمستندات المطلوبة لذلك') } },
    { id: 'colour', label: t('Pages on colour', 'صفحات على لون'), onColor: true, previous: { href: '#conditions', label: label.previous }, next: { href: '#fees', label: label.next } },
  ];
};
const ground = 'padding: 1rem; background: var(--hw-color-primary)';

export default {
  vanilla(root, { t }) {
    const link = (side: 'previous' | 'next', page?: PageNavigationLink) => page ? `<a class="hw-page-navigation-link" data-hw-${side} rel="${side === 'next' ? 'next' : 'prev'}" href="${page.href}">
      <span class="hw-icon" data-icon="arrow-${side === 'next' ? 'right' : 'left'}-01" data-directional="true" aria-hidden="true"></span>
      <span class="hw-page-navigation-direction">${page.label}</span>${page.title ? ` <span class="hw-page-navigation-title">${page.title}</span>` : ''}
    </a>` : '';
    html(root, content(t).map(({ id, label, previous, next, onColor }) => `<div data-page="${id}"${onColor ? ` data-on-color="true" style="${ground}"` : ''}><nav class="hw-page-navigation" aria-label="${label}">${link('previous', previous)}${link('next', next)}</nav></div>`).join(''));
    return () => {};
  },
  react(root, { t }) {
    return mountReact(root, h('div', null, content(t).map(({ id, onColor, ...page }) => h('div', { key: id, 'data-page': id, ...(onColor ? { 'data-on-color': 'true', style: { padding: '1rem', background: 'var(--hw-color-primary)' } } : {}) }, h(PageNavigation, page)))));
  },
  vue(root, { t }) {
    return mountVue(root, { render: () => content(t).map(({ id, onColor, ...page }) => vh('div', { key: id, 'data-page': id, ...(onColor ? { 'data-on-color': 'true', style: ground } : {}) }, [vh(VuePageNavigation, page)])) });
  },
  angular(root, { t }) {
    const pages = content(t);
    @Component({
      selector: 'fixture-page-navigation',
      standalone: true,
      imports: [HwPageNavigationComponent],
      template: `@for (page of pages; track page.id) {<div [attr.data-page]="page.id" [attr.data-on-color]="page.onColor ? 'true' : null" [style]="page.onColor ? ground : ''"><hw-page-navigation [label]="page.label" [previous]="page.previous" [next]="page.next" /></div>}`,
    })
    class FixturePageNavigation { pages = pages; ground = ground; }
    return mountAngular(root, FixturePageNavigation);
  },
} satisfies FixtureCase;
