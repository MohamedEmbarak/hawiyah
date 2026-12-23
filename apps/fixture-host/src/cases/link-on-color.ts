// link-on-color: the variants of Link on a surface in the brand colour ("primary"), on a dark one and on the colour of the
// footer, which name their own colour, on a light card inside the first ("card") and on the page. "self" is a link that
// says by itself that it stands on the brand colour.
import { Component } from '@angular/core';
import { HwLinkComponent } from '@hawiyah/angular';
import { Link, type LinkProps } from '@hawiyah/react';
import { Link as VueLink } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { externalText } from '../shared/navigation';

const paint = (fill: string, text: string, own = false) => ({ padding: '1rem', lineHeight: '1.5', background: `var(--hw-color-${fill})`, color: `var(--hw-color-${text})`, ...(own && { '--hw-on-color': `var(--hw-color-${text})` }) });
const surfaces = {
  primary: { on: 'true', style: paint('primary', 'on-primary') },
  inverse: { on: undefined, style: paint('inverse', 'on-inverse', true) },
  footer: { on: undefined, style: paint('footer', 'on-footer', true) },
  card: { on: 'false', style: paint('surface', 'text') },
  page: { on: undefined, style: paint('canvas', 'text') },
} as const;
const names = Object.keys(surfaces) as (keyof typeof surfaces)[];
const css = (style: object) => Object.entries(style).map(([name, value]) => `${name.replace('lineHeight', 'line-height')}: ${value}`).join('; ');
const kinds = ['default', 'neutral', 'standalone', 'forward', 'disabled', 'external'] as const;
const links = (t: FixtureContext['t']): Record<(typeof kinds)[number] | 'self', Pick<LinkProps, 'variant' | 'icon' | 'iconEnd' | 'disabled' | 'external' | 'externalLabel' | 'onColor'> & { text: string }> => ({
  default: { text: t('All services', 'كل الخدمات') },
  neutral: { text: t('About the platform', 'عن المنصة'), variant: 'neutral' },
  standalone: { text: t('Back to the requests', 'العودة إلى الطلبات'), variant: 'standalone', icon: 'arrow-left-01' },
  forward: { text: t('Start the request', 'بدء الطلب'), variant: 'standalone', iconEnd: 'arrow-right-01' },
  disabled: { text: t('Archive', 'الأرشيف'), disabled: true },
  external: { text: t('Regulations', 'الأنظمة'), external: true, externalLabel: externalText(t) },
  self: { text: t('All services', 'كل الخدمات'), onColor: true },
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const all = links(t), icon = (name: string) => `<span class="hw-icon" data-icon="${name}" data-directional="true" data-size="sm" aria-hidden="true"></span>`;
    const link = (kind: keyof typeof all) => {
      const { text, variant, icon: before, iconEnd: after, disabled, external, externalLabel, onColor } = all[kind];
      return `<a class="hw-link" data-kind="${kind}"${variant ? ` data-variant="${variant}"` : ''}${disabled ? ' role="link" aria-disabled="true" tabindex="-1"' : ` href="${external ? 'https://example.test/' : '#services'}"`}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}${onColor ? ' data-on-color="true"' : ''}>${before ? icon(before) : ''}${text}${after ? icon(after) : ''}${external ? `<span class="hw-sr-only"> ${externalLabel}</span>` : ''}</a>`;
    };
    const surface = (name: keyof typeof surfaces) => `<div class="fixture-row" data-look="${name}"${surfaces[name].on ? ` data-on-color="${surfaces[name].on}"` : ''} style="${css(surfaces[name].style)}">${kinds.map(link).join('')}</div>`;
    html(root, `${names.map((name) => name === 'card' ? `<div data-on-color="true">${surface(name)}</div>` : surface(name)).join('')}<div data-look="self" style="${css(surfaces.primary.style)}">${link('self')}</div>`);
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const all = links(t);
    const link = (kind: keyof typeof all) => { const { text, ...props } = all[kind]; return h(Link, { key: kind, ...props, href: props.external ? 'https://example.test/' : '#services', ...{ 'data-kind': kind } }, text); };
    const surface = (name: keyof typeof surfaces) => h('div', { key: name, className: 'fixture-row', 'data-look': name, 'data-on-color': surfaces[name].on, style: surfaces[name].style }, kinds.map(link));
    return mountReact(root, h('div', null, names.map((name) => name === 'card' ? h('div', { key: name, 'data-on-color': 'true' }, surface(name)) : surface(name)), h('div', { 'data-look': 'self', style: surfaces.primary.style }, link('self'))));
  },
  vue(root, { t }) {
    const all = links(t);
    const link = (kind: keyof typeof all) => { const { text, ...props } = all[kind]; return vh(VueLink, { ...props, href: props.external ? 'https://example.test/' : '#services', 'data-kind': kind }, () => text); };
    const surface = (name: keyof typeof surfaces) => vh('div', { class: 'fixture-row', 'data-look': name, 'data-on-color': surfaces[name].on, style: surfaces[name].style }, kinds.map(link));
    return mountVue(root, { render: () => vh('div', [...names.map((name) => name === 'card' ? vh('div', { 'data-on-color': 'true' }, [surface(name)]) : surface(name)), vh('div', { 'data-look': 'self', style: surfaces.primary.style }, [link('self')])]) });
  },
  angular(root, { t }) {
    const link = (kind: string) => `<a hwLink data-kind="${kind}" [href]="all.${kind}.external ? 'https://example.test/' : '#services'" [variant]="all.${kind}.variant" [icon]="all.${kind}.icon" [iconEnd]="all.${kind}.iconEnd" [disabled]="all.${kind}.disabled" [external]="all.${kind}.external" [externalLabel]="all.${kind}.externalLabel" [onColor]="all.${kind}.onColor">{{ all.${kind}.text }}</a>`;
    const surface = (name: keyof typeof surfaces) => `<div class="fixture-row" data-look="${name}"${surfaces[name].on ? ` data-on-color="${surfaces[name].on}"` : ''} style="${css(surfaces[name].style)}">${kinds.map(link).join('')}</div>`;
    @Component({
      selector: 'fixture-link-on-color',
      standalone: true,
      imports: [HwLinkComponent],
      template: `${names.map((name) => name === 'card' ? `<div data-on-color="true">${surface(name)}</div>` : surface(name)).join('')}<div data-look="self" style="${css(surfaces.primary.style)}">${link('self')}</div>`,
    })
    class FixtureLinkOnColor {
      all = links(t);
    }
    return mountAngular(root, FixtureLinkOnColor);
  },
};

export default fixture;
