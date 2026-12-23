// icon: the icon and the Featured icon. An icon on its own, in its three sizes, beside a text, with a name, in buttons of
// three sizes; the five arrows that turn with the direction and one that is meant physically; an icon of the application,
// whose artwork the test adds, and the same one as an arrow. The Featured icon in its four sizes, each tone in each style,
// as a square and beside a long title.
import { Component } from '@angular/core';
import { HwButtonComponent, HwFeaturedIconComponent, HwIconComponent } from '@hawiyah/angular';
import { Button, FeaturedIcon, Icon, type FeaturedIconProps, type IconProps } from '@hawiyah/react';
import { Button as VueButton, FeaturedIcon as VueFeaturedIcon, Icon as VueIcon } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';

const sizes = ['sm', 'md', 'lg'] as const;
const arrows = ['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01'] as const;
const tones = ['neutral', 'primary', 'info', 'success', 'warning', 'danger'] as const;
const styles = ['light', 'outline', 'dark'] as const;
type Shape = Pick<IconProps, 'name' | 'size' | 'label' | 'directional'> & { own?: string };
type Tile = Pick<FeaturedIconProps, 'icon' | 'size' | 'tone' | 'iconStyle' | 'shape'>;

const texts = (t: FixtureContext['t']) => ({
  home: t('Home', 'الرئيسية'),
  download: t('Download', 'تنزيل'),
  title: t('The licence is issued after the municipality has inspected the premises', 'تصدر الرخصة بعد أن تعاين البلدية الموقع'),
});
const icons = (text: ReturnType<typeof texts>): readonly (readonly [string, Shape])[] => [
  ['alone', { name: 'home-01' }],
  ...sizes.map((size) => [`size-${size}`, { name: 'home-01', size }] as const),
  ['named', { name: 'download-01', label: text.download }],
  ...arrows.map((name) => [name, { name }] as const),
  ['physical', { name: 'arrow-left-01', directional: false }],
  ['own', { name: 'own-icon', own: 'fixture-own-icon' }],
  ['own-arrow', { name: 'own-icon', own: 'fixture-own-icon', directional: true }],
];
const tiles: readonly (readonly [string, Tile])[] = [
  ...([...sizes, 'xl'] as const).map((size) => [`tile-${size}`, { icon: 'home-01', size }] as const),
  ...tones.flatMap((tone) => styles.map((iconStyle) => [`tile-${tone}-${iconStyle}`, { icon: 'home-01', tone, iconStyle }] as const)),
  ['tile-square', { icon: 'arrow-right-01', size: 'lg', tone: 'primary', iconStyle: 'light', shape: 'square' }],
];
const attributes = (values: Record<string, string | undefined>) => Object.entries(values).filter(([, value]) => value !== undefined).map(([name, value]) => ` ${name}="${value}"`).join('');
const long = 'display: flex; gap: .5rem; inline-size: 12rem';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const icon = ({ name, size, label, directional, own }: Shape) => `<span class="hw-icon${own ? ` ${own}` : ''}"${attributes({ 'data-icon': name, 'data-directional': directional ?? (arrows as readonly string[]).includes(name) ? 'true' : undefined, 'data-size': size, role: label && 'img', 'aria-label': label, 'aria-hidden': label ? undefined : 'true' })}></span>`;
    const tile = ({ icon: name, size, tone, iconStyle, shape }: Tile) => `<span class="hw-icon-background" data-variant="featured"${attributes({ 'data-size': size, 'data-tone': tone, 'data-style': iconStyle, 'data-shape': shape })} aria-hidden="true"><span class="hw-icon" data-icon="${name}"${name.startsWith('arrow-right') ? ' data-directional="true"' : ''}></span></span>`;
    html(root, markupRow([
      ...icons(text).map(([name, shape]) => [name, icon(shape)] as const),
      ['beside', `<p>${icon({ name: 'home-01' })} ${text.home}</p>`],
      ...sizes.map((size) => [`button-${size}`, `<button class="hw-button" type="button" data-variant="primary" data-size="${size}">${icon({ name: 'download-01' })}${text.download}</button>`] as const),
      ...tiles.map(([name, shape]) => [name, tile(shape)] as const),
      ['tile-long', `<div style="${long}">${tile({ icon: 'certificate-01', size: 'lg' })}<strong>${text.title}</strong></div>`],
    ]));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t), icon = ({ own, ...shape }: Shape) => h(Icon, { ...shape, className: own });
    return mountReact(root, reactRow([
      ...icons(text).map(([name, shape]) => [name, icon(shape)] as const),
      ['beside', h('p', null, icon({ name: 'home-01' }), ' ', text.home)],
      ...sizes.map((size) => [`button-${size}`, h(Button, { size }, icon({ name: 'download-01' }), text.download)] as const),
      ...tiles.map(([name, shape]) => [name, h(FeaturedIcon, shape)] as const),
      ['tile-long', h('div', { style: { display: 'flex', gap: '.5rem', inlineSize: '12rem' } }, h(FeaturedIcon, { icon: 'certificate-01', size: 'lg' }), h('strong', null, text.title))],
    ]));
  },
  vue(root, { t }) {
    const text = texts(t), icon = ({ own, ...shape }: Shape) => vh(VueIcon, { ...shape, class: own });
    return mountVue(root, { render: () => vueRow([
      ...icons(text).map(([name, shape]) => [name, icon(shape)] as const),
      ['beside', vh('p', [icon({ name: 'home-01' }), ' ', text.home])],
      ...sizes.map((size) => [`button-${size}`, vh(VueButton, { size }, () => [icon({ name: 'download-01' }), text.download])] as const),
      ...tiles.map(([name, shape]) => [name, vh(VueFeaturedIcon, shape)] as const),
      ['tile-long', vh('div', { style: long }, [vh(VueFeaturedIcon, { icon: 'certificate-01', size: 'lg' }), vh('strong', text.title)])],
    ]) });
  },
  angular(root, { t }) {
    const text = texts(t);
    const icon = ({ own, directional, ...shape }: Shape) => `<hw-icon${attributes({ ...shape, class: own, directional: directional === undefined ? undefined : String(directional) })} />`;
    @Component({
      selector: 'fixture-icon',
      standalone: true,
      imports: [HwButtonComponent, HwFeaturedIconComponent, HwIconComponent],
      template: markupRow([
        ...icons(text).map(([name, shape]) => [name, icon(shape)] as const),
        ['beside', `<p>${icon({ name: 'home-01' })} ${text.home}</p>`],
        ...sizes.map((size) => [`button-${size}`, `<button hwButton type="button" size="${size}">${icon({ name: 'download-01' })}${text.download}</button>`] as const),
        ...tiles.map(([name, shape]) => [name, `<hw-featured-icon${attributes({ ...shape })} />`] as const),
        ['tile-long', `<div style="${long}"><hw-featured-icon icon="certificate-01" size="lg" /><strong>${text.title}</strong></div>`],
      ]),
    })
    class Fixture {}
    return mountAngular(root, Fixture);
  },
};

export default fixture;
