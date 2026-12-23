// Five trails of one portal: three pages, five pages with an icon, seven pages with a page that is off and one without an
// address, and the last one again on the primary and on the dark neutral colour. On a phone each shows the way back.
import { Component } from '@angular/core';
import { HwBreadcrumbComponent } from '@hawiyah/angular';
import { Breadcrumb } from '@hawiyah/react';
import { createBreadcrumb } from '@hawiyah/vanilla';
import { Breadcrumb as VueBreadcrumb } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const content = (t: FixtureContext['t']) => {
  const home = { label: t('Home', 'الرئيسية'), href: '#home', icon: 'home-01' }, services = { label: t('Services', 'الخدمات'), href: '#services' }, licences = { label: t('Commercial licences', 'الرخص التجارية'), href: '#licences' };
  const archive = { label: t('Archive', 'الأرشيف') }, closed = { label: t('Closed requests', 'الطلبات المغلقة'), href: '#closed', disabled: true }, branch = { label: t('Branch in Riyadh', 'فرع الرياض'), href: '#branch' }, renewal = { label: t('Renewal of a licence', 'تجديد رخصة') };
  const long = [home, services, licences, branch, closed, archive, renewal];
  return {
    expandLabel: t('Show every page of the path', 'عرض جميع صفحات المسار'), backLabel: t('Back to {label}', 'العودة إلى {label}'),
    trails: [
      { id: 'short', label: t('Service path', 'مسار الخدمة'), items: [home, services, renewal] }, { id: 'medium', label: t('Licence path', 'مسار الرخصة'), items: [home, services, licences, branch, renewal] }, { id: 'long', label: t('Request path', 'مسار الطلب'), items: long },
      { id: 'colour', label: t('Path on colour', 'مسار على لون'), items: long, onColor: true }, { id: 'inverse', label: t('Path on dark', 'مسار على خلفية داكنة'), items: long, inverse: true },
      { id: 'top', label: t('Path of a start page', 'مسار صفحة البداية'), items: [archive, renewal] },
    ] as { id: string; label: string; items: { label: string; href?: string; icon?: string; disabled?: boolean }[]; onColor?: boolean; inverse?: boolean }[],
  };
};
const surface = ({ onColor, inverse }: { onColor?: boolean; inverse?: boolean }) => `padding: .5rem 1rem;${onColor ? ' background: var(--hw-color-primary)' : inverse ? ' background: var(--hw-color-inverse); --hw-on-color: var(--hw-color-on-inverse)' : ''}`;

export default {
  vanilla(root, { t }) {
    const { trails, expandLabel, backLabel } = content(t);
    html(root, trails.map(({ id, label, items, ...on }) => `<div data-trail="${id}" style="${surface(on)}"><nav class="hw-breadcrumb" data-hw="breadcrumb" aria-label="${label}" data-hw-expand-label="${expandLabel}" data-hw-back-label="${backLabel}"${on.onColor ? ' data-on-color="true"' : ''}><ol>${items.map((item, index) => {
      const words = `${item.icon ? `<span class="hw-icon" data-icon="${item.icon}" data-size="sm" aria-hidden="true"></span>` : ''}${item.label}`;
      return `<li>${index === items.length - 1 ? `<span aria-current="page">${words}</span>` : item.disabled ? `<span role="link" aria-disabled="true">${words}</span>` : item.href ? `<a href="${item.href}">${words}</a>` : `<span>${words}</span>`}</li>`;
    }).join('')}</ol></nav></div>`).join(''));
    const controllers = [...root.querySelectorAll<HTMLElement>('.hw-breadcrumb')].map((nav) => createBreadcrumb(nav));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, { t }) {
    const { trails, expandLabel, backLabel } = content(t);
    const style = ({ onColor, inverse }: { onColor?: boolean; inverse?: boolean }) => ({ padding: '.5rem 1rem', ...(onColor && { background: 'var(--hw-color-primary)' }), ...(inverse && { background: 'var(--hw-color-inverse)', '--hw-on-color': 'var(--hw-color-on-inverse)' }) });
    return mountReact(root, h('div', null, trails.map(({ id, label, items, ...on }) => h('div', { key: id, 'data-trail': id, style: style(on) }, h(Breadcrumb, { label, expandLabel, items, getBackLabel: backLabel, onColor: on.onColor })))));
  },
  vue(root, { t }) {
    const { trails, expandLabel, backLabel } = content(t);
    return mountVue(root, { render: () => trails.map(({ id, label, items, ...on }) => vh('div', { 'data-trail': id, style: surface(on) }, [vh(VueBreadcrumb, { label, expandLabel, items, getBackLabel: backLabel, onColor: on.onColor })])) });
  },
  angular(root, { t }) {
    const text = content(t);
    @Component({
      selector: 'fixture-breadcrumb',
      standalone: true,
      imports: [HwBreadcrumbComponent],
      template: `@for (trail of text.trails; track trail.id) {<div [attr.data-trail]="trail.id" [style]="surface(trail)"><hw-breadcrumb [label]="trail.label" [expandLabel]="text.expandLabel" [getBackLabel]="text.backLabel" [items]="trail.items" [onColor]="!!trail.onColor" /></div>}`,
    })
    class FixtureBreadcrumb { text = text; surface = surface; }
    return mountAngular(root, FixtureBreadcrumb);
  },
} satisfies FixtureCase;
