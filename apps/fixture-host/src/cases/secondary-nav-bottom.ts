// secondary-nav-bottom: the bar of a phone at the lower edge of the window, as the last child of the element that holds
// the whole page, under a long text with a form at its end. The bar belongs to the page, so a test opens one adapter.
import { Component } from '@angular/core';
import { HwSecondaryNavComponent } from '@hawiyah/angular';
import { SecondaryNav } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { SecondaryNav as VueSecondaryNav } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { barLinks, vanillaSection } from '../shared/navigation';

const texts = (t: FixtureContext['t']) => ({
  label: t('Main pages', 'الصفحات الرئيسية'),
  field: t('Number of the request', 'رقم الطلب'),
  end: t('End of the page', 'نهاية الصفحة'),
});
/** What stands above the bar. The field at the end shows whether the bar covers the control that has the focus. */
const content = (t: FixtureContext['t']) => {
  const text = texts(t);
  return `<div style="block-size: 150vh"></div><label class="hw-field"><span class="hw-label">${text.field}</span><input class="hw-input" name="request"></label><div style="block-size: 60vh"></div><p data-look="end">${text.end}</p>`;
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    html(root, `<div data-look="page"><div>${content(t)}</div>${vanillaSection(barLinks(t), t, texts(t).label, ' data-variant="mobile" data-placement="bottom"', true)}</div>`);
    return enhance(root);
  },
  react: (root, { t }) => mountReact(root, h('div', { 'data-look': 'page' }, h('div', { dangerouslySetInnerHTML: { __html: content(t) } }), h(SecondaryNav, { label: texts(t).label, items: barLinks(t), variant: 'mobile', placement: 'bottom' }))),
  vue: (root, { t }) => mountVue(root, { render: () => vh('div', { 'data-look': 'page' }, [vh('div', { innerHTML: content(t) }), vh(VueSecondaryNav, { label: texts(t).label, items: barLinks(t), variant: 'mobile', placement: 'bottom' })]) }),
  angular(root, { t }) {
    @Component({
      selector: 'fixture-secondary-nav-bottom',
      standalone: true,
      imports: [HwSecondaryNavComponent],
      template: `<div data-look="page"><div>${content(t)}</div><hw-secondary-nav [label]="label" [items]="items" variant="mobile" placement="bottom" /></div>`,
    })
    class FixtureSecondaryNavBottom {
      label = texts(t).label;
      items = barLinks(t);
    }
    return mountAngular(root, FixtureSecondaryNavBottom);
  },
};

export default fixture;
