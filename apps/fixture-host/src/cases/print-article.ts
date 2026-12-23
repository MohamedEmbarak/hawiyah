// print-article: an article of more than one page inside .hw-prose, as an editor writes it, and the link of the adapter
// inside another one. The content is in shared/print.ts.
import { Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { HwLinkDirective } from '@hawiyah/angular';
import { Link } from '@hawiyah/react';
import { Link as VueLink } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { article } from '../shared/print';

const address = 'https://contact.example.test/offices';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    html(root, `<article class="hw-prose">${article(t)}</article><div class="hw-prose"><p><a class="hw-link" href="${address}">${t('Offices', 'المكاتب')}</a></p></div>`);
    return () => {};
  },
  react: (root, { t }) => mountReact(root, h('div', null, h('article', { className: 'hw-prose', dangerouslySetInnerHTML: { __html: article(t) } }), h('div', { className: 'hw-prose' }, h('p', null, h(Link, { href: address }, t('Offices', 'المكاتب')))))),
  vue: (root, { t }) => mountVue(root, { render: () => [vh('article', { class: 'hw-prose', innerHTML: article(t) }), vh('div', { class: 'hw-prose' }, vh('p', vh(VueLink, { href: address }, () => t('Offices', 'المكاتب'))))] }),
  angular(root, { t }) {
    @Component({
      selector: 'fixture-print-article',
      standalone: true,
      imports: [HwLinkDirective],
      template: '<article class="hw-prose" [innerHTML]="content"></article><div class="hw-prose"><p><a hwLink [href]="address">{{ offices }}</a></p></div>',
    })
    class FixturePrintArticle {
      content = inject(DomSanitizer).bypassSecurityTrustHtml(article(t));
      address = address;
      offices = t('Offices', 'المكاتب');
    }
    return mountAngular(root, FixturePrintArticle);
  },
};

export default fixture;
