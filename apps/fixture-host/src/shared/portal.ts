// Navigation data and documented vanilla markup of the PortalHeader cases.
import type { FixtureContext } from '../host';

export interface Destination { label: string; href: string; current?: boolean; external?: boolean; badge?: string; badgeLabel?: string }
export interface Branch extends Destination { groups?: { label?: string; links: Destination[] }[] }

export function branchLinks(t: FixtureContext['t']): Branch[] {
  return [
    { label: t('Services', 'الخدمات'), href: '#all-services', groups: [
      { label: t('For individuals', 'للأفراد'), links: [
        { label: t('Request a permit', 'طلب تصريح'), href: '#permit', current: true },
        { label: t('Track a request', 'متابعة طلب'), href: '#track' },
      ] },
      { label: t('For businesses', 'للمنشآت'), links: [{ label: t('Register a business', 'تسجيل منشأة'), href: '#register-business' }] },
    ] },
    { label: t('Support', 'الدعم'), href: '#support', groups: [{ links: [
      { label: t('Common questions', 'الأسئلة الشائعة'), href: '#questions' },
      { label: t('Contact us', 'اتصل بنا'), href: '#contact' },
    ] }] },
    { label: t('About the platform', 'عن المنصة'), href: '#about' },
  ];
}

export function flatLinks(t: FixtureContext['t']): Destination[] {
  return [
    { label: t('Services', 'الخدمات'), href: '#services', current: true },
    { label: t('Support', 'الدعم'), href: '#support' },
    { label: t('About the platform', 'عن المنصة'), href: '#about' },
  ];
}

/** Links with a count and links to another site, in the row and inside a branch. */
export function markedLinks(t: FixtureContext['t']): Branch[] {
  return [
    { label: t('Requests', 'الطلبات'), href: '#requests', current: true, badge: '3', badgeLabel: t('3 open', '3 مفتوحة') },
    { label: t('Services', 'الخدمات'), href: '#all-services', badge: t('New', 'جديد'), groups: [{ label: t('For businesses', 'للمنشآت'), links: [
      { label: t('Register a business', 'تسجيل منشأة'), href: '#register-business', badge: '2', badgeLabel: t('2 drafts', 'مسودتان') },
      { label: t('Chambers of commerce', 'الغرف التجارية'), href: 'https://example.test/chambers', external: true },
    ] }] },
    { label: t('Regulations', 'الأنظمة'), href: 'https://example.test/', external: true },
  ];
}

export const headerTexts = (t: FixtureContext['t']) => ({
  brand: t('Services portal', 'بوابة الخدمات'),
  navigationLabel: t('Main navigation', 'التنقل الرئيسي'),
  menuLabel: t('Menu', 'القائمة'),
});

const badge = (item: Destination) => item.badge ? `<span class="hw-badge hw-navigation-badge" data-size="sm"${item.badgeLabel ? ' aria-hidden="true"' : ''}>${item.badge}</span>${item.badgeLabel ? `<span class="hw-sr-only"> ${item.badgeLabel}</span>` : ''}` : '';
function anchor(item: Destination, extra = '', externalLabel = ''): string {
  return `<a class="hw-link${extra}" href="${item.href}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}${item.current ? ' aria-current="page"' : ''}>${item.label}${badge(item)}${item.external ? `<span class="hw-sr-only"> ${externalLabel}</span>` : ''}</a>`;
}

/** The documented vanilla list of a grouped navigation (packages/vanilla/PORTAL.md). */
export function vanillaList(items: Branch[], externalLabel = ''): string {
  return items
    .map((item) => {
      if (!item.groups) return `<li>${anchor(item, '', externalLabel)}</li>`;
      const groups = item.groups
        .map((group) => `<section class="hw-portal-branch-group">${group.label ? `<h2>${group.label}</h2>` : ''}<ul>${group.links.map((child) => `<li>${anchor(child, '', externalLabel)}</li>`).join('')}</ul></section>`)
        .join('');
      const current = item.groups.some((group) => group.links.some((link) => link.current));
      return `<li><details class="hw-portal-branch" data-hw-portal-branch${current ? ' data-current="true"' : ''}><summary>${item.label}${badge(item)}</summary><div class="hw-portal-branch-panel">${anchor(item, ' hw-portal-branch-overview')}${groups}</div></details></li>`;
    })
    .join('');
}

/** The documented vanilla header around such a list. */
export function vanillaHeader(t: FixtureContext['t'], items: Branch[], externalLabel = ''): string {
  const text = headerTexts(t);
  return `<header class="hw-portal-header" data-hw="portal-header"><a class="hw-portal-brand" href="#home"><span>${text.brand}</span></a><button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>${text.menuLabel}</button><nav aria-label="${text.navigationLabel}" data-hw-portal-navigation><ul>${vanillaList(items, externalLabel)}</ul></nav></header>`;
}
