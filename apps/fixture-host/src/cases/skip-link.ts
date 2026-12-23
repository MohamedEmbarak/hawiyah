// skip-link: two links in front of a header that stays in view, to the content and to the search behind a long text. They
// belong to the start of a page, so a test opens one adapter.
import { Component } from '@angular/core';
import { HwPortalHeaderComponent, HwSkipLinkComponent } from '@hawiyah/angular';
import { PortalHeader, SkipLink } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { PortalHeader as VuePortalHeader, SkipLink as VueSkipLink } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { flatLinks, headerTexts, vanillaList } from '../shared/portal';

const texts = (t: FixtureContext['t']) => ({ content: t('Skip to the content', 'تجاوز إلى المحتوى'), search: t('Skip to the search', 'تجاوز إلى البحث') });
/** The two targets: a landmark, which takes the focus only here, and a field. */
const content = (t: FixtureContext['t']) => `<div id="fixture-content"><h3>${t('Services', 'الخدمات')}</h3></div><div style="block-size: 150vh"></div><label class="hw-field"><span class="hw-label">${t('Search', 'بحث')}</span><input class="hw-input" id="fixture-search"></label><div style="block-size: 100vh"></div>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), header = headerTexts(t);
    html(root, `<a class="hw-skip-link" data-hw="skip-link" href="#fixture-content">${text.content}</a><a class="hw-skip-link" data-hw="skip-link" href="#fixture-search">${text.search}</a>
      <header class="hw-portal-header" data-hw="portal-header" data-variant="sticky"><a class="hw-portal-brand" href="#home">${header.brand}</a><button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle>${header.menuLabel}</button><nav aria-label="${header.navigationLabel}"><ul>${vanillaList(flatLinks(t))}</ul></nav></header>
      ${content(t)}`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(root, h('div', null, h(SkipLink, { targetId: 'fixture-content' }, text.content), h(SkipLink, { targetId: 'fixture-search' }, text.search),
      h(PortalHeader, { ...headerTexts(t), homeHref: '#home', links: flatLinks(t), 'data-variant': 'sticky' }), h('div', { dangerouslySetInnerHTML: { __html: content(t) } })));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(root, { render: () => vh('div', [vh(VueSkipLink, { targetId: 'fixture-content' }, () => text.content), vh(VueSkipLink, { targetId: 'fixture-search' }, () => text.search),
      vh(VuePortalHeader, { ...headerTexts(t), homeHref: '#home', links: flatLinks(t), 'data-variant': 'sticky' }), vh('div', { innerHTML: content(t) })]) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-skip-link',
      standalone: true,
      imports: [HwPortalHeaderComponent, HwSkipLinkComponent],
      template: `<a hwSkipLink targetId="fixture-content">{{ text.content }}</a><a hwSkipLink targetId="fixture-search">{{ text.search }}</a>
        <hw-portal-header [brand]="header.brand" homeHref="#home" [links]="links" [navigationLabel]="header.navigationLabel" [menuLabel]="header.menuLabel" data-variant="sticky" />${content(t)}`,
    })
    class FixtureSkipLink {
      text = texts(t);
      header = headerTexts(t);
      links = flatLinks(t);
    }
    return mountAngular(root, FixtureSkipLink);
  },
};

export default fixture;
