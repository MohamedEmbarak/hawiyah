// app-shell-page: a page of a service in its frame, built from PortalHeader, SideNavigation, PageHeader and PortalFooter. Below
// 64rem the sections of the service stand in a NavigationDrawer, which the button in the header opens, and the sidebar is
// not there. `sticky` in the address is the value of that prop.
import { Component } from '@angular/core';
import { HwAppShellComponent, HwButtonComponent, HwLinkDirective, HwNavigationDrawerComponent, HwPageHeaderComponent, HwPortalFooterComponent, HwPortalHeaderComponent, HwSideNavigationComponent } from '@hawiyah/angular';
import type { AppShellSticky } from '@hawiyah/core';
import { AppShell, Button, Link, NavigationDrawer, PageHeader, PortalFooter, PortalHeader, SideNavigation } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { AppShell as VueAppShell, Button as VueButton, Link as VueLink, NavigationDrawer as VueNavigationDrawer, PageHeader as VuePageHeader, PortalFooter as VuePortalFooter, PortalHeader as VuePortalHeader, SideNavigation as VueSideNavigation } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t, adapter, params }: FixtureContext) => ({
  sticky: (params.get('sticky') ?? 'none') as AppShellSticky,
  shell: { mainId: `content-${adapter}`, skipLabel: t('Skip to the content', 'انتقل إلى المحتوى'), sidebarLabel: t('Service', 'الخدمة'), asideLabel: t('Help', 'المساعدة') },
  header: {
    brand: t('Permits portal', 'بوابة التصاريح'), homeHref: '#home', menuLabel: t('Menu', 'القائمة'), navigationLabel: t('Main navigation', 'التنقل الرئيسي'),
    links: [{ label: t('Services', 'الخدمات'), href: '#services', current: true }, { label: t('Support', 'الدعم'), href: '#support' }],
  },
  sections: t('Sections', 'الأقسام'),
  drawer: { title: t('Service', 'الخدمة'), navigationLabel: t('Sections', 'الأقسام'), closeLabel: t('Close', 'إغلاق') },
  items: [
    { id: 'overview', label: t('Overview', 'نظرة عامة'), href: '#overview' },
    { id: 'requests', label: t('Requests', 'الطلبات'), href: '#requests', current: true },
    { id: 'documents', label: t('Documents', 'المستندات'), href: '#documents' },
  ],
  title: t('Requests', 'الطلبات'),
  description: t('Everything you have sent and its state.', 'جميع الطلبات المرسلة وحالتها.'),
  content: t('No request is open.', 'لا توجد طلبات مفتوحة.'),
  help: { text: t('A request takes five working days.', 'تستغرق معالجة الطلب خمسة أيام عمل.'), link: t('All answers', 'جميع الإجابات') },
  footer: { brand: t('Permits portal', 'بوابة التصاريح'), copyright: t('Rights reserved', 'الحقوق محفوظة'), externalLabel: t('opens in a new tab', 'يفتح في علامة تبويب جديدة') },
});

const fixture: FixtureCase = {
  vanilla(root, context) {
    const { sticky, shell, header, sections, drawer, items, title, description, content, help, footer } = texts(context), menu = `sections-${context.adapter}`;
    const list = `<ul>${items.map(({ id, label, href, current }) => `<li data-hw-value="${id}"><a class="hw-navigation-drawer-row" href="${href}"${current ? ' aria-current="page"' : ''}><span class="hw-navigation-drawer-label">${label}</span></a></li>`).join('')}</ul>`;
    html(root, `<div class="hw-app-shell"${sticky === 'none' ? '' : ` data-sticky="${sticky}"`}>
      <a class="hw-skip-link" data-hw="skip-link" href="#${shell.mainId}">${shell.skipLabel}</a>
      <div class="hw-app-shell-header"><header class="hw-portal-header" data-hw="portal-header">
        <a class="hw-link hw-portal-brand" href="${header.homeHref}">${header.brand}</a>
        <button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>${header.menuLabel}</button>
        <nav aria-label="${header.navigationLabel}" data-hw-portal-navigation><ul>${header.links.map(({ label, href, current }) => `<li><a class="hw-link" href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('')}</ul></nav>
        <div class="hw-portal-header-actions">
          <button class="hw-button" type="button" data-variant="secondary" data-size="md" aria-haspopup="dialog" data-hw-dialog-open="${menu}" data-hw-hide-from="lg">${sections}</button>
          <dialog class="hw-dialog hw-drawer hw-navigation-drawer" id="${menu}" data-hw="navigation-drawer" data-side="start" aria-labelledby="${menu}-title">
            <header class="hw-dialog-header"><h2 id="${menu}-title">${drawer.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${drawer.closeLabel}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
            <div class="hw-dialog-body"><nav class="hw-navigation-drawer-nav" aria-label="${drawer.navigationLabel}">${list}</nav></div>
          </dialog>
        </div>
      </header></div>
      <div class="hw-app-shell-body">
        <aside class="hw-app-shell-sidebar" aria-label="${shell.sidebarLabel}" data-hw-hide-below="lg"><nav class="hw-side-navigation hw-navigation-drawer-nav" aria-label="${sections}">${list}</nav></aside>
        <main class="hw-app-shell-main" id="${shell.mainId}" tabindex="-1">
          <header class="hw-page-header"><div class="hw-page-header-main"><div><h1 class="hw-page-header-title" tabindex="-1">${title}</h1><p>${description}</p></div></div></header>
          <p>${content}</p>
        </main>
        <aside class="hw-app-shell-aside" aria-label="${shell.asideLabel}"><div><p>${help.text}</p><a class="hw-link" href="#answers">${help.link}</a></div></aside>
      </div>
      <div class="hw-app-shell-footer"><footer class="hw-portal-footer">
        <div class="hw-portal-footer-main"><div class="hw-portal-footer-brand"><div class="hw-portal-footer-brand-marks">${footer.brand}</div></div></div>
        <div class="hw-portal-footer-bottom"><small>${footer.copyright}</small></div>
      </footer></div>
    </div>`);
    return enhance(root);
  },
  react(root, context) {
    const { sticky, shell, header, sections, drawer, items, title, description, content, help, footer } = texts(context);
    const menu = h(NavigationDrawer, { ...drawer, items, trigger: h(Button, { variant: 'secondary', 'data-hw-hide-from': 'lg' } as object, sections) });
    return mountReact(root, h(AppShell, {
      ...shell, sticky, header: h(PortalHeader, { ...header, actions: menu }), sidebar: h(SideNavigation, { label: sections, items, 'data-hw-hide-below': 'lg' } as never),
      aside: h('div', null, h('p', null, help.text), h(Link, { href: '#answers' }, help.link)), footer: h(PortalFooter, footer),
    }, h(PageHeader, { title, description }), h('p', null, content)));
  },
  vue(root, context) {
    const { sticky, shell, header, sections, drawer, items, title, description, content, help, footer } = texts(context);
    const menu = () => vh(VueNavigationDrawer, { ...drawer, items }, { trigger: ({ attrs }: { attrs: object }) => vh(VueButton, { variant: 'secondary', 'data-hw-hide-from': 'lg', ...attrs }, () => sections) });
    return mountVue(root, { render: () => vh(VueAppShell, { ...shell, sticky }, {
      header: () => vh(VuePortalHeader, header, { actions: menu }), sidebar: () => vh(VueSideNavigation, { label: sections, items, 'data-hw-hide-below': 'lg' }),
      aside: () => vh('div', [vh('p', help.text), vh(VueLink, { href: '#answers' }, () => help.link)]), footer: () => vh(VuePortalFooter, footer),
      default: () => [vh(VuePageHeader, { title, description }), vh('p', content)],
    }) });
  },
  angular(root, context) {
    const text = texts(context);
    @Component({
      selector: 'fixture-app-shell-page',
      standalone: true,
      imports: [HwAppShellComponent, HwButtonComponent, HwLinkDirective, HwNavigationDrawerComponent, HwPageHeaderComponent, HwPortalFooterComponent, HwPortalHeaderComponent, HwSideNavigationComponent],
      template: `<hw-app-shell [mainId]="text.shell.mainId" [skipLabel]="text.shell.skipLabel" [sidebarLabel]="text.shell.sidebarLabel" [asideLabel]="text.shell.asideLabel" [sticky]="text.sticky">
          <hw-portal-header hwShellHeader [brand]="text.header.brand" [homeHref]="text.header.homeHref" [links]="text.header.links" [menuLabel]="text.header.menuLabel" [navigationLabel]="text.header.navigationLabel">
            <button hwButton type="button" variant="secondary" data-hw-hide-from="lg" aria-haspopup="dialog" (click)="drawer.show($any($event.currentTarget))">{{ text.sections }}</button>
            <hw-navigation-drawer #drawer [title]="text.drawer.title" [navigationLabel]="text.drawer.navigationLabel" [closeLabel]="text.drawer.closeLabel" [items]="text.items" />
          </hw-portal-header>
          <nav hwSideNavigation hwShellSidebar data-hw-hide-below="lg" [label]="text.sections" [items]="text.items"></nav>
          <hw-page-header [title]="text.title" [description]="text.description" />
          <p>{{ text.content }}</p>
          <div hwShellAside><p>{{ text.help.text }}</p><a hwLink href="#answers">{{ text.help.link }}</a></div>
          <hw-portal-footer hwShellFooter [brand]="text.footer.brand" [copyright]="text.footer.copyright" [externalLabel]="text.footer.externalLabel" />
        </hw-app-shell>`,
    })
    class FixtureAppShellPage { text = text; }
    return mountAngular(root, FixtureAppShellPage);
  },
};

export default fixture;
