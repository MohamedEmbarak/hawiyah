// PANEL-01: at 320px the open panel of Popover and Menu stays inside the
// viewport, with the application's own trigger at the far edge from the panel.
// The last popover stands in a line of text, where a browser counts overflow by its own rules.
import { Component } from '@angular/core';
import { HwMenuComponent, HwMenuTriggerDirective, HwPopoverComponent, HwPopoverTriggerDirective } from '@hawiyah/angular';
import { Menu, Popover } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Menu as VueMenu, Popover as VuePopover } from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  menuTrigger: t('Actions', 'الإجراءات'),
  menuLabel: t('Request actions', 'إجراءات الطلب'),
  popoverTrigger: t('Help', 'مساعدة'),
  popoverLabel: t('About this request', 'عن هذا الطلب'),
  line: t('Do you have a question about your request?', 'هل لديك سؤال عن طلبك؟'),
  body: t('Requests are reviewed within five working days, and you receive a notification.', 'تُراجع الطلبات خلال خمسة أيام عمل، ويصلك إشعار بالنتيجة.'),
  items: [
    { value: 'edit', label: t('Edit the request', 'تعديل الطلب') },
    { value: 'archive', label: t('Move to the archive', 'نقل إلى الأرشيف') },
  ],
});
const button = { type: 'button' as const, className: 'hw-button', 'data-variant': 'secondary' };

// The menu is at the inline start and opens towards it; the popover is the reverse.
const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(
      root,
      `<div class="fixture-ends"><div class="hw-menu" data-hw="menu" data-align="end"><button class="hw-button" data-variant="secondary" type="button" data-hw-trigger>${text.menuTrigger}</button><div class="hw-menu-content" data-hw-panel role="menu" aria-label="${text.menuLabel}" hidden>${text.items.map((item) => `<button class="hw-menu-item" type="button" role="menuitem" data-hw-value="${item.value}">${item.label}</button>`).join('')}</div></div><div class="hw-popover" data-hw="popover"><button class="hw-button" data-variant="secondary" type="button" data-hw-trigger>${text.popoverTrigger}</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="${text.popoverLabel}" hidden><p>${text.body}</p></div></div></div><div class="fixture-line">${text.line} <div class="hw-popover" data-hw="popover"><button class="hw-button" data-variant="secondary" type="button" data-hw-trigger>${text.popoverTrigger}</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="${text.line}" hidden><p>${text.body}</p></div></div></div>`,
    );
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(
      root,
      h(Fragment, null,
        h('div', { className: 'fixture-ends' },
          h(Menu, { label: text.menuLabel, align: 'end', items: text.items, trigger: h('button', button, text.menuTrigger) }),
          h(Popover, { label: text.popoverLabel, trigger: h('button', button, text.popoverTrigger) }, h('p', null, text.body))),
        h('div', { className: 'fixture-line' }, text.line, ' ', h(Popover, { label: text.line, trigger: h('button', button, text.popoverTrigger) }, h('p', null, text.body)))),
    );
  },
  vue(root, { t }) {
    const text = texts(t);
    const own = { type: 'button', class: 'hw-button', 'data-variant': 'secondary' };
    type Slot = { attrs: Record<string, unknown> };
    return mountVue(root, {
      render: () => [
        vh('div', { class: 'fixture-ends' }, [
          vh(VueMenu, { label: text.menuLabel, align: 'end', items: text.items }, { trigger: ({ attrs }: Slot) => vh('button', { ...own, ...attrs }, text.menuTrigger) }),
          vh(VuePopover, { label: text.popoverLabel }, { trigger: ({ attrs }: Slot) => vh('button', { ...own, ...attrs }, text.popoverTrigger), default: () => vh('p', text.body) }),
        ]),
        vh('div', { class: 'fixture-line' }, [text.line, ' ', vh(VuePopover, { label: text.line }, { trigger: ({ attrs }: Slot) => vh('button', { ...own, ...attrs }, text.popoverTrigger), default: () => vh('p', text.body) })]),
      ],
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-panels',
      standalone: true,
      imports: [HwMenuComponent, HwMenuTriggerDirective, HwPopoverComponent, HwPopoverTriggerDirective],
      template: `<div class="fixture-ends"><hw-menu align="end" [label]="text.menuLabel" [items]="text.items"><button hwMenuTrigger type="button" class="hw-button" data-variant="secondary">{{ text.menuTrigger }}</button></hw-menu><hw-popover [label]="text.popoverLabel"><button hwPopoverTrigger type="button" class="hw-button" data-variant="secondary">{{ text.popoverTrigger }}</button><p>{{ text.body }}</p></hw-popover></div><div class="fixture-line">{{ text.line }} <hw-popover [label]="text.line"><button hwPopoverTrigger type="button" class="hw-button" data-variant="secondary">{{ text.popoverTrigger }}</button><p>{{ text.body }}</p></hw-popover></div>`,
    })
    class FixturePanels {
      text = text;
    }
    return mountAngular(root, FixturePanels);
  },
};

export default fixture;
