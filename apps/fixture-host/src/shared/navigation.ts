// Entries and documented vanilla markup of the navigation cases: the list that SideNavigation and NavigationDrawer share,
// and the links of a section.
import type { NavigationItem } from '@hawiyah/core';
import type { FixtureContext } from '../host';

type T = FixtureContext['t'];
type Row = Exclude<NavigationItem, { type: 'section' }>;

export const externalText = (t: T) => t('(opens in a new tab)', '(يفتح في علامة تبويب جديدة)');

/** Every kind of entry: a link, one with a description and a count, a group around the current page, a closed group, and a
 * section with a link of another site, an entry that is not available and an action. */
export function pages(t: T): NavigationItem[] {
  return [
    { id: 'home', label: t('Home', 'الرئيسية'), href: '#home', icon: 'home-01' },
    { id: 'requests', label: t('My requests', 'طلباتي'), description: t('Open and closed ones', 'المفتوحة والمغلقة'), href: '#requests', icon: 'file-01', badge: '3', badgeLabel: t('3 open', '3 مفتوحة') },
    { id: 'services', label: t('Services', 'الخدمات'), icon: 'layers-01', children: [
      { id: 'permits', label: t('Permits', 'التصاريح'), href: '#permits', current: true },
      { id: 'licences', label: t('Licences of shops and offices', 'رخص المحلات والمكاتب'), href: '#licences' },
    ] },
    { id: 'help', label: t('Help', 'المساعدة'), icon: 'message-01', children: [{ id: 'questions', label: t('Common questions', 'الأسئلة الشائعة'), href: '#questions' }] },
    { type: 'section', id: 'account', label: t('Account', 'الحساب'), children: [
      { id: 'regulations', label: t('Regulations', 'الأنظمة'), href: 'https://example.test/', external: true, icon: 'book-open-01' },
      { id: 'archive', label: t('Archive', 'الأرشيف'), description: t('Available from January', 'متاح من يناير'), disabled: true, icon: 'folder-01' },
      { type: 'action', id: 'sign-out', label: t('Sign out', 'تسجيل الخروج'), icon: 'arrow-right-01' },
    ] },
  ];
}

const icon = (name?: string) => name ? `<span class="hw-icon" data-icon="${name}"${/^arrow-(left|right)/.test(name) ? ' data-directional="true"' : ''} aria-hidden="true"></span>` : '';
const words = (text?: string) => text ? `<span class="hw-sr-only"> ${text}</span>` : '';
const inside = (item: Row, more = '') => {
  const label = `<span class="hw-navigation-drawer-label">${item.label}</span>`;
  return `${icon(item.icon)}${item.description ? `<span class="hw-navigation-drawer-copy">${label}<span class="hw-navigation-drawer-description">${item.description}</span></span>` : label}${item.badge ? `<span class="hw-badge hw-navigation-badge" data-size="sm"${item.badgeLabel ? ' aria-hidden="true"' : ''}>${item.badge}</span>${words(item.badgeLabel)}` : ''}${more}`;
};
/** The list as the application writes it for the vanilla controllers (packages/vanilla/PORTAL.md). */
export function vanillaPages(items: readonly NavigationItem[], t: T, heading: 'h2' | 'h3', prefix: string): string {
  return `<ul>${items.map((item) => {
    const entry = `<li data-hw-value="${item.id}">`, row = 'class="hw-navigation-drawer-row"';
    if (item.type === 'section') return `<li class="hw-navigation-section" data-hw-value="${item.id}"><${heading} class="hw-navigation-section-heading" id="${prefix}-${item.id}">${item.label}</${heading}>${vanillaPages(item.children, t, heading, prefix).replace('<ul>', `<ul aria-labelledby="${prefix}-${item.id}">`)}</li>`;
    if (item.disabled) return `${entry}<span ${row} aria-disabled="true">${inside(item)}</span></li>`;
    if (item.type === 'action') return `${entry}<button type="button" ${row}>${inside(item)}</button></li>`;
    if (item.children?.length) return `${entry}<details class="hw-navigation-drawer-group"><summary ${row}>${inside(item)}</summary>${vanillaPages(item.children, t, heading, prefix)}</details></li>`;
    return `${entry}<a ${row} href="${item.href}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}${item.current ? ' aria-current="page"' : ''}>${inside(item, item.external ? words(externalText(t)) : '')}</a></li>`;
  }).join('')}</ul>`;
}

export interface SectionLink { label: string; href: string; icon: string; current?: boolean; external?: boolean; badge?: string; badgeLabel?: string }
/** Seven links of a section, more than a phone shows in one row, with the current one behind its edge. */
export const sectionLinks = (t: T): SectionLink[] => [
  { label: t('Overview', 'نظرة عامة'), href: '#overview', icon: 'grid-view' },
  { label: t('Requests', 'الطلبات'), href: '#requests', icon: 'file-01', badge: '3', badgeLabel: t('3 open', '3 مفتوحة') },
  { label: t('Appointments', 'المواعيد'), href: '#appointments', icon: 'calendar-03' },
  { label: t('Payments, invoices and refunds', 'المدفوعات والفواتير والمبالغ المستردة'), href: '#payments', icon: 'briefcase-01' },
  { label: t('Documents', 'المستندات'), href: '#documents', icon: 'folder-01', current: true },
  { label: t('Regulations', 'الأنظمة'), href: 'https://example.test/', icon: 'book-open-01', external: true },
  { label: t('Contact', 'التواصل'), href: '#contact', icon: 'message-01' },
];
/** The bar of a phone has at most five places; the current one has no count, another one has. */
export const barLinks = (t: T): SectionLink[] => [
  { label: t('Home', 'الرئيسية'), href: '#home', icon: 'home-01' },
  { label: t('Requests', 'الطلبات'), href: '#requests', icon: 'file-01', current: true, badge: '3', badgeLabel: t('3 open', '3 مفتوحة') },
  { label: t('Messages', 'الرسائل'), href: '#messages', icon: 'message-01', badge: '12', badgeLabel: t('12 new', '12 جديدة') },
  { label: t('Search', 'البحث'), href: '#search', icon: 'search-01' },
];
/** The row of a section as the application writes it (packages/vanilla/PORTAL.md). */
export function vanillaSection(items: readonly SectionLink[], t: T, label: string, attributes = '', mobile = false): string {
  return `<nav class="hw-secondary-nav" data-hw="secondary-nav" aria-label="${label}"${attributes}><ul>${items.map((item) => {
    const hidden = item.badgeLabel ? ' aria-hidden="true"' : '';
    const mark = mobile && item.badge ? `<span class="hw-navigation-icon">${icon(item.icon)}<span class="hw-indicator-mark" data-tone="${item.current ? 'primary' : 'neutral'}"${hidden}>${item.badge}</span></span>` : mobile ? icon(item.icon) : '';
    const badge = item.badge && !mobile ? `<span class="hw-badge hw-navigation-badge" data-size="sm"${hidden}>${item.badge}</span>` : '';
    return `<li><a href="${item.href}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}${item.current ? ' aria-current="page"' : ''}>${mark}<span>${item.label}</span>${badge}${item.badge ? words(item.badgeLabel) : ''}${item.external ? words(externalText(t)) : ''}</a></li>`;
  }).join('')}</ul></nav>`;
}
