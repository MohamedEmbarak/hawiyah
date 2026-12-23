// mobile-top-bar: the bar at the top of a phone page. "link" goes back to an address and has two buttons; "button" goes back
// inside the page, prints its word beside a long title and reports to data-log of the section; "both" has an address and a
// listener; "own" has the controls of the application at both ends; "plain" has a title alone.
import { Component } from '@angular/core';
import { HwButtonDirective, HwIconComponent, HwMobileTopBarComponent } from '@hawiyah/angular';
import { Button, Icon, MobileTopBar } from '@hawiyah/react';
import { Button as VueButton, Icon as VueIcon, MobileTopBar as VueMobileTopBar } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';

const texts = (t: FixtureContext['t']) => ({
  title: t('My requests', 'طلباتي'),
  subtitle: t('Open and closed ones', 'المفتوحة والمغلقة'),
  long: t('Licence for the renovation of a shop front and its sign', 'رخصة ترميم واجهة محل تجاري وتغيير لوحته الخارجية'),
  back: t('Back', 'رجوع'),
  search: t('Search', 'بحث'),
  more: t('Notifications', 'التنبيهات'),
});
const actions = [['search', 'search-01'], ['more', 'message-01']] as const;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), log = recorder(root);
    const icon = (name: string, more = '') => `<span class="hw-icon" data-icon="${name}"${more} aria-hidden="true"></span>`;
    const button = ([name, glyph]: readonly ['search' | 'more', string]) => `<button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="${text[name]}">${icon(glyph)}</button>`;
    const bar = (name: string, title: string, leading = '', ends = '', subtitle = '') => `<div data-look="${name}"><header class="hw-mobile-top-bar">${leading && `<div class="hw-mobile-top-bar-leading">${leading}</div>`}<div class="hw-mobile-top-bar-copy"><h3 class="hw-mobile-top-bar-title">${title}</h3>${subtitle && `<p class="hw-mobile-top-bar-subtitle">${subtitle}</p>`}</div>${ends && `<div class="hw-mobile-top-bar-actions">${ends}</div>`}</header></div>`;
    const arrow = icon('arrow-left-01', ' data-directional="true"'), link = `<a class="hw-mobile-top-bar-back" href="#requests" aria-label="${text.back}">${arrow}</a>`;
    html(root, bar('link', text.title, link, actions.map(button).join(''), text.subtitle)
      + bar('button', text.long, `<button type="button" class="hw-mobile-top-bar-back" data-hw-back>${arrow}<span class="hw-mobile-top-bar-back-label">${text.back}</span></button>`)
      + bar('both', text.title, link)
      + bar('own', text.title, button(actions[0]), button(actions[1]))
      + bar('plain', text.title));
    root.querySelector('[data-hw-back]')!.addEventListener('click', () => log('back'));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t), log = recorder(root), title = { title: text.title, headingLevel: 3 } as const;
    const button = ([name, icon]: readonly ['search' | 'more', string]) => h(Button, { key: name, variant: 'ghost', 'aria-label': text[name], className: 'hw-icon-button' }, h(Icon, { name: icon }));
    return mountReact(root, h('div', null,
      h('div', { 'data-look': 'link' }, h(MobileTopBar, { ...title, subtitle: text.subtitle, backHref: '#requests', backLabel: text.back, actions: actions.map(button) })),
      h('div', { 'data-look': 'button' }, h(MobileTopBar, { title: text.long, headingLevel: 3, onBack: () => log('back'), backLabel: text.back, showBackLabel: true })),
      h('div', { 'data-look': 'both' }, h(MobileTopBar, { ...title, backHref: '#requests', onBack: () => log('both'), backLabel: text.back })),
      h('div', { 'data-look': 'own' }, h(MobileTopBar, { ...title, leading: button(actions[0]), actions: button(actions[1]) })),
      h('div', { 'data-look': 'plain' }, h(MobileTopBar, title)),
    ));
  },
  vue(root, { t }) {
    const text = texts(t), log = recorder(root), title = { title: text.title, headingLevel: 3 } as const;
    const button = ([name, icon]: readonly ['search' | 'more', string]) => vh(VueButton, { variant: 'ghost', 'aria-label': text[name], class: 'hw-icon-button' }, () => vh(VueIcon, { name: icon }));
    return mountVue(root, { render: () => vh('div', [
      vh('div', { 'data-look': 'link' }, [vh(VueMobileTopBar, { ...title, subtitle: text.subtitle, backHref: '#requests', backLabel: text.back }, { actions: () => actions.map(button) })]),
      vh('div', { 'data-look': 'button' }, [vh(VueMobileTopBar, { title: text.long, headingLevel: 3, onBack: () => log('back'), backLabel: text.back, showBackLabel: true })]),
      vh('div', { 'data-look': 'both' }, [vh(VueMobileTopBar, { ...title, backHref: '#requests', onBack: () => log('both'), backLabel: text.back })]),
      vh('div', { 'data-look': 'own' }, [vh(VueMobileTopBar, title, { leading: () => button(actions[0]), actions: () => button(actions[1]) })]),
      vh('div', { 'data-look': 'plain' }, [vh(VueMobileTopBar, title)]),
    ]) });
  },
  angular(root, { t }) {
    const log = recorder(root), title = '[title]="text.title" [headingLevel]="3"';
    const button = ([name, icon]: readonly ['search' | 'more', string]) => `<button hwButton variant="ghost" class="hw-icon-button" [attr.aria-label]="text.${name}"><hw-icon name="${icon}" /></button>`;
    @Component({
      selector: 'fixture-mobile-top-bar',
      standalone: true,
      imports: [HwButtonDirective, HwIconComponent, HwMobileTopBarComponent],
      template: `
        <div data-look="link"><hw-mobile-top-bar ${title} [subtitle]="text.subtitle" backHref="#requests" [backLabel]="text.back"><ng-container hwTopBarActions>${actions.map(button).join('')}</ng-container></hw-mobile-top-bar></div>
        <div data-look="button"><hw-mobile-top-bar [title]="text.long" [headingLevel]="3" (backRequested)="log('back')" [backLabel]="text.back" showBackLabel /></div>
        <div data-look="both"><hw-mobile-top-bar ${title} backHref="#requests" (backRequested)="log('both')" [backLabel]="text.back" /></div>
        <div data-look="own"><hw-mobile-top-bar ${title}><ng-container hwTopBarLeading>${button(actions[0])}</ng-container><ng-container hwTopBarActions>${button(actions[1])}</ng-container></hw-mobile-top-bar></div>
        <div data-look="plain"><hw-mobile-top-bar ${title} /></div>`,
    })
    class FixtureMobileTopBar {
      text = texts(t);
      log = log;
    }
    return mountAngular(root, FixtureMobileTopBar);
  },
};

export default fixture;
