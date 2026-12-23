// button: how Button and IconButton look on a page. Every variant; the three sizes with an icon; an icon on both sides; a
// long label; what loads, with an icon, without one and as an icon alone; what is unavailable, one that a reader can still
// reach and one that cannot be reached; pressed; links, one to a new tab and two without an address; icon buttons with a mark
// of one, two and three characters and a dot, also pressed and unavailable. button-ground shows them on coloured grounds.
import { Component } from '@angular/core';
import { HwButtonComponent, HwIconButtonComponent } from '@hawiyah/angular';
import { h as vh } from 'vue';
import { h, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { buttonMarkup, buttonTemplate, type ButtonShape } from '../shared/button-markup';
import { mountButtons, reactButton, vueButton } from '../shared/button-nodes';
import { markupRow, reactRow, vueRow, type Shown } from '../shared/look';

const variants = ['primary', 'default', 'danger', 'outline-danger', 'ghost-danger', 'secondary', 'outline', 'ghost', 'soft', 'link'], sizes = ['sm', 'md', 'lg'];

function scenes({ t, adapter }: FixtureContext) {
  const text = {
    save: t('Save', 'حفظ'), download: t('Download', 'تنزيل'), refresh: t('Refresh the list', 'تحديث القائمة'), refreshing: t('Refreshing the list', 'جارٍ تحديث القائمة'), search: t('Search', 'بحث'), requests: t('Requests', 'الطلبات'),
    guide: t('Guide', 'الدليل'), newTab: t('opens in a new tab', 'يفتح في علامة تبويب جديدة'), news: t('Notifications', 'الإشعارات'), pin: t('Pin', 'تثبيت'),
    long: t('Download the certified copy of the commercial registration certificate', 'تنزيل النسخة المصدقة من شهادة السجل التجاري'),
    why: t('The request can be sent when every document is there.', 'يمكن إرسال الطلب عند اكتمال الوثائق.'), send: t('Send the request', 'إرسال الطلب'),
    unread: (count: string) => t(`${count} unread notifications`, `${count} إشعارات غير مقروءة`), waiting: t('Unread notifications', 'إشعارات غير مقروءة'),
  };
  const mark = (name: string, shape: ButtonShape): readonly [string, ButtonShape] => [name, { label: text.news, icon: 'message-01', id: `${adapter}-${name}`, ...shape }];
  const shown: Shown<ButtonShape> = [
    ...variants.map((variant) => [`variant-${variant}`, { variant, text: text.save }] as const),
    ...sizes.map((size) => [`size-${size}`, { size, icon: 'download-01', text: text.download }] as const),
    ['both', { variant: 'secondary', icon: 'file-01', iconEnd: 'arrow-right-01', text: text.requests }],
    ['long', { variant: 'secondary', icon: 'download-01', iconEnd: 'arrow-right-01', text: text.long }],
    ['busy', { loading: true, loadingMessage: text.refreshing, text: text.save }],
    ['busy-icon', { icon: 'download-01', loading: true, loadingMessage: text.refreshing, text: text.download }],
    ['busy-alone', { label: text.refresh, icon: 'reload', loading: true, loadingMessage: text.refreshing }],
    ['disabled', { variant: 'secondary', disabled: true, text: text.save }],
    ['reachable', { disabled: true, focusableWhenDisabled: true, 'aria-describedby': `${adapter}-why`, text: text.send }],
    ['pressed', { variant: 'outline', pressed: true, text: text.pin }],
    ['pressed-alone', { label: text.pin, icon: 'star', pressed: true }],
    ['link', { variant: 'outline', href: '#requests', iconEnd: 'arrow-right-01', text: text.requests }],
    ['link-new-tab', { variant: 'link', href: '#guide', external: true, externalLabel: text.newTab, text: text.guide }],
    ['link-off', { variant: 'secondary', href: '#requests', disabled: true, text: text.requests }],
    ['link-reachable', { variant: 'secondary', href: '#requests', disabled: true, focusableWhenDisabled: true, text: text.requests }],
    ...sizes.map((size) => [`alone-${size}`, { size, label: text.search, icon: 'search-01' }] as const),
    ['alone-circle', { shape: 'circle', variant: 'outline', label: text.search, icon: 'search-01' }],
    mark('mark-1', { badge: '3', badgeLabel: text.unread('3') }), mark('mark-2', { badge: '12', badgeLabel: text.unread('12') }), mark('mark-3', { badge: '99+', badgeLabel: text.unread('99') }), mark('mark-dot', { badgeLabel: text.waiting }),
    mark('mark-pressed', { badge: '3', badgeLabel: text.unread('3'), pressed: true }), mark('mark-off', { badge: '3', badgeLabel: text.unread('3'), disabled: true }),
  ];
  return { shown, why: text.why, id: `${adapter}-why` };
}

const fixture: FixtureCase = {
  vanilla(root, context) {
    const { shown, why, id } = scenes(context);
    return mountButtons(root, `${markupRow(shown.map(([name, shape]) => [name, buttonMarkup(shape)] as const))}<p id="${id}">${why}</p>`);
  },
  react(root, context) {
    const { shown, why, id } = scenes(context);
    return mountReact(root, h('div', null, reactRow(shown.map(([name, shape]) => [name, reactButton(shape)] as const)), h('p', { id }, why)));
  },
  vue(root, context) {
    const { shown, why, id } = scenes(context);
    return mountVue(root, { render: () => vh('div', [vueRow(shown.map(([name, shape]) => [name, vueButton(shape)] as const)), vh('p', { id }, why)]) });
  },
  angular(root, context) {
    const { shown, why, id } = scenes(context);
    @Component({ selector: 'fixture-button', standalone: true, imports: [HwButtonComponent, HwIconButtonComponent], template: `${markupRow(shown.map(([name, shape]) => [name, buttonTemplate(shape)] as const))}<p id="${id}">${why}</p>` })
    class Fixture {}
    return mountAngular(root, Fixture);
  },
};
export default fixture;
