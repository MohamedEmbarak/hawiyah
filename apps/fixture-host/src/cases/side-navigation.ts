// side-navigation: the pages of a service beside its content, twice. "full" stands on grey and has every kind of entry, a
// header, a footer and one open group at a time; below 64rem it folds behind a button. "plain" has the list alone, on the
// colour of the page. What the first one reports stands in data-log of the section.
import { Component } from '@angular/core';
import { HwBadgeComponent, HwSideNavigationComponent } from '@hawiyah/angular';
import { Badge, SideNavigation } from '@hawiyah/react';
import { createSideNavigation } from '@hawiyah/vanilla';
import { Badge as VueBadge, SideNavigation as VueSideNavigation } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { externalText, pages, vanillaPages } from '../shared/navigation';
import { recorder } from '../shared/requests';

const texts = (t: FixtureContext['t']) => ({
  label: t('Pages of the service', 'صفحات الخدمة'),
  plain: t('More pages', 'صفحات أخرى'),
  header: t('Licences', 'الرخص'),
  state: t('Open', 'مفتوحة'),
  footer: t('The service answers within two working days.', 'يرد مقدم الخدمة خلال يومي عمل.'),
  externalLabel: externalText(t),
});
const box = (name: string, content: string) => `<div data-look="${name}" style="max-inline-size: 20rem">${content}</div>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), log = recorder(root), items = pages(t);
    html(root, `<div class="fixture-row">
      ${box('full', `<nav data-hw-label="${text.label}" data-surface="muted">
        <button type="button" class="hw-button hw-side-navigation-toggle" data-variant="secondary"><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>${text.label}</button>
        <div class="hw-side-navigation-header"><strong>${text.header}</strong> <span class="hw-badge" data-tone="success">${text.state}</span></div>
        <div class="hw-side-navigation-body">${vanillaPages(items, t, 'h2', 'side').replaceAll('<details class="hw-navigation-drawer-group">', '<details class="hw-navigation-drawer-group" name="side">')}</div>
        <div class="hw-side-navigation-footer">${text.footer}</div>
      </nav>`)}
      ${box('plain', `<nav class="hw-side-navigation hw-navigation-drawer-nav" aria-label="${text.plain}">${vanillaPages(items.slice(0, 3), t, 'h2', 'plain')}</nav>`)}
    </div>`);
    const [full, plain] = [...root.querySelectorAll('nav')].map((nav, index) => createSideNavigation(nav, index ? {} : {
      onOpenChange: (open) => log({ open }), onExpandedChange: (expanded) => log({ expanded }), onAction: (action) => log({ action }),
    }));
    return () => { full!.destroy(); plain!.destroy(); };
  },
  react(root, { t }) {
    const text = texts(t), log = recorder(root), items = pages(t), frame = { style: { maxInlineSize: '20rem' } };
    return mountReact(root, h('div', { className: 'fixture-row' },
      h('div', { 'data-look': 'full', ...frame }, h(SideNavigation, {
        label: text.label, items, surface: 'muted', exclusive: true, collapsible: true, externalLabel: text.externalLabel, footer: text.footer,
        header: h('div', null, h('strong', null, text.header), ' ', h(Badge, { tone: 'success' }, text.state)),
        onOpenChange: (open) => log({ open }), onExpandedChange: (expanded) => log({ expanded }), onAction: (action) => log({ action }),
      })),
      h('div', { 'data-look': 'plain', ...frame }, h(SideNavigation, { label: text.plain, items: items.slice(0, 3) })),
    ));
  },
  vue(root, { t }) {
    const text = texts(t), log = recorder(root), items = pages(t), style = 'max-inline-size: 20rem';
    return mountVue(root, { render: () => vh('div', { class: 'fixture-row' }, [
      vh('div', { 'data-look': 'full', style }, [vh(VueSideNavigation, {
        label: text.label, items, surface: 'muted', exclusive: true, collapsible: true, externalLabel: text.externalLabel,
        'onUpdate:open': (open: boolean) => log({ open }), 'onUpdate:expanded': (expanded: string[]) => log({ expanded }), onAction: (action: string) => log({ action }),
      }, { header: () => [vh('strong', text.header), ' ', vh(VueBadge, { tone: 'success' }, () => text.state)], footer: () => text.footer })]),
      vh('div', { 'data-look': 'plain', style }, [vh(VueSideNavigation, { label: text.plain, items: items.slice(0, 3) })]),
    ]) });
  },
  angular(root, { t }) {
    const log = recorder(root);
    @Component({
      selector: 'fixture-side-navigation',
      standalone: true,
      imports: [HwBadgeComponent, HwSideNavigationComponent],
      template: `<div class="fixture-row">
        ${box('full', `<nav hwSideNavigation [label]="text.label" [items]="items" surface="muted" exclusive collapsible [externalLabel]="text.externalLabel" (openChange)="log({ open: $event })" (expandedChange)="log({ expanded: $event })" (action)="log({ action: $event })">
          <div hwSideNavigationHeader><strong>{{ text.header }}</strong>&ngsp;<hw-badge tone="success">{{ text.state }}</hw-badge></div>
          <ng-container hwSideNavigationFooter>{{ text.footer }}</ng-container>
        </nav>`)}
        ${box('plain', '<nav hwSideNavigation [label]="text.plain" [items]="items.slice(0, 3)"></nav>')}
      </div>`,
    })
    class FixtureSideNavigation {
      text = texts(t);
      items = pages(t);
      log = log;
    }
    return mountAngular(root, FixtureSideNavigation);
  },
};

export default fixture;
