// portal-links: a header whose links carry a count or lead to another site, in the row and inside a branch.
import { Component } from '@angular/core';
import { HwPortalHeaderComponent } from '@hawiyah/angular';
import { PortalHeader } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { PortalHeader as VuePortalHeader } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { externalText } from '../shared/navigation';
import { headerTexts, markedLinks, vanillaList } from '../shared/portal';

const props = (t: FixtureContext['t']) => ({ ...headerTexts(t), homeHref: '#home', links: markedLinks(t), externalLabel: externalText(t) });

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = headerTexts(t);
    html(root, `<header class="hw-portal-header" data-hw="portal-header"><a class="hw-portal-brand" href="#home">${text.brand}</a><button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle>${text.menuLabel}</button><nav aria-label="${text.navigationLabel}"><ul>${vanillaList(markedLinks(t), externalText(t))}</ul></nav></header>`);
    return enhance(root);
  },
  react: (root, { t }) => mountReact(root, h(PortalHeader, props(t))),
  vue: (root, { t }) => mountVue(root, { render: () => vh(VuePortalHeader, props(t)) }),
  angular(root, { t }) {
    @Component({
      selector: 'fixture-portal-links',
      standalone: true,
      imports: [HwPortalHeaderComponent],
      template: `<hw-portal-header [brand]="text.brand" [homeHref]="text.homeHref" [links]="text.links" [navigationLabel]="text.navigationLabel" [menuLabel]="text.menuLabel" [externalLabel]="text.externalLabel" />`,
    })
    class FixturePortalLinks {
      text = props(t);
    }
    return mountAngular(root, FixturePortalLinks);
  },
};

export default fixture;
