// POPUP-FOCUS-01: a Popover and a Menu whose open state the application holds, beside a field of the page. The content of
// the popover has a button that closes it. A `popup` event inside the case stands for a change that the application makes by
// itself, for example after a request: its detail names the popup and whether it opens.
import { Component, signal } from '@angular/core';
import { HwMenuComponent, HwPopoverComponent } from '@hawiyah/angular';
import { Menu, Popover } from '@hawiyah/react';
import { createMenu, createPopover } from '@hawiyah/vanilla';
import { Menu as VueMenu, Popover as VuePopover } from '@hawiyah/vue';
import { useEffect, useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  field: t('Reference number', 'الرقم المرجعي'),
  popoverTrigger: t('More information', 'مزيد من المعلومات'),
  popoverLabel: t('About this request', 'عن هذا الطلب'),
  done: t('Done', 'تم'),
  menuTrigger: t('Actions', 'الإجراءات'),
  menuLabel: t('Request actions', 'إجراءات الطلب'),
  items: [
    { value: 'edit', label: t('Edit the request', 'تعديل الطلب') },
    { value: 'archive', label: t('Move to the archive', 'نقل إلى الأرشيف') },
  ],
});
type Popup = 'popover' | 'menu';
/** Runs `change` for each `popup` event that reaches the root, and returns what stops it. */
const follow = (root: HTMLElement, change: (popup: Popup, open: boolean) => void) => {
  const listen = (event: Event) => { const { popup, open } = (event as CustomEvent<{ popup: Popup; open: boolean }>).detail; change(popup, open); };
  root.addEventListener('popup', listen);
  return () => root.removeEventListener('popup', listen);
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, `<div class="fixture-row"><input class="hw-input" aria-label="${text.field}">
      <div class="hw-popover"><button class="hw-button" type="button" data-hw-trigger>${text.popoverTrigger}</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="${text.popoverLabel}" hidden><button class="hw-button" type="button" data-done>${text.done}</button></div></div>
      <div class="hw-menu"><button class="hw-button" type="button" data-hw-trigger>${text.menuTrigger}</button><div class="hw-menu-content" data-hw-panel role="menu" aria-label="${text.menuLabel}" hidden>${text.items.map((item) => `<button class="hw-menu-item" type="button" role="menuitem" data-hw-value="${item.value}">${item.label}</button>`).join('')}</div></div></div>`);
    const popups = { popover: createPopover(root.querySelector<HTMLElement>('.hw-popover')!), menu: createMenu(root.querySelector<HTMLElement>('.hw-menu')!) };
    root.querySelector('[data-done]')!.addEventListener('click', () => popups.popover.close());
    const stop = follow(root, (popup, open) => { if (open) popups[popup].show(); else popups[popup].close(); });
    return () => { stop(); popups.popover.destroy(); popups.menu.destroy(); };
  },
  react(root, { t }) {
    const text = texts(t), button = { type: 'button' as const, className: 'hw-button' };
    const Page = () => {
      const [shown, setShown] = useState({ popover: false, menu: false });
      const change = (popup: Popup, open: boolean) => setShown((held) => ({ ...held, [popup]: open }));
      useEffect(() => follow(root, change), []);
      return h('div', { className: 'fixture-row' },
        h('input', { className: 'hw-input', 'aria-label': text.field }),
        h(Popover, { label: text.popoverLabel, trigger: h('button', button, text.popoverTrigger), open: shown.popover, onOpenChange: (open) => change('popover', open) },
          h('button', { ...button, onClick: () => change('popover', false) }, text.done)),
        h(Menu, { label: text.menuLabel, items: text.items, trigger: h('button', button, text.menuTrigger), open: shown.menu, onOpenChange: (open) => change('menu', open) }));
    };
    return mountReact(root, h(Page));
  },
  vue(root, { t }) {
    const text = texts(t), shown = { popover: ref(false), menu: ref(false) };
    const stop = follow(root, (popup, open) => { shown[popup].value = open; });
    const bound = (popup: Popup) => ({ open: shown[popup].value, 'onUpdate:open': (open: boolean) => { shown[popup].value = open; } });
    const unmount = mountVue(root, {
      render: () => vh('div', { class: 'fixture-row' }, [
        vh('input', { class: 'hw-input', 'aria-label': text.field }),
        vh(VuePopover, { label: text.popoverLabel, triggerLabel: text.popoverTrigger, ...bound('popover') }, { default: ({ close }: { close: () => void }) => vh('button', { class: 'hw-button', type: 'button', onClick: close }, text.done) }),
        vh(VueMenu, { label: text.menuLabel, triggerLabel: text.menuTrigger, items: text.items, ...bound('menu') }),
      ]),
    });
    return () => { stop(); unmount(); };
  },
  async angular(root, { t }) {
    const text = texts(t), shown = { popover: signal(false), menu: signal(false) };
    const stop = follow(root, (popup, open) => shown[popup].set(open));
    @Component({
      selector: 'fixture-popup-focus',
      standalone: true,
      imports: [HwMenuComponent, HwPopoverComponent],
      template: `<div class="fixture-row"><input class="hw-input" [attr.aria-label]="text.field" />
        <hw-popover #popover [label]="text.popoverLabel" [triggerLabel]="text.popoverTrigger" [open]="shown.popover()" (openChange)="shown.popover.set($event)"><button class="hw-button" type="button" (click)="popover.close()">{{ text.done }}</button></hw-popover>
        <hw-menu [label]="text.menuLabel" [triggerLabel]="text.menuTrigger" [items]="text.items" [open]="shown.menu()" (openChange)="shown.menu.set($event)" /></div>`,
    })
    class FixturePopupFocus {
      text = text;
      shown = shown;
    }
    const unmount = await mountAngular(root, FixturePopupFocus);
    return () => { stop(); unmount(); };
  },
};

export default fixture;
