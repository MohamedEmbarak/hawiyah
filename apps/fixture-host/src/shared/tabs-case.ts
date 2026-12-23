// The tabs cases: the sections of one licence request, as a row whose tabs move into a menu when they do not fit (tabs) and
// as a column beside the panel (tabs-vertical). One label is long; one tab has no icon.
import { Component } from '@angular/core';
import { HwTabComponent, HwTabsComponent } from '@hawiyah/angular';
import { Tabs } from '@hawiyah/react';
import { createTabs } from '@hawiyah/vanilla';
import { Tabs as VueTabs } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const content = (t: FixtureContext['t']) => ({
  label: t('Licence request', 'طلب الرخصة'),
  overflowLabel: t('More sections', 'أقسام أخرى'),
  items: [
    { value: 'summary', label: t('Summary', 'الملخص'), icon: 'file-01', content: t('The request was submitted on 4 May 2026 and is under review.', 'قُدّم الطلب في 4 مايو 2026، وهو قيد المراجعة.') },
    { value: 'documents', label: t('Documents', 'المستندات'), icon: 'folder-01', content: t('Three documents are attached to the request.', 'أُرفقت بالطلب ثلاثة مستندات.') },
    { value: 'owner', label: t('Establishment and its authorised representative', 'المنشأة وممثلها المفوَّض بالتوقيع'), icon: 'building-03', content: t('The representative signs for the establishment.', 'يوقّع الممثل عن المنشأة.') },
    { value: 'history', label: t('History', 'السجل'), icon: 'clock-01', content: t('The history shows every change of the request.', 'يعرض السجل كل تغيير على الطلب.') },
    { value: 'fees', label: t('Fees', 'الرسوم'), icon: undefined, content: t('No fee is due.', 'لا توجد رسوم مستحقة.') },
  ],
});

export function tabsCase(orientation: 'horizontal' | 'vertical'): FixtureCase {
  return {
    vanilla(root, { t }) {
      const { label, overflowLabel, items } = content(t);
      html(
        root,
        `<div class="hw-tabs" data-hw="tabs"${orientation === 'vertical' ? ' data-orientation="vertical"' : ''}>
          <div class="hw-tab-list" role="tablist" aria-label="${label}" aria-orientation="${orientation}">${items.map((item) => `<button type="button" class="hw-tab" role="tab" data-hw-value="${item.value}" aria-controls="vanilla-${item.value}">${item.icon ? `<span class="hw-icon" data-icon="${item.icon}" data-size="sm" aria-hidden="true"></span><span class="hw-tab-label">${item.label}</span>` : item.label}</button>`).join('')}</div>
          ${items.map((item) => `<section class="hw-tab-panel" role="tabpanel" id="vanilla-${item.value}"><p>${item.content}</p></section>`).join('')}
        </div>`,
      );
      const tabs = createTabs(root.querySelector<HTMLElement>('.hw-tabs')!, { overflowLabel });
      return () => tabs.destroy();
    },
    react(root, { t }) {
      const { items, ...texts } = content(t);
      return mountReact(root, h(Tabs, { ...texts, orientation, items: items.map((item) => ({ ...item, content: h('p', null, item.content) })) }));
    },
    vue(root, { t }) {
      const { items, ...texts } = content(t);
      return mountVue(root, { render: () => vh(VueTabs, { ...texts, orientation, items: items.map((item) => ({ ...item, content: vh('p', item.content) })) }) });
    },
    angular(root, { t }) {
      const text = content(t);
      @Component({
        selector: 'fixture-tabs',
        standalone: true,
        imports: [HwTabComponent, HwTabsComponent],
        template: `<hw-tabs [label]="text.label" [overflowLabel]="text.overflowLabel" [orientation]="orientation">@for (item of text.items; track item.value) {<hw-tab [value]="item.value" [label]="item.label" [icon]="item.icon"><p>{{ item.content }}</p></hw-tab>}</hw-tabs>`,
      })
      class FixtureTabs { text = text; orientation = orientation; }
      return mountAngular(root, FixtureTabs);
    },
  };
}
