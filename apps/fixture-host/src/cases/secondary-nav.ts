// secondary-nav: the links of a section. "default" has seven of them, one with a count, one to another site, and the
// current one behind the edge of a phone; "scroll" and "wrap" say what happens to a row that is too long; "mobile" is the
// bar of a phone, with icons and counts, where the application puts it.
import { Component } from '@angular/core';
import { HwSecondaryNavComponent } from '@hawiyah/angular';
import { SecondaryNav } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { SecondaryNav as VueSecondaryNav } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { barLinks, externalText, sectionLinks, vanillaSection } from '../shared/navigation';

const shown = (t: FixtureContext['t']) => {
  const items = sectionLinks(t), externalLabel = externalText(t);
  return [
    ['default', { label: t('Services', 'الخدمات'), items, externalLabel }],
    ['scroll', { label: t('Services in one row', 'الخدمات في صف واحد'), items, externalLabel, overflow: 'scroll' }],
    ['wrap', { label: t('Services in rows', 'الخدمات في صفوف'), items, externalLabel, overflow: 'wrap' }],
    ['mobile', { label: t('Main pages', 'الصفحات الرئيسية'), items: barLinks(t), variant: 'mobile' }],
  ] as const;
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    html(root, shown(t).map(([name, { label, items, ...rest }]) => `<div data-look="${name}">${vanillaSection(items, t, label, 'overflow' in rest ? ` data-overflow="${rest.overflow}"` : 'variant' in rest ? ` data-variant="${rest.variant}"` : '', 'variant' in rest)}</div>`).join(''));
    return enhance(root);
  },
  react: (root, { t }) => mountReact(root, h('div', null, shown(t).map(([name, props]) => h('div', { key: name, 'data-look': name }, h(SecondaryNav, props))))),
  vue: (root, { t }) => mountVue(root, { render: () => vh('div', shown(t).map(([name, props]) => vh('div', { 'data-look': name }, [vh(VueSecondaryNav, props)]))) }),
  angular(root, { t }) {
    const nav = (name: string, inputs: string) => `<div data-look="${name}"><hw-secondary-nav [label]="text.${name}.label" [items]="text.${name}.items" ${inputs} /></div>`, external = '[externalLabel]="text.default.externalLabel"';
    @Component({
      selector: 'fixture-secondary-nav',
      standalone: true,
      imports: [HwSecondaryNavComponent],
      template: nav('default', external) + nav('scroll', `${external} overflow="scroll"`) + nav('wrap', `${external} overflow="wrap"`) + nav('mobile', 'variant="mobile"'),
    })
    class FixtureSecondaryNav {
      text = Object.fromEntries(shown(t));
    }
    return mountAngular(root, FixtureSecondaryNav);
  },
};

export default fixture;
