// navigation-drawer: the same pages in a drawer, behind the two buttons that open them: "white" and "grey". Each drawer has
// the name of its user and a footer. The first one reports to data-log of the section. A drawer is modal, so a test opens
// one of one adapter.
import { Component } from '@angular/core';
import { HwButtonDirective, HwNavigationDrawerComponent } from '@hawiyah/angular';
import { Button, NavigationDrawer } from '@hawiyah/react';
import { createNavigationDrawer } from '@hawiyah/vanilla';
import { Button as VueButton, NavigationDrawer as VueNavigationDrawer } from '@hawiyah/vue';
import { useState } from 'react';
import { defineComponent, h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { externalText, pages, vanillaPages } from '../shared/navigation';
import { recorder } from '../shared/requests';

const surfaces = [['white', 'default'], ['grey', 'muted']] as const;
const texts = (t: FixtureContext['t']) => ({
  open: { white: t('Pages on white', 'صفحات على الأبيض'), grey: t('Pages on grey', 'صفحات على الرمادي') },
  drawer: { title: t('Menu', 'القائمة'), navigationLabel: t('Pages of the service', 'صفحات الخدمة'), closeLabel: t('Close', 'إغلاق') },
  externalLabel: externalText(t),
  user: t('Sara Al-Harbi', 'سارة الحربي'),
  footer: t('Help centre: 19900', 'مركز المساعدة: 19900'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), log = recorder(root);
    html(root, `<div class="fixture-row">${surfaces.map(([name, surface]) => `<div data-look="${name}">
      <button type="button" class="hw-button" data-variant="secondary" data-size="md">${text.open[name]}</button>
      <dialog class="hw-dialog hw-drawer hw-navigation-drawer" data-side="start" data-surface="${surface}" aria-labelledby="drawer-${name}">
        <header class="hw-dialog-header"><h2 id="drawer-${name}">${text.drawer.title}</h2><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-dialog-close aria-label="${text.drawer.closeLabel}"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
        <div class="hw-dialog-body"><div class="hw-navigation-drawer-user">${text.user}</div><nav class="hw-navigation-drawer-nav" aria-label="${text.drawer.navigationLabel}">${vanillaPages(pages(t), t, 'h3', name)}</nav></div>
        <footer class="hw-dialog-footer">${text.footer}</footer>
      </dialog></div>`).join('')}</div>`);
    const drawers = surfaces.map(([name]) => {
      const box = root.querySelector(`[data-look="${name}"]`)!, first = name === 'white';
      const drawer = createNavigationDrawer(box.querySelector('dialog')!, first ? { onExpandedChange: (expanded) => log({ expanded }), onAction: (action) => log({ action }) } : {});
      box.querySelector('button')!.addEventListener('click', (event) => drawer.show(event.currentTarget as HTMLElement));
      return drawer;
    });
    return () => { for (const drawer of drawers) drawer.destroy(); };
  },
  react(root, { t }) {
    const text = texts(t), log = recorder(root), items = pages(t);
    function Drawer({ name, surface }: { name: 'white' | 'grey'; surface: 'default' | 'muted' }) {
      const [open, setOpen] = useState(false), first = name === 'white';
      return h('div', { 'data-look': name }, h(Button, { variant: 'secondary', onClick: () => setOpen(true) }, text.open[name]),
        h(NavigationDrawer, { ...text.drawer, items, surface, open, onOpenChange: setOpen, externalLabel: text.externalLabel, userContent: text.user, footer: text.footer, onExpandedChange: first ? (expanded: string[]) => log({ expanded }) : undefined, onAction: (action) => { if (first) log({ action }); } }));
    }
    return mountReact(root, h('div', { className: 'fixture-row' }, surfaces.map(([name, surface]) => h(Drawer, { key: name, name, surface }))));
  },
  vue(root, { t }) {
    const text = texts(t), log = recorder(root), items = pages(t);
    return mountVue(root, defineComponent(() => {
      const open = { white: ref(false), grey: ref(false) };
      return () => vh('div', { class: 'fixture-row' }, surfaces.map(([name, surface]) => vh('div', { 'data-look': name }, [
        vh(VueButton, { variant: 'secondary', onClick: () => { open[name].value = true; } }, () => text.open[name]),
        vh(VueNavigationDrawer, { ...text.drawer, items, surface, open: open[name].value, externalLabel: text.externalLabel, 'onUpdate:open': (next: boolean) => { open[name].value = next; }, 'onUpdate:expanded': (expanded: string[]) => { if (name === 'white') log({ expanded }); }, onAction: (action: string) => { if (name === 'white') log({ action }); } },
          { user: () => text.user, footer: () => text.footer }),
      ])));
    }));
  },
  angular(root, { t }) {
    const log = recorder(root);
    @Component({
      selector: 'fixture-navigation-drawer',
      standalone: true,
      imports: [HwButtonDirective, HwNavigationDrawerComponent],
      template: `<div class="fixture-row">${surfaces.map(([name, surface]) => `<div data-look="${name}">
        <button hwButton variant="secondary" (click)="${name}.show($any($event.currentTarget))">{{ text.open.${name} }}</button>
        <hw-navigation-drawer #${name} [title]="text.drawer.title" [navigationLabel]="text.drawer.navigationLabel" [closeLabel]="text.drawer.closeLabel" [items]="items" surface="${surface}" [externalLabel]="text.externalLabel" (expandedChange)="log('${name}', { expanded: $event })" (action)="log('${name}', { action: $event })">
          <ng-container hwNavigationDrawerUser>{{ text.user }}</ng-container><ng-container hwNavigationDrawerFooter>{{ text.footer }}</ng-container>
        </hw-navigation-drawer></div>`).join('')}</div>`,
    })
    class FixtureNavigationDrawer {
      text = texts(t);
      items = pages(t);
      log = (name: string, entry: unknown) => { if (name === 'white') log(entry); };
    }
    return mountAngular(root, FixtureNavigationDrawer);
  },
};

export default fixture;
