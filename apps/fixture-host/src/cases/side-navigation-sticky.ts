// side-navigation-sticky: a navigation with a header, a footer and more pages than a window shows, beside a long page. It
// stays in the window while the page scrolls, so a test opens one adapter.
import { Component } from '@angular/core';
import { HwSideNavigationComponent } from '@hawiyah/angular';
import type { NavigationItem } from '@hawiyah/core';
import { SideNavigation } from '@hawiyah/react';
import { createSideNavigation } from '@hawiyah/vanilla';
import { SideNavigation as VueSideNavigation } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { vanillaPages } from '../shared/navigation';

const texts = (t: FixtureContext['t']) => ({
  label: t('Pages of the service', 'صفحات الخدمة'),
  header: t('Licences', 'الرخص'),
  footer: t('The service answers within two working days.', 'يرد مقدم الخدمة خلال يومي عمل.'),
});
/** Twenty pages, with the current one far below the edge of a window. */
const pages = (t: FixtureContext['t']): NavigationItem[] => Array.from({ length: 20 }, (_, index) => ({
  id: `page-${index + 1}`, label: t(`Page ${index + 1}`, `الصفحة ${index + 1}`), href: `#page-${index + 1}`, current: index === 15,
}));
const columns = { display: 'grid', gridTemplateColumns: '18rem minmax(0, 1fr)', gap: '2rem' }, long = { blockSize: '300vh' };
const style = 'display: grid; grid-template-columns: 18rem minmax(0, 1fr); gap: 2rem', longStyle = 'block-size: 300vh';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, `<div data-look="page" style="${style}">
      <nav data-hw-label="${text.label}" data-sticky="true">
        <div class="hw-side-navigation-header">${text.header}</div>
        <div class="hw-side-navigation-body">${vanillaPages(pages(t), t, 'h2', 'sticky')}</div>
        <div class="hw-side-navigation-footer">${text.footer}</div>
      </nav>
      <div style="${longStyle}"></div>
    </div>`);
    const navigation = createSideNavigation(root.querySelector('nav')!);
    return () => navigation.destroy();
  },
  react: (root, { t }) => mountReact(root, h('div', { 'data-look': 'page', style: columns }, h(SideNavigation, { ...texts(t), items: pages(t), sticky: true }), h('div', { style: long }))),
  vue(root, { t }) {
    const { label, header, footer } = texts(t);
    return mountVue(root, { render: () => vh('div', { 'data-look': 'page', style }, [
      vh(VueSideNavigation, { label, items: pages(t), sticky: true }, { header: () => header, footer: () => footer }), vh('div', { style: longStyle }),
    ]) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-side-navigation-sticky',
      standalone: true,
      imports: [HwSideNavigationComponent],
      template: `<div data-look="page" style="${style}">
        <hw-side-navigation [label]="text.label" [items]="items" sticky>
          <ng-container hwSideNavigationHeader>{{ text.header }}</ng-container><ng-container hwSideNavigationFooter>{{ text.footer }}</ng-container>
        </hw-side-navigation>
        <div style="${longStyle}"></div>
      </div>`,
    })
    class FixtureSideNavigationSticky {
      text = texts(t);
      items = pages(t);
    }
    return mountAngular(root, FixtureSideNavigationSticky);
  },
};

export default fixture;
