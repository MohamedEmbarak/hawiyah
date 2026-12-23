// portal-layout: a page of a portal in its whole frame. The stamp of the platform, the header with its menu, the secondary
// navigation, the breadcrumb with the title, and the footer start and end at one edge.
import { Component } from '@angular/core';
import { HwPageHeaderComponent, HwPortalLayoutComponent, HwSiteVerificationComponent } from '@hawiyah/angular';
import { PageHeader, PortalLayout, SiteVerification } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { PageHeader as VuePageHeader, PortalLayout as VuePortalLayout, SiteVerification as VueSiteVerification } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t, adapter }: FixtureContext) => ({
  stamp: {
    label: t('A government website of the Kingdom', 'موقع حكومي في المملكة'),
    detailsLabel: t('How to check', 'كيفية التحقق'),
    domainLabel: t('The address of the site is', 'عنوان الموقع هو'),
    domainDescription: t('Compare it with the address in the browser.', 'قارنه بالعنوان الظاهر في المتصفح.'),
    httpsLabel: t('The connection uses HTTPS', 'يستخدم الاتصال بروتوكول HTTPS'),
    httpsDescription: t('What you send is encrypted.', 'البيانات المرسلة مشفرة.'),
    domain: 'example.test',
  },
  page: {
    brand: t('Permits portal', 'بوابة التصاريح'),
    mainId: `content-${adapter}`,
    skipLabel: t('Skip to the content', 'انتقل إلى المحتوى'),
    menuLabel: t('Menu', 'القائمة'),
    navigationLabel: t('Main navigation', 'التنقل الرئيسي'),
    headerProps: { homeHref: '#home', links: [{ label: t('Services', 'الخدمات'), href: '#services', current: true }, { label: t('Support', 'الدعم'), href: '#support' }] },
    secondaryLabel: t('Services pages', 'صفحات الخدمات'),
    secondaryNavigation: [{ label: t('Building permits', 'رخص البناء'), href: '#building', current: true }, { label: t('Shop permits', 'رخص المحلات'), href: '#shops' }],
    breadcrumbLabel: t('Path', 'المسار'),
    breadcrumbs: [{ label: t('Home', 'الرئيسية'), href: '#home' }, { label: t('Services', 'الخدمات'), href: '#services' }, { label: t('Building permits', 'رخص البناء') }],
    footerLabel: t('Links of the portal', 'روابط البوابة'),
    footerProps: {
      externalLabel: t('opens in a new tab', 'يفتح في علامة تبويب جديدة'),
      links: [{ label: t('Privacy', 'الخصوصية'), href: '#privacy' }, { label: t('Accessibility', 'إمكانية الوصول'), href: '#accessibility' }],
      copyright: t('Rights reserved', 'الحقوق محفوظة'),
    },
  },
  title: t('Building permits', 'رخص البناء'),
  description: t('Requests for new buildings and for changes to existing ones.', 'طلبات المباني الجديدة وتعديل المباني القائمة.'),
});
type Texts = ReturnType<typeof texts>;

const link = ({ label, href, current }: { label: string; href: string; current?: boolean }) => `<a class="hw-link" href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a>`;

function vanillaStamp({ stamp }: Texts): string {
  return `<aside class="hw-site-verification" aria-label="${stamp.label}"><details>
      <summary><span>${stamp.label}</span><span class="hw-verification-toggle">${stamp.detailsLabel}<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
      <div class="hw-verification-content"><div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>${stamp.domainLabel} <bdi>${stamp.domain}</bdi></h2><p>${stamp.domainDescription}</p></div></section>
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>${stamp.httpsLabel}</h2><p>${stamp.httpsDescription}</p></div></section>
      </div></div>
    </details></aside>`;
}

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context), { page } = text;
    html(root, `${vanillaStamp(text)}<div class="hw-portal-layout">
      <header class="hw-portal-header" data-hw="portal-header">
        <a class="hw-skip-link" href="#${page.mainId}">${page.skipLabel}</a>
        <a class="hw-link hw-portal-brand" href="${page.headerProps.homeHref}">${page.brand}</a>
        <button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>${page.menuLabel}</button>
        <nav aria-label="${page.navigationLabel}" data-hw-portal-navigation><ul>${page.headerProps.links.map((item) => `<li>${link(item)}</li>`).join('')}</ul></nav>
      </header>
      <nav class="hw-secondary-nav" aria-label="${page.secondaryLabel}" data-variant="default"><ul>${page.secondaryNavigation.map((item) => `<li><a href="${item.href}"${item.current ? ' aria-current="page"' : ''}><span>${item.label}</span></a></li>`).join('')}</ul></nav>
      <main class="hw-portal-layout-main hw-container" id="${page.mainId}" tabindex="-1">
        <nav class="hw-breadcrumb" aria-label="${page.breadcrumbLabel}"><ol>${page.breadcrumbs.map(({ label, href }) => `<li>${href ? `<a href="${href}">${label}</a>` : `<span aria-current="page">${label}</span>`}</li>`).join('')}</ol></nav>
        <header class="hw-page-header"><div class="hw-page-header-main"><div><h1>${text.title}</h1><p>${text.description}</p></div></div></header>
      </main>
      <footer class="hw-portal-footer">
        <div class="hw-portal-footer-main">
          <div class="hw-portal-footer-brand"><div class="hw-portal-footer-brand-marks">${page.brand}</div></div>
          <nav class="hw-portal-footer-group" aria-label="${page.footerLabel}"><h2>${page.footerLabel}</h2><ul class="hw-portal-footer-links">${page.footerProps.links.map((item) => `<li>${link(item)}</li>`).join('')}</ul></nav>
        </div>
        <div class="hw-portal-footer-bottom"><small>${page.footerProps.copyright}</small></div>
      </footer>
    </div>`);
    return enhance(root);
  },
  react(root, context) {
    const { stamp, page, title, description } = texts(context);
    return mountReact(root, h('div', null, h(SiteVerification, stamp), h(PortalLayout, page, h(PageHeader, { title, description }))));
  },
  vue(root, context) {
    const { stamp, page, title, description } = texts(context);
    return mountVue(root, { render: () => vh('div', [vh(VueSiteVerification, stamp), vh(VuePortalLayout, page, () => vh(VuePageHeader, { title, description }))]) });
  },
  angular(root, context) {
    const text = texts(context);
    @Component({
      selector: 'fixture-portal-layout',
      standalone: true,
      imports: [HwPageHeaderComponent, HwPortalLayoutComponent, HwSiteVerificationComponent],
      template: `<hw-site-verification [label]="stamp.label" [detailsLabel]="stamp.detailsLabel" [domain]="stamp.domain" [domainLabel]="stamp.domainLabel" [domainDescription]="stamp.domainDescription" [httpsLabel]="stamp.httpsLabel" [httpsDescription]="stamp.httpsDescription" />
        <hw-portal-layout [brand]="page.brand" [mainId]="page.mainId" [skipLabel]="page.skipLabel" [menuLabel]="page.menuLabel" [navigationLabel]="page.navigationLabel" [headerProps]="page.headerProps" [secondaryNavigation]="page.secondaryNavigation" [secondaryLabel]="page.secondaryLabel" [breadcrumbs]="page.breadcrumbs" [breadcrumbLabel]="page.breadcrumbLabel" [footerProps]="page.footerProps" [footerLabel]="page.footerLabel">
          <hw-page-header [title]="text.title" [description]="text.description" />
        </hw-portal-layout>`,
    })
    class FixturePortalLayout {
      text = text;
      stamp = text.stamp;
      page = text.page;
    }
    return mountAngular(root, FixturePortalLayout);
  },
};

export default fixture;
