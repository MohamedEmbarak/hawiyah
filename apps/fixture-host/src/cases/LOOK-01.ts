// LOOK-01: the look of buttons and links in every state. Each variant at rest, unavailable and busy; the three sizes
// with an icon, at rest and busy; a button with an icon alone, pressed and busy; a label that wraps; a joined group;
// a link that opens a new tab in a narrow column, and unavailable links.
import { Component } from '@angular/core';
import { HwButtonDirective, HwButtonGroupComponent, HwIconButtonComponent, HwLinkComponent } from '@hawiyah/angular';
import { Button, ButtonGroup, IconButton, Link } from '@hawiyah/react';
import { Button as VueButton, ButtonGroup as VueButtonGroup, IconButton as VueIconButton, Link as VueLink } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';

const variants = ['primary', 'default', 'secondary', 'outline', 'ghost', 'soft', 'light', 'danger', 'link'] as const;
const sizes = ['sm', 'md', 'lg'] as const;
type State = 'rest' | 'disabled' | 'busy';
interface Shape { name: string; variant: (typeof variants)[number]; size: (typeof sizes)[number]; state: State; icon: boolean; alone?: boolean; pressed?: boolean }

const shapes: readonly Shape[] = [
  ...variants.flatMap((variant) => (['rest', 'disabled', 'busy'] as const).map((state) => ({ name: `${variant} ${state}`, variant, size: 'md' as const, state, icon: false }))),
  ...sizes.flatMap((size) => (['rest', 'busy'] as const).map((state) => ({ name: `icon-${size} ${state}`, variant: 'primary' as const, size, state, icon: true }))),
  ...sizes.flatMap((size) => (['rest', 'busy'] as const).map((state) => ({ name: `alone-${size} ${state}`, variant: 'ghost' as const, size, state, icon: true, alone: true }))),
  { name: 'pressed rest', variant: 'ghost', size: 'md', state: 'rest', icon: true, alone: true, pressed: true },
];
const texts = (t: FixtureContext['t']) => ({
  send: t('Send request', 'إرسال الطلب'),
  long: t('Send the application for a second review', 'إرسال الطلب إلى مراجعة ثانية'),
  group: t('Period', 'الفترة'),
  periods: [t('This day', 'هذا اليوم'), t('This week', 'هذا الأسبوع'), t('This month', 'هذا الشهر')],
  guide: t('Open the public guide of the service', 'فتح الدليل العام للخدمة'),
  newTab: t('(opens in a new tab)', '(يفتح في علامة تبويب جديدة)'),
});
const narrow = 'max-inline-size: 9rem';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const button = ({ variant, size, state, icon, alone, pressed }: Shape, label = text.send) => `<button class="hw-button${alone ? ' hw-icon-button' : ''}" type="button" data-variant="${variant}" data-size="${size}"${alone ? ` aria-label="${label}"` : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}${state === 'rest' ? '' : ' disabled'}${state === 'busy' ? ' aria-busy="true"' : ''}>${icon ? '<span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>' : ''}${alone ? '' : label}</button>`;
    const plain: Shape = { name: '', variant: 'primary', size: 'md', state: 'rest', icon: false };
    html(root, markupRow([
      ...shapes.map((shape) => [shape.name, button(shape)] as const),
      ['wrapped', `<div style="${narrow}">${button(plain, text.long)}</div>`],
      ['joined', `<div class="hw-button-group" role="group" aria-label="${text.group}" data-variant="attached">${text.periods.map((period) => button({ ...plain, variant: 'outline' }, period)).join('')}</div>`],
      ['external', `<div data-fixture-column><a class="hw-link" href="#guide" target="_blank" rel="noopener noreferrer">${text.guide}<span class="hw-sr-only"> ${text.newTab}</span></a></div>`],
      ['external-neutral', `<div data-fixture-column><a class="hw-link" data-variant="neutral" href="#guide" target="_blank" rel="noopener noreferrer">${text.guide}<span class="hw-sr-only"> ${text.newTab}</span></a></div>`],
      ['link-disabled', `<a class="hw-link" role="link" aria-disabled="true" tabindex="-1">${text.guide}</a>`],
      ['link-neutral-disabled', `<a class="hw-link" data-variant="neutral" role="link" aria-disabled="true" tabindex="-1">${text.guide}</a>`],
    ]));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t);
    const icon = h('span', { className: 'hw-icon', 'data-icon': 'download-01', 'aria-hidden': true });
    const button = ({ variant, size, state, icon: shown, alone, pressed }: Shape) => alone
      ? h(IconButton, { label: text.send, variant, size, disabled: state === 'disabled', loading: state === 'busy', 'aria-pressed': pressed }, icon)
      : h(Button, { variant, size, disabled: state === 'disabled', loading: state === 'busy' }, shown ? icon : null, text.send);
    return mountReact(root, reactRow([
      ...shapes.map((shape) => [shape.name, button(shape)] as const),
      ['wrapped', h('div', { style: { maxInlineSize: '9rem' } }, h(Button, null, text.long))],
      ['joined', h(ButtonGroup, { variant: 'attached', 'aria-label': text.group }, text.periods.map((period) => h(Button, { key: period, variant: 'outline' }, period)))],
      ['external', h('div', { 'data-fixture-column': '' }, h(Link, { href: '#guide', external: true, externalLabel: text.newTab }, text.guide))],
      ['external-neutral', h('div', { 'data-fixture-column': '' }, h(Link, { href: '#guide', external: true, externalLabel: text.newTab, variant: 'neutral' }, text.guide))],
      ['link-disabled', h(Link, { href: '#guide', disabled: true }, text.guide)],
      ['link-neutral-disabled', h(Link, { href: '#guide', disabled: true, variant: 'neutral' }, text.guide)],
    ]));
  },
  vue(root, { t }) {
    const text = texts(t);
    const icon = () => vh('span', { class: 'hw-icon', 'data-icon': 'download-01', 'aria-hidden': 'true' });
    const button = ({ variant, size, state, icon: shown, alone, pressed }: Shape) => alone
      ? vh(VueIconButton, { label: text.send, variant, size, disabled: state === 'disabled', loading: state === 'busy', 'aria-pressed': pressed }, () => icon())
      : vh(VueButton, { variant, size, disabled: state === 'disabled', loading: state === 'busy' }, () => [shown ? icon() : null, text.send]);
    return mountVue(root, { render: () => vueRow([
      ...shapes.map((shape) => [shape.name, button(shape)] as const),
      ['wrapped', vh('div', { style: narrow }, [vh(VueButton, null, () => text.long)])],
      ['joined', vh(VueButtonGroup, { variant: 'attached', 'aria-label': text.group }, () => text.periods.map((period) => vh(VueButton, { key: period, variant: 'outline' }, () => period)))],
      ['external', vh('div', { 'data-fixture-column': '' }, [vh(VueLink, { href: '#guide', external: true, externalLabel: text.newTab }, () => text.guide)])],
      ['external-neutral', vh('div', { 'data-fixture-column': '' }, [vh(VueLink, { href: '#guide', external: true, externalLabel: text.newTab, variant: 'neutral' }, () => text.guide)])],
      ['link-disabled', vh(VueLink, { href: '#guide', disabled: true }, () => text.guide)],
      ['link-neutral-disabled', vh(VueLink, { href: '#guide', disabled: true, variant: 'neutral' }, () => text.guide)],
    ]) });
  },
  angular(root, { t }) {
    const icon = '<span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>';
    const button = ({ variant, size, state, icon: shown, alone, pressed }: Shape) => {
      const inputs = `variant="${variant}" size="${size}" [disabled]="${state === 'disabled'}" [loading]="${state === 'busy'}"`;
      return alone ? `<hw-icon-button [label]="text.send" ${inputs}${pressed === undefined ? '' : ` [pressed]="${pressed}"`}>${icon}</hw-icon-button>` : `<button hwButton ${inputs}>${shown ? icon : ''}{{ text.send }}</button>`;
    };
    @Component({
      selector: 'fixture-look',
      standalone: true,
      imports: [HwButtonDirective, HwButtonGroupComponent, HwIconButtonComponent, HwLinkComponent],
      template: markupRow([
        ...shapes.map((shape) => [shape.name, button(shape)] as const),
        ['wrapped', `<div style="${narrow}"><button hwButton>{{ text.long }}</button></div>`],
        ['joined', '<hw-button-group variant="attached" [label]="text.group">@for (period of text.periods; track period) {<button hwButton variant="outline">{{ period }}</button>}</hw-button-group>'],
        ['external', '<div data-fixture-column><a hwLink href="#guide" [external]="true" [externalLabel]="text.newTab">{{ text.guide }}</a></div>'],
        ['external-neutral', '<div data-fixture-column><a hwLink href="#guide" variant="neutral" [external]="true" [externalLabel]="text.newTab">{{ text.guide }}</a></div>'],
        ['link-disabled', '<a hwLink href="#guide" [disabled]="true">{{ text.guide }}</a>'],
        ['link-neutral-disabled', '<a hwLink href="#guide" variant="neutral" [disabled]="true">{{ text.guide }}</a>'],
      ]),
    })
    class FixtureLook {
      text = texts(t);
    }
    return mountAngular(root, FixtureLook);
  },
};

export default fixture;
